import json
import os
import subprocess
import tempfile
import threading
import time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from app.core import config
from app.services import agent_lookup, agents, claude_code, providers, terminal

TOKEN_VAR = "FORMTOOLS_INAPP_TOKEN"
CONFIG_VAR = "FORMTOOLS_MCP_CONFIG"
SIGN_IN = {"codex": ["login", "status"], "cursor": ["status"]}
_cache: dict = {"at": 0.0, "value": None}
PROGRAMS = {
    "codex": {"bin": "codex", "title": "Codex", "install": agent_lookup.install("codex")},
    "cursor": {"bin": "cursor-agent", "title": "Cursor", "install": agent_lookup.install("cursor")},
    "antigravity": {"bin": "agy", "title": "Antigravity", "install": agent_lookup.install("antigravity")},
    "grok": {"bin": "grok", "title": "Grok Build", "install": agent_lookup.install("grok")},
    "opencode": {"bin": "opencode", "title": "OpenCode", "install": agent_lookup.install("opencode")},
    "ollama": {"bin": "ollama", "title": "Ollama", "install": agent_lookup.install("ollama")},
}
TAB_FOLDER = "AgentTabs"
TAB_PREFIX = "tab-"
TAB_FILES = {"antigravity": (".agents", "mcp_config.json"), "grok": (".mcp.json",), "opencode": ("opencode.json",)}
OPENCODE_SCHEMA = "https://opencode.ai/config.json"
_tab_lock = threading.Lock()
_tab_folders: set[Path] = set()


def find(kind: str) -> str | None:
    return claude_code.located(kind).path


def tab_folder(kind: str) -> Path:
    folder = config.data_dir() / TAB_FOLDER / kind
    folder.mkdir(mode=0o700, parents=True, exist_ok=True)
    return folder


def _tab_file(folder: Path) -> Path:
    return folder.joinpath(*TAB_FILES[folder.parent.name])


def _table_name(path: Path) -> str:
    return "mcp" if path.name == "opencode.json" else "mcpServers"


def _left_token(folder: Path) -> str:
    try:
        path = _tab_file(folder)
        entry = _servers(path).get(_table_name(path), {}).get(agents.SERVER)
    except (OSError, ValueError):
        return ""
    return str((entry.get("headers") or {}).get(agents.INAPP_HEADER) or "") if isinstance(entry, dict) else ""


def _empty(folder: Path, token: str) -> None:
    remove_tab_entry(folder, token)
    path = _tab_file(folder)
    try:
        if path.exists() and {k: v for k, v in _servers(path).items() if k != "$schema"} == {_table_name(path): {}}:
            path.unlink()
        if path.parent != folder and path.parent.is_dir():
            path.parent.rmdir()
        folder.rmdir()
    except (OSError, ValueError):
        return


def open_tab_folder(kind: str, port: int, token: str) -> Path:
    base = tab_folder(kind)
    with _tab_lock:
        for left in base.glob(TAB_PREFIX + "*"):
            if left.is_dir() and left not in _tab_folders:
                _empty(left, _left_token(left))
        folder = Path(tempfile.mkdtemp(prefix=TAB_PREFIX, dir=base))
        _tab_folders.add(folder)
    try:
        write_tab_entry(folder, port, token)
    except BaseException:
        close_tab_folder(folder, token)
        raise
    return folder


def close_tab_folder(folder: Path, token: str) -> None:
    with _tab_lock:
        _empty(folder, token)
        _tab_folders.discard(folder)


def _servers(path: Path) -> dict:
    data = json.loads(path.read_text(encoding="utf-8") or "{}") if path.exists() else {}
    if not isinstance(data, dict) or not isinstance(data.get(_table_name(path), {}), dict):
        raise OSError(f"{path} is not an MCP servers file formtools can read, so it was left alone")
    return data


def _replace(path: Path, data: dict) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    part = path.with_name(path.name + f".part-{os.getpid()}")
    with os.fdopen(os.open(part, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600), "w", encoding="utf-8") as handle:
        handle.write(json.dumps(data, indent=2) + "\n")
    os.replace(part, path)


def write_tab_entry(folder: Path, port: int, token: str) -> None:
    path = _tab_file(folder)
    data = _servers(path)
    url, headers = f"http://127.0.0.1:{port}/mcp", {agents.INAPP_HEADER: token}
    kind = folder.parent.name
    if kind == "opencode":
        data.setdefault("$schema", OPENCODE_SCHEMA)
        entry = {"type": "remote", "url": url, "headers": headers, "enabled": True}
    else:
        entry = {"type": "http", "url": url, "headers": headers} if kind == "grok" else {"serverUrl": url, "headers": headers}
    data.setdefault(_table_name(path), {})[agents.SERVER] = entry
    _replace(path, data)


def remove_tab_entry(folder: Path, token: str) -> None:
    path = _tab_file(folder)
    try:
        data = _servers(path)
        table = data.get(_table_name(path), {})
        entry = table.get(agents.SERVER)
        if not isinstance(entry, dict) or (entry.get("headers") or {}).get(agents.INAPP_HEADER) != token:
            return
        del table[agents.SERVER]
        _replace(path, data)
    except (OSError, ValueError):
        return


def status(fresh: bool = False) -> dict:
    out = {}
    for kind, p in PROGRAMS.items():
        found = claude_code.located(kind, fresh)
        out[kind] = agent_lookup.answer(found, p["install"], claude_code.OTHERWISE) | {"signedIn": None, "install": "" if found.state == "runs" else p["install"], "title": p["title"], "label": p["title"]}
    _ollama_server(out["ollama"])
    return out


def _ollama_address() -> str:
    row = providers.find(providers.load(), "ollama")
    return (row or {}).get("base_url") or providers.preset("ollama").base_url


def _ollama_server(told: dict) -> None:
    if told.get("installed"):
        return
    address = _ollama_address()
    if providers.answers(address):
        told["server"] = address
        told["said"] = f"An Ollama server answers at {address}; choose Ollama in Preferences, Providers to use its models with the Assistant."


def _ollama_argv(path: str) -> tuple[list[str], str]:
    model = str((providers.find(providers.load(), "ollama") or {}).get("model") or "")
    if not model:
        listed = _ask(path, ["list"])
        rows = [line.split()[0] for line in (listed.stdout if listed is not None else "").splitlines()[1:] if line.strip()]
        model = rows[0] if rows else ""
    if model:
        return [path, "run", model], ""
    return [path, "list"], "Ollama has no model on this computer yet: run ollama pull and a model name in a terminal, then open Ollama again.\r\n"


def _ask(path: str, args: list[str]) -> subprocess.CompletedProcess | None:
    try:
        return agent_lookup.run([path, *args], claude_code.child_env(path), 10)
    except (OSError, subprocess.SubprocessError):
        return None


def _signed_in(path: str, kind: str) -> bool | None:
    out = _ask(path, SIGN_IN[kind])
    said = (out.stdout + out.stderr).lower() if out is not None else ""
    if "not logged in" in said or "not authenticated" in said:
        return False
    if out is not None and out.returncode == 0 and ("logged in" in said or "authenticated" in said):
        return True
    return None


def _describe(kind: str, fresh: bool = False) -> dict:
    p = PROGRAMS[kind]
    found = claude_code.located(kind, fresh)
    out = agent_lookup.answer(found, p["install"], claude_code.OTHERWISE) | {"signedIn": None, "install": p["install"], "title": p["title"], "label": p["title"]}
    if found.state == "runs" and kind in SIGN_IN:
        out["signedIn"] = _signed_in(found.path, kind)
    if kind == "ollama":
        _ollama_server(out)
    return out


def programs(fresh: bool = False) -> dict:
    if not fresh and _cache["value"] is not None and time.time() - _cache["at"] < 60:
        return _cache["value"]
    with ThreadPoolExecutor(max_workers=len(PROGRAMS) + 1) as pool:
        claude = pool.submit(claude_code.info, fresh)
        others = {kind: pool.submit(_describe, kind, fresh) for kind in PROGRAMS}
        value = {"claude": claude.result() | {"title": "Claude Code"}} | {kind: job.result() for kind, job in others.items()}
    _cache["value"], _cache["at"] = value, time.time()
    return value


def open_terminal(kind: str, port: int, cols: int = 100, rows: int = 30) -> dict:
    if kind not in PROGRAMS:
        raise ValueError(f"There is no agent program called {kind}.")
    found = claude_code.usable(kind)
    if found.state != "runs":
        raise LookupError(claude_code.said(found))
    path = found.path
    if kind == "ollama":
        line, first = _ollama_argv(path)
        return terminal.open_session(str(Path.home()), cols, rows, PROGRAMS[kind]["title"], agent_lookup.start_argv(line), terminal.base_env(), kind, first).describe()
    argv = agent_lookup.start_argv([path])
    token, mcp_file = agents.issue(port)
    env = claude_code.child_env(path, {TOKEN_VAR: token, CONFIG_VAR: mcp_file, "FORMTOOLS_MCP_URL": f"http://127.0.0.1:{port}/mcp"})
    own = None
    try:
        if kind in TAB_FILES:
            own = open_tab_folder(kind, port, token)
        session = terminal.open_session(str(own) if own else claude_code.workdir(), cols, rows, PROGRAMS[kind]["title"], argv, env, kind)
    except BaseException:
        agents.revoke(token)
        if own:
            close_tab_folder(own, token)
        raise
    session.on_close.append(lambda: agents.revoke(token))
    if own:
        session.on_close.append(lambda: close_tab_folder(own, token))
    return session.describe()


TITLES = {"claude": "Claude Code", **{kind: p["title"] for kind, p in PROGRAMS.items()}}


def _forget_when_done(session: terminal.Session) -> None:
    def wait() -> None:
        while session.alive:
            time.sleep(1.0)
        agent_lookup.forget()
        _cache["value"] = None
        claude_code._cache["value"] = None
    threading.Thread(target=wait, name=f"install-{session.id}", daemon=True).start()


def install_tab(kind: str, cols: int = 100, rows: int = 30) -> dict:
    if kind not in TITLES:
        raise ValueError(f"There is no agent program called {kind}.")
    env = terminal.base_env()
    argv, line = agent_lookup.install_argv(kind, env), agent_lookup.install(kind)
    if not argv:
        raise LookupError(f"formtools has no install command for {TITLES[kind]} on this computer.")
    title = f"Install {TITLES[kind]}"
    running = next((s for s in terminal.SESSIONS.values() if s.kind == "shell" and s.alive and s.title == title), None)
    if running is not None:
        return running.describe() | {"install": line}
    session = terminal.open_session(str(Path.home()), cols, rows, title, argv, env, "shell", f"\x1b[1m> {line}\x1b[0m\r\n")
    _forget_when_done(session)
    return session.describe() | {"install": line}
