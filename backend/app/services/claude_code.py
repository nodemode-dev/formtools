import asyncio
import json
import os
import subprocess
import sys
import threading
import time
from pathlib import Path

from app.core import config
from app.routers.mcp import pre_approved_names, refused_inside
from app.services import agent_lookup, agents, terminal

KEEP_ENV = agent_lookup.KEEP_ENV
OVERRIDES = {"claude": ("FORMTOOLS_CLAUDE_BIN",), "codex": ("FORMTOOLS_CODEX_BIN",), "cursor": ("FORMTOOLS_CURSOR_BIN",), "antigravity": ("FORMTOOLS_ANTIGRAVITY_BIN",), "grok": ("FORMTOOLS_GROK_BIN",),
             "opencode": ("FORMTOOLS_OPENCODE_BIN",), "ollama": ("FORMTOOLS_OLLAMA_BIN",)}
agent_lookup.register("grok", "Grok Build", **{k: v for k, v in agent_lookup.PROGRAMS["grok"].items() if k != "title"})
agent_lookup.register("opencode", "OpenCode", ("opencode",), setting="opencodeBin", install="curl -fsSL https://opencode.ai/install | bash",
                      install_windows="npm install -g opencode-ai", home=(".opencode/bin",), windows=("home:.opencode/bin", "roaming:npm"))
agent_lookup.register("ollama", "Ollama", ("ollama",), setting="ollamaBin", install="curl -fsSL https://ollama.com/install.sh | sh",
                      install_windows="irm https://ollama.com/install.ps1 | iex", windows=("local:Programs/Ollama",),
                      mac_files=("Ollama.app/Contents/Resources/ollama",))
SHELL_WAIT = 10.0
CHECK_WAIT = 15.0
OTHERWISE = ""
MODES = {"ask": "manual", "auto-edits": "acceptEdits", "plan": "plan"}
INSTALL = "irm https://claude.ai/install.ps1 | iex" if sys.platform == "win32" else "curl -fsSL https://claude.ai/install.sh | bash"
MISSING = f"Claude Code is not installed. Install it with: {INSTALL}"
NOTE = ("You are answering in formtools, the media and file utility belt, inside a panel of its window. "
        "To look at files and pictures, convert, resize, rename, hash, or tidy folders, use the formtools MCP server's tools; "
        "plan before you change anything (batch_plan, rename_plan) and say what will change.")
TERMINAL_NOTE = ("You are Claude Code running in the terminal dock inside formtools, the media and file utility belt open on this computer. "
                 "Work on files with the formtools MCP server's tools: fs_list and image_info to look, batch_plan and rename_plan before batch_run and rename_apply, "
                 "and list_commands then run_command for what the window shows. Every change the tools make is on the person's own files, so plan first and say what will change. "
                 "Use the formtools-driving skill when it is available.")
PERMISSION_WAIT = 600
LOG_KEEP = 3000
PASTE = ("\x1b[200~", "\x1b[201~")
_cache: dict = {"at": 0.0, "value": None}
_open_lock = threading.Lock()


def child_env(path: str | None = None, extra: dict | None = None) -> dict:
    return agent_lookup.child_env(path, base=terminal.base_env(), extra=extra, shell_timeout=SHELL_WAIT)


def setting(kind: str) -> str | None:
    return None


def located(kind: str, fresh: bool = False) -> agent_lookup.Found:
    found = agent_lookup.find(kind, setting=setting(kind), override_vars=OVERRIDES.get(kind, ()), shell_timeout=SHELL_WAIT, fresh=fresh)
    return agent_lookup.check(found, child_env(found.path), CHECK_WAIT, fresh)


def usable(kind: str) -> agent_lookup.Found:
    found = located(kind)
    return found if found.state == "runs" else located(kind, fresh=True)


def said(found: agent_lookup.Found) -> str:
    return agent_lookup.sentence(found, agent_lookup.install(found.program), OTHERWISE)


def cli() -> str | None:
    return located("claude").path


def _signed_in(path: str) -> bool | None:
    if os.environ.get("ANTHROPIC_API_KEY") or os.environ.get("CLAUDE_CODE_OAUTH_TOKEN"):
        return True
    try:
        out = agent_lookup.run([path, "auth", "status"], child_env(path), CHECK_WAIT)
    except (OSError, subprocess.SubprocessError):
        return None
    try:
        data = json.loads(out.stdout)
    except ValueError:
        return None
    return bool(data.get("loggedIn")) if isinstance(data, dict) and "loggedIn" in data else None


def info(fresh: bool = False) -> dict:
    if not fresh and _cache["value"] is not None and time.time() - _cache["at"] < 60:
        return _cache["value"]
    found = located("claude", fresh)
    signed = _signed_in(found.path) if found.state == "runs" else None
    _cache["value"], _cache["at"] = agent_lookup.answer(found, INSTALL, OTHERWISE) | {"signedIn": signed, "install": INSTALL}, time.time()
    return _cache["value"]


def workdir() -> str:
    raw = os.environ.get("FORMTOOLS_AGENT_DIR", "").strip()
    folder = Path(raw).expanduser() if raw else config.data_dir() / "Agent"
    folder.mkdir(parents=True, exist_ok=True)
    return str(folder)


class Agent:
    def __init__(self) -> None:
        self.proc: subprocess.Popen | None = None
        self.gen = 0
        self.mode = "ask"
        self.session: str | None = None
        self.state = "idle"
        self.log: list[dict] = []
        self.subscribers: set[asyncio.Queue] = set()
        self.lock = threading.Lock()
        self.waiting: dict[str, dict] = {}
        self.names: dict[str, str] = {}
        self.streamed: set[str] = set()
        self.message_id = ""
        self.stderr_tail: list[str] = []
        self.token: str | None = None

    def describe(self) -> dict:
        return {"running": self.proc is not None and self.proc.poll() is None, "state": self.state, "mode": self.mode, "session": self.session}


AGENT = Agent()


def _deliver(msg: dict) -> None:
    for q in list(AGENT.subscribers):
        if q.qsize() < 4000:
            q.put_nowait(msg)


def publish(msg: dict, keep: bool = True) -> None:
    if keep:
        with AGENT.lock:
            AGENT.log.append(msg)
            del AGENT.log[:-LOG_KEEP]
    terminal.call_in_loop(_deliver, msg)


def set_state(state: str) -> None:
    AGENT.state = state
    publish({"type": "state", **AGENT.describe()}, keep=False)


def backlog() -> list[dict]:
    with AGENT.lock:
        return list(AGENT.log)


def _write(obj: dict) -> bool:
    proc = AGENT.proc
    if proc is None or proc.poll() is not None or proc.stdin is None or proc.stdin.closed:
        return False
    try:
        proc.stdin.write(json.dumps(obj) + "\n")
        proc.stdin.flush()
        return True
    except (BrokenPipeError, ValueError, OSError):
        return False


def _respond(request_id: str, body: dict) -> None:
    _write({"type": "control_response", "response": {"subtype": "success", "request_id": request_id, "response": body}})


def summary(name: str, inp: dict) -> str:
    if name == "Bash":
        return str(inp.get("command") or "")[:400]
    path = inp.get("file_path") or inp.get("notebook_path") or inp.get("path")
    if path:
        return str(path)[:400]
    if not inp:
        return ""
    return json.dumps(inp, ensure_ascii=False)[:240]


def _decide(request_id: str, req: dict, gen: int) -> None:
    name, inp = str(req.get("tool_name") or ""), req.get("input") or {}
    if AGENT.mode == "plan" or name == "ExitPlanMode":
        return _respond(request_id, {"behavior": "deny", "message": "Plan mode is on in formtools: describe the plan and the person will switch modes to carry it out."})
    if name == "AskUserQuestion":
        return _respond(request_id, {"behavior": "deny", "message": "Questions cannot be shown here: ask in your reply instead."})
    blocked = refused_inside(name)
    if blocked:
        return _respond(request_id, {"behavior": "deny", "message": blocked})
    gate ={"event": threading.Event(), "allow": False}
    AGENT.waiting[request_id] = gate
    publish({"type": "permission", "id": request_id, "tool": name, "summary": summary(name, inp)})
    gate["event"].wait(PERMISSION_WAIT)
    AGENT.waiting.pop(request_id, None)
    publish({"type": "permission_done", "id": request_id, "allowed": bool(gate["allow"])})
    if AGENT.gen != gen:
        return
    if gate["allow"]:
        _respond(request_id, {"behavior": "allow", "updatedInput": inp})
    else:
        _respond(request_id, {"behavior": "deny", "message": f"The person declined this {name} call. Do not retry it the same way; say what you would have done instead."})


def answer(request_id: str, allow: bool) -> bool:
    gate = AGENT.waiting.get(request_id)
    if gate is None:
        return False
    gate["allow"] = allow
    gate["event"].set()
    return True


def _text_of(c) -> str:
    if isinstance(c, str):
        return c
    if isinstance(c, list):
        return "\n".join(str(x.get("text") or "") for x in c if isinstance(x, dict) and x.get("type") == "text")
    return ""


def _on_stream(e: dict) -> None:
    t = e.get("type")
    if t == "message_start":
        AGENT.message_id = str((e.get("message") or {}).get("id") or time.time())
    elif t == "content_block_start":
        block = e.get("content_block") or {}
        kind = block.get("type")
        if kind in ("text", "thinking"):
            AGENT.streamed.add(AGENT.message_id)
            publish({"type": "block", "id": f"{AGENT.message_id}:{e.get('index', 0)}", "kind": kind})
    elif t == "content_block_delta":
        d = e.get("delta") or {}
        piece = d.get("text") if d.get("type") == "text_delta" else d.get("thinking") if d.get("type") == "thinking_delta" else None
        if piece:
            publish({"type": "delta", "id": f"{AGENT.message_id}:{e.get('index', 0)}", "text": piece})


def _on_assistant(message: dict) -> None:
    mid = str(message.get("id") or "")
    for i, b in enumerate(message.get("content") or []):
        if not isinstance(b, dict):
            continue
        if b.get("type") == "tool_use":
            name, inp, tid = str(b.get("name") or ""), b.get("input") or {}, str(b.get("id") or "")
            AGENT.names[tid] = name
            publish({"type": "tool", "id": tid, "name": name, "summary": summary(name, inp)})
            if name == "Bash":
                terminal.agent_write(f"\x1b[1;36m$\x1b[0m {inp.get('command') or ''}\n")
        elif b.get("type") in ("text", "thinking") and mid not in AGENT.streamed:
            key = "text" if b["type"] == "text" else "thinking"
            publish({"type": "block", "id": f"{mid}:{i}", "kind": b["type"]})
            publish({"type": "delta", "id": f"{mid}:{i}", "text": str(b.get(key) or "")})


def _on_results(message: dict) -> None:
    content = message.get("content")
    if not isinstance(content, list):
        return
    for b in content:
        if not isinstance(b, dict) or b.get("type") != "tool_result":
            continue
        tid, text, bad = str(b.get("tool_use_id") or ""), _text_of(b.get("content"))[:20_000], bool(b.get("is_error"))
        publish({"type": "tool_result", "id": tid, "text": text[:2000], "error": bad})
        if AGENT.names.get(tid) == "Bash" and text.strip():
            color = "\x1b[31m" if bad else "\x1b[2m"
            terminal.agent_write(f"{color}{text.rstrip()}\x1b[0m\n")


def _read(proc: subprocess.Popen, gen: int, token: str) -> None:
    for line in proc.stdout:
        if AGENT.gen != gen:
            return
        try:
            ev = json.loads(line)
        except ValueError:
            continue
        t, parent = ev.get("type"), ev.get("parent_tool_use_id")
        if t == "stream_event" and not parent:
            _on_stream(ev.get("event") or {})
        elif t == "assistant":
            _on_assistant(ev.get("message") or {})
        elif t == "user" and not parent:
            _on_results(ev.get("message") or {})
        elif t == "system" and ev.get("subtype") == "init":
            AGENT.session = ev.get("session_id") or AGENT.session
            set_state("busy" if AGENT.state == "busy" else "ready")
        elif t == "control_request":
            req = ev.get("request") or {}
            if req.get("subtype") == "can_use_tool":
                threading.Thread(target=_decide, args=(ev.get("request_id"), req, gen), daemon=True).start()
            else:
                _respond(ev.get("request_id"), {})
        elif t == "result":
            AGENT.session = ev.get("session_id") or AGENT.session
            bad = bool(ev.get("is_error")) or ev.get("subtype") not in (None, "success")
            text = str(ev.get("result") or "")
            if bad and ("login" in text.lower() or "api key" in text.lower()):
                text += " Open a terminal, run claude and sign in with /login, then send again."
            publish({"type": "result", "ok": not bad, "text": text if bad else "", "costUsd": ev.get("total_cost_usd")})
            set_state("ready")
    agents.revoke(token)
    if AGENT.gen != gen:
        return
    tail = " ".join(AGENT.stderr_tail[-3:]).strip()
    AGENT.proc = None
    publish({"type": "notice", "text": f"Claude Code stopped{': ' + tail if tail else '.'}"})
    set_state("exited")


def _drain(proc: subprocess.Popen, gen: int) -> None:
    for line in proc.stderr:
        if AGENT.gen != gen:
            return
        AGENT.stderr_tail.append(line.rstrip())
        del AGENT.stderr_tail[:-20]


def allowed_tools() -> str:
    return ",".join(pre_approved_names())


def spaced(word: str) -> bool:
    return any(c in word for c in " \t")


def windows_words(path: str, mcp_file: str, token: str, folder: Path, text: str) -> tuple[str, str, str]:
    note = agents.note_file(token, text)
    path, mcp_file, note = agent_lookup.short_name(path), agent_lookup.short_name(mcp_file), agent_lookup.short_name(note)
    if spaced(mcp_file) or spaced(note):
        mcp_file, note = agents.beside(folder, token, mcp_file, note)
    return path, mcp_file, note


def type_when_ready(session: terminal.Session, text: str, limit: float = 45.0) -> None:
    def wait() -> None:
        started, seen, still = time.time(), "", 0.0
        while session.alive and time.time() - started < limit:
            time.sleep(0.3)
            now = session.scrollback()[-2000:]
            still = still + 0.3 if now and now == seen else 0.0
            seen = now
            if still >= 1.5:
                terminal.write(session.id, PASTE[0] + text + PASTE[1] + "\r")
                return
    threading.Thread(target=wait, name=f"first-message-{session.id}", daemon=True).start()


def chat_argv(path: str, mode: str, mcp_file: str, note: str | None = None) -> list[str]:
    args = [path, "-p", "--input-format", "stream-json", "--output-format", "stream-json", "--verbose", "--include-partial-messages",
            "--permission-prompt-tool", "stdio", "--permission-mode", MODES[mode], *(["--append-system-prompt-file", note] if note else ["--append-system-prompt", NOTE]),
            "--mcp-config", mcp_file, "--strict-mcp-config"]
    if AGENT.session:
        args += ["--resume", AGENT.session]
    return agent_lookup.start_argv(args)


def chat_launch(path: str, mode: str, mcp_file: str, token: str) -> list[str]:
    try:
        return chat_argv(path, mode, mcp_file)
    except agent_lookup.CommandLineRefused:
        if not agent_lookup.windows():
            raise
    path, mcp_file, note = windows_words(path, mcp_file, token, Path(workdir()), NOTE)
    return chat_argv(path, mode, mcp_file, note)


def start(mode: str = "ask", fresh: bool = False, port: int = config.BACKEND_PORT) -> dict:
    if mode not in MODES:
        raise ValueError("The mode is ask, auto-edits or plan.")
    found = info()
    if not found["installed"]:
        raise LookupError(found["said"])
    running = AGENT.proc is not None and AGENT.proc.poll() is None
    if running and AGENT.mode == mode and not fresh:
        return AGENT.describe()
    if running or AGENT.proc is not None:
        stop(quiet=True)
    if fresh:
        AGENT.session = None
        with AGENT.lock:
            AGENT.log.clear()
    AGENT.mode = mode
    token, mcp_file = agents.issue(port)
    AGENT.token = token
    AGENT.gen += 1
    gen = AGENT.gen
    AGENT.stderr_tail.clear()
    AGENT.streamed.clear()
    AGENT.names.clear()
    set_state("starting")
    try:
        proc = subprocess.Popen(chat_launch(found["path"], mode, mcp_file, token), cwd=workdir(), env=child_env(found["path"]), stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True, bufsize=1)
    except OSError as exc:
        agents.revoke(token)
        AGENT.token = None
        set_state("exited")
        raise RuntimeError(f"Claude Code could not start: {exc}")
    AGENT.proc = proc
    threading.Thread(target=_read, args=(proc, gen, token), name="claude-read", daemon=True).start()
    threading.Thread(target=_drain, args=(proc, gen), name="claude-err", daemon=True).start()
    _write({"type": "control_request", "request_id": "formtools-init", "request": {"subtype": "initialize", "hooks": None}})
    set_state("ready")
    return AGENT.describe()


def send(text: str) -> None:
    if AGENT.proc is None or AGENT.proc.poll() is not None:
        raise LookupError("Claude Code is not running: start it first.")
    publish({"type": "user", "text": text})
    if not _write({"type": "user", "message": {"role": "user", "content": [{"type": "text", "text": text}]}, "parent_tool_use_id": None, "session_id": ""}):
        raise RuntimeError("Claude Code did not take the message.")
    set_state("busy")


def stop(quiet: bool = False) -> dict:
    proc = AGENT.proc
    AGENT.gen += 1
    AGENT.proc = None
    if AGENT.token is not None:
        agents.revoke(AGENT.token)
        AGENT.token = None
    for gate in list(AGENT.waiting.values()):
        gate["allow"] = False
        gate["event"].set()
    if proc is not None:
        try:
            proc.terminate()
            proc.wait(timeout=3)
        except subprocess.TimeoutExpired:
            proc.kill()
        except OSError:
            pass
    if not quiet:
        publish({"type": "notice", "text": "Stopped."})
    set_state("stopped")
    return AGENT.describe()


def program() -> str | None:
    found = located("claude")
    return found.path if found.state == "runs" else None


def terminal_argv(path: str, mcp_file: str, prompt: str | None, resume: str | None, note: str | None = None) -> list[str]:
    cmd = [path, "--mcp-config", mcp_file, "--allowedTools", allowed_tools(), *(["--append-system-prompt-file", note] if note else ["--append-system-prompt", TERMINAL_NOTE])]
    if resume:
        cmd += ["--strict-mcp-config", "--resume", resume]
    if prompt:
        cmd += ["--", prompt]
    return agent_lookup.start_argv(cmd)


def launch(path: str, prompt: str | None, resume: str | None, mcp_file: str, token: str, folder: Path) -> tuple[list[str], str | None]:
    try:
        return terminal_argv(path, mcp_file, prompt, resume), None
    except agent_lookup.CommandLineRefused:
        if not agent_lookup.windows():
            raise
    path, mcp_file, note = windows_words(path, mcp_file, token, folder, TERMINAL_NOTE)
    try:
        return terminal_argv(path, mcp_file, prompt, resume, note), None
    except agent_lookup.CommandLineRefused:
        if not prompt:
            raise
    return terminal_argv(path, mcp_file, None, resume, note), prompt


def open_terminal(port: int, prompt: str | None = None, resume: str | None = None, cols: int = 100, rows: int = 30, fresh: bool = False) -> dict:
    with _open_lock:
        running = terminal.live_claude()
        if running is not None and not fresh and not resume:
            if prompt:
                terminal.write(running.id, prompt.replace("\r\n", "\n").replace("\r", "\n") + "\r")
            return running.describe()
        found = usable("claude")
        if found.state != "runs":
            raise LookupError(said(found))
        path = found.path
        title = "Claude Code (from Chat)" if resume else "Claude Code"
        token, mcp_file = agents.issue(port)
        try:
            folder = workdir()
            argv, later = launch(path, prompt, resume, mcp_file, token, Path(folder))
            session = terminal.open_session(folder, cols, rows, title, argv, child_env(path), "claude")
        except BaseException:
            agents.revoke(token)
            raise
        session.on_close.append(lambda: agents.revoke(token))
        if later:
            type_when_ready(session, later.replace("\r\n", "\n").replace("\r", "\n"))
        return session.describe()
