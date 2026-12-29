import json
from typing import Any

from anyio import from_thread
from fastapi import APIRouter, Request, Response
from fastapi.concurrency import run_in_threadpool
from fastapi.responses import JSONResponse

from app.core import config, registry
from app.core.errors import ApiError
from app.routers import fs
from app.services import agents, bridge, consent

router = APIRouter()

SUPPORTED = ("2025-11-25", "2025-06-18", "2025-03-26", "2024-11-05")
WINDOW_MESSAGE = "The window runs commands. Open formtools, then ask again."
WINDOW_ONLY = ("terminal-toggle", "terminal-new", "claude-code", "claude-chat", "install-claude", "install-codex", "install-cursor", "install-antigravity", "install-grok", "install-opencode", "install-ollama", "assistant", "remote-share", "remote-view", "remote-stop")

PATH_SCHEMA = {"type": "object", "properties": {"path": {"type": "string", "description": "Absolute local path"}}, "required": ["path"]}


def text_result(value: Any, error: bool = False) -> dict:
    text = value if isinstance(value, str) else json.dumps(value, ensure_ascii=False)
    return {"content": [{"type": "text", "text": text}], "isError": error}


def command_summary(item: registry.Command) -> dict:
    return {"id": item.id, "title": item.title, "description": item.description}


def window_summary(item: dict) -> dict:
    return {"id": item["id"], "title": str(item.get("label") or item["id"]), "description": str(item.get("description") or "")}


def do_list_commands(_: dict) -> Any:
    window = [window_summary(item) for item in bridge.catalogue() if item["id"] not in WINDOW_ONLY]
    return {"commands": [command_summary(item) for item in registry.commands()] + window, **({} if window else {"hint": WINDOW_MESSAGE})}


def do_describe_command(args: dict) -> Any:
    command_id = str(args.get("id", ""))
    item = registry.command(command_id)
    if item is not None:
        return {**command_summary(item), "params": item.params}
    found = bridge.find(command_id)
    if found is None or command_id in WINDOW_ONLY:
        raise ApiError(404, "no command has that id; call list_commands for the ids")
    return {**window_summary(found), "group": found.get("group"), "keys": found.get("keys") or [], "params": found.get("params") or {}}


def do_run_command(args: dict) -> Any:
    command_id = str(args.get("id", ""))
    if command_id in WINDOW_ONLY:
        raise ApiError(403, f"{command_id} is only available in the formtools window, so a person runs it.")
    if registry.command(command_id) is None and bridge.catalogue() and bridge.find(command_id) is None:
        raise ApiError(404, "no command has that id; call list_commands for the ids")
    params = args.get("params")
    out = from_thread.run(bridge.call, command_id, params if isinstance(params, dict) else {})
    if not out["ok"]:
        raise ApiError(409, out["error"])
    return out.get("result")


def do_fs_list(args: dict) -> Any:
    return fs.list_dir(str(args.get("path", "")), bool(args.get("hidden", False)))


def core_tools() -> list[registry.McpTool]:
    return [
        registry.McpTool("list_commands", "List the commands the formtools window can run.", {"type": "object", "properties": {}}, do_list_commands, effect=registry.READS),
        registry.McpTool(
            "describe_command",
            "Describe one command and its parameters.",
            {"type": "object", "properties": {"id": {"type": "string"}}, "required": ["id"]},
            do_describe_command,
            effect=registry.READS,
        ),
        registry.McpTool(
            "run_command",
            "Run a command in the open formtools window.",
            {"type": "object", "properties": {"id": {"type": "string"}, "params": {"type": "object"}}, "required": ["id"]},
            do_run_command,
            effect=registry.ALTERS,
        ),
        registry.McpTool(
            "fs_list",
            "List a folder: entries with name, path, kind, ext, size, mtime and type.",
            {"type": "object", "properties": {"path": {"type": "string"}, "hidden": {"type": "boolean"}}, "required": ["path"]},
            do_fs_list,
            effect=registry.READS,
        ),
    ]


def all_tools() -> list[registry.McpTool]:
    return core_tools() + registry.mcp_tools()


def pre_approved_names() -> list[str]:
    return [f"mcp__{agents.SERVER}__{item.name}" for item in all_tools() if item.pre_approved]


def rpc_error(request_id: Any, code: int, message: str) -> dict:
    return {"jsonrpc": "2.0", "id": request_id, "error": {"code": code, "message": message}}


def asker(token: str | None, session: str | None, params: Any) -> str:
    meta = params.get("_meta") if isinstance(params, dict) else None
    info = meta.get("io.modelcontextprotocol/clientInfo") if isinstance(meta, dict) else None
    named = agents.caller(token, info)
    return named if named != agents.UNNAMED else agents.session_name(session) or named


def session_headers(body: Any, reply: Any, token: str | None) -> dict:
    if not isinstance(body, dict) or body.get("method") != "initialize" or not isinstance(reply, dict) or "result" not in reply:
        return {}
    params = body.get("params")
    return {"Mcp-Session-Id": agents.open_session(agents.caller(token, params.get("clientInfo") if isinstance(params, dict) else None))}


def refused_inside(name: str) -> str | None:
    match = next((item for item in all_tools() if f"mcp__{agents.SERVER}__{item.name}" == name), None)
    return consent.BLOCKED_INSIDE if match is not None and consent.gated(match, True) and consent.access() == "blocked" else None


def dispatch(message: Any, token: str | None = None, session: str | None = None) -> dict | None:
    if not isinstance(message, dict) or message.get("jsonrpc") != "2.0":
        return rpc_error(None, -32600, "invalid request")
    method = message.get("method")
    request_id = message.get("id")
    params = message.get("params") or {}
    if not isinstance(method, str):
        return rpc_error(request_id, -32600, "invalid request")
    if "id" not in message:
        return None
    if method == "initialize":
        asked = params.get("protocolVersion") if isinstance(params, dict) else None
        version = asked if asked in SUPPORTED else SUPPORTED[0]
        agents.note(agents.caller(token, params.get("clientInfo") if isinstance(params, dict) else None))
        result = {
            "protocolVersion": version,
            "capabilities": {"tools": {"listChanged": False}},
            "serverInfo": {"name": config.APP_NAME, "version": config.VERSION},
        }
        return {"jsonrpc": "2.0", "id": request_id, "result": result}
    if method == "ping":
        return {"jsonrpc": "2.0", "id": request_id, "result": {}}
    if method == "tools/list":
        listing = [{"name": item.name, "description": item.description, "inputSchema": item.schema, "annotations": item.annotations()} for item in all_tools()]
        return {"jsonrpc": "2.0", "id": request_id, "result": {"tools": listing}}
    if method == "tools/call":
        name = params.get("name") if isinstance(params, dict) else None
        arguments = params.get("arguments") if isinstance(params, dict) else None
        match = next((item for item in all_tools() if item.name == name), None)
        if match is None:
            return rpc_error(request_id, -32602, f"unknown tool {name}")
        refusal = consent.check(match, agents.is_inapp(token), asker(token, session, params), arguments if isinstance(arguments, dict) else None)
        if refusal:
            return {"jsonrpc": "2.0", "id": request_id, "result": text_result(refusal, True)}
        try:
            outcome = text_result(match.handler(arguments if isinstance(arguments, dict) else {}))
        except ApiError as exc:
            outcome = text_result(exc.message, True)
        except Exception as exc:
            outcome = text_result(f"the tool failed: {exc}", True)
        return {"jsonrpc": "2.0", "id": request_id, "result": outcome}
    return rpc_error(request_id, -32601, f"method not found: {method}")


@router.get("/mcp")
def describe_endpoint() -> dict:
    return {"name": config.APP_NAME, "version": config.VERSION, "transport": "http", "protocolVersions": list(SUPPORTED), "tools": [item.name for item in all_tools()]}


@router.post("/mcp")
async def rpc(request: Request) -> Response:
    if request.headers.get("content-type", "").split(";", 1)[0].strip().lower() != "application/json":
        return JSONResponse(rpc_error(None, -32600, "send the request as application/json"), status_code=415)
    try:
        body = json.loads((await request.body()) or b"null")
    except ValueError:
        return JSONResponse(rpc_error(None, -32700, "parse error"))
    token = request.headers.get(agents.INAPP_HEADER)
    session = request.headers.get("mcp-session-id")
    if isinstance(body, list):
        replies = [reply for reply in await run_in_threadpool(lambda: [dispatch(item, token, session) for item in body]) if reply is not None]
        return JSONResponse(replies) if replies else Response(status_code=202)
    reply = await run_in_threadpool(dispatch, body, token, session)
    return JSONResponse(reply, headers=session_headers(body, reply, token)) if reply is not None else Response(status_code=202)


@router.get("/api/mcp/status")
def status(request: Request) -> dict:
    server = request.scope.get("server")
    port = server[1] if server and len(server) > 1 and server[1] else config.engine_port()
    return {"endpoint": f"http://127.0.0.1:{port}/mcp","protocolVersions": list(SUPPORTED), "tools": len(all_tools()), "window": bridge.connected(), "clients": agents.clients()}
