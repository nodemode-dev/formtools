import json

from fastapi import APIRouter, Body, HTTPException, Request
from fastapi.concurrency import run_in_threadpool

from app.core import window_key
from app.core.errors import ApiError
from app.routers import mcp
from app.services import consent, providers

router = APIRouter(prefix="/api", tags=["providers"])
STEPS = 12
RESULT_CHARS = 20000
SYSTEM = ("You are the Assistant inside formtools, the media and file utility belt open on the person's own computer. Act only "
          "through run_command, which runs one of formtools' own commands (the same ones its menus, shortcuts and agents use); "
          "every change shows in the window. Find commands with list_commands and read one with describe_command before you run "
          "it. Commands that convert, resize, rename or delete work on the person's own files: say what will change before you "
          "run them. Answer in short, plain sentences and say what you did.")
TOOLS = [
    {"name": "list_commands", "description": "Lists the commands formtools can run: id, title and what each does.",
     "schema": {"type": "object", "properties": {}, "additionalProperties": False}},
    {"name": "describe_command", "description": "Describes one command and the parameters it takes.",
     "schema": {"type": "object", "properties": {"id": {"type": "string"}}, "required": ["id"], "additionalProperties": False}},
    {"name": "run_command", "description": "Runs one command with its parameters and returns its result.",
     "schema": {"type": "object", "properties": {"id": {"type": "string"}, "params": {"type": "object"}}, "required": ["id"], "additionalProperties": False}},
]
HANDLERS = {"list_commands": mcp.do_list_commands, "describe_command": mcp.do_describe_command, "run_command": mcp.do_run_command}


def _view() -> dict:
    data = providers.load()
    return {"providers": data, "assistant": providers.assistant(), "keys": providers.key_views(data), "store": providers.where(),
            "presets": [{"id": p.id, "name": p.name, "base_url": p.base_url, "local": p.local} for p in providers.PRESETS]}


@router.get("/providers")
def read(request: Request) -> dict:
    window_key.require(request)
    return _view()


@router.put("/providers")
def write(request: Request, body: dict = Body(...)) -> dict:
    window_key.require(request)
    try:
        providers.save(providers.normalised(body["providers"]) if "providers" in body else None,
                       bool(body["assistant"].get("enabled")) if isinstance(body.get("assistant"), dict) else None)
    except (providers.ProviderError, ValueError) as exc:
        raise HTTPException(400, str(exc)) from None
    return _view()


@router.post("/providers/key")
async def set_key(request: Request, body: dict = Body(...)) -> dict:
    window_key.require(request)
    pid = str(body.get("id") or "")
    if not providers.find(providers.load(), pid):
        raise HTTPException(404, "no such provider")
    try:
        if body.get("key"):
            await run_in_threadpool(providers.key_set, pid, str(body["key"]))
        else:
            await run_in_threadpool(providers.key_clear, pid)
    except (providers.ProviderError, OSError) as exc:
        raise HTTPException(400, str(exc)) from None
    return _view()


@router.get("/providers/models")
async def list_models(request: Request, id: str) -> dict:
    window_key.require(request)
    p = providers.find(providers.load(), id)
    if p is None:
        raise HTTPException(404, "no such provider")
    try:
        return {"models": await run_in_threadpool(providers.models, p)}
    except providers.ProviderError as exc:
        raise HTTPException(502, str(exc)) from None


def _use(name: str, args: dict) -> tuple[str, bool]:
    handler = HANDLERS.get(name)
    if handler is None:
        return f"There is no tool called {name}.", False
    if name == "run_command" and consent.access() == "blocked":
        return consent.BLOCKED_INSIDE, False
    try:
        value = handler(args)
    except ApiError as exc:
        return f"Error: {exc.message}", False
    except Exception as exc:
        return f"Error: the command failed: {exc}", False
    text = value if isinstance(value, str) else json.dumps(value, ensure_ascii=False, default=str)
    return text[:RESULT_CHARS], True


@router.post("/assistant")
async def ask(request: Request, body: dict = Body(...)) -> dict:
    window_key.require(request)
    question = str(body.get("question") or "").strip()
    if not question:
        raise HTTPException(400, "ask a question")
    if not providers.assistant()["enabled"]:
        raise HTTPException(409, "The Assistant is off. Turn it on in Preferences, Providers.")
    p = providers.find(providers.load())
    done: list[dict] = []
    try:
        talk = providers.Conversation(p, SYSTEM, question[:8000], TOOLS)
        for _ in range(STEPS):
            text, calls = await run_in_threadpool(talk.step)
            if not calls:
                return {"text": text, "steps": done, "provider": p["name"], "model": p["model"]}
            results = []
            for call in calls:
                said, ok = await run_in_threadpool(_use, call["name"], call["args"])
                done.append({"tool": call["name"], "command": str(call["args"].get("id") or ""), "ok": ok})
                results.append((call, said))
            talk.answer(results)
    except providers.ProviderError as exc:
        raise HTTPException(502, str(exc)) from None
    return {"text": "Stopped after the most steps one question may take; ask again to go on.", "steps": done, "provider": p["name"], "model": p["model"]}
