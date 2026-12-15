---
name: terminal-operator
description: Terminals, pseudo-terminals, Claude Code, the Chat tab, the window bridge and child processes in formtools. Use when changing the terminal dock (xterm in the window, PTYs in the engine), the Claude Code tabs or the Chat and its stream, the /api/live bridge that runs commands for agents, the in-app token on /mcp, or the window-only command list. Lists the real files and the rules process code must follow.
---

# terminal-operator

formtools has a terminal dock with shell, Claude Code and Chat tabs, ported from formvis with formlit's engine choices. The engine owns every process; the window only draws and sends keys.

## What exists

| Where | What it does |
| --- | --- |
| `backend/app/services/terminal.py`, `routers/terminal.py` | PTY sessions (`ptyprocess`, `pywinpty` on Windows, imported softly) with a 256 KB scrollback, resize, restart and close under `/api/terminal`; output on the WebSocket `/api/terminal/{id}/stream` (text frames are output, a binary frame is `{"type": "exit"}`; the window sends `input` and `resize`). Loopback Host and Origin, at most 24 sockets. A new shell starts in the home folder with `FORMTOOLS_TERMINAL`, `FORMTOOLS_ENGINE_URL` and `FORMTOOLS_MCP_URL` set |
| `backend/app/services/claude_code.py`, `routers/claude_code.py` | Finds `claude` (`FORMTOOLS_CLAUDE_BIN`, PATH, the usual install folders, the login shell). `POST /api/terminal/claude` opens a Claude Code tab with `--mcp-config` (a mode 0600 file in the data folder, removed when the tab closes) for this engine's own port and `--allowedTools` listing only the tools whose declared effect is not `alters` (`registry.McpTool.effect`, `routers/mcp.py` :: `pre_approved_names`); the Chat runs Claude Code in stream-JSON under `/api/agent/claude/{status,start,send,stop,permission}` and `/api/agent/claude/stream`; `/api/claude-code/status` reports the tab. Both work in `[data]/Agent` or `FORMTOOLS_AGENT_DIR` |
| `backend/app/services/agents.py` | `issue`, `revoke`, `clear`: one token per Chat run or Claude Code tab, written into that child's `--mcp-config` file (mode 0600, `[data]/AgentTokens`) as the `x-formtools-inapp` header; never in argv or in any environment, and dead when the tab closes, the Chat stops or the engine restarts. `routers/mcp.py` names such a caller "Claude Code in formtools" |
| `backend/app/core/window_key.py` | The per-launch window key. `WindowKeyGuard` refuses every request that is not GET, HEAD or OPTIONS unless it carries `X-Formtools-Window-Key`, except `OPEN` (`/mcp`, `/api/window/key`). The dock's GET routes call `window_key.require`. The sockets `/api/live`, `/api/terminal/{id}/stream` and `/api/agent/claude/stream` close with 4403 unless the first frame carries the key. The packaged shell passes `FORMTOOLS_WINDOW_KEY_STDOUT=1`, reads the `formtools-window-key: ` line before the address and sets `window.__FORMTOOLS_WINDOW_KEY` for the engine's own origin; from source the page claims the key once from `POST /api/window/key`. A new write route needs no code to be protected; one that must stay open is added to `OPEN` with a named caller |
| `backend/app/services/bridge.py`, `routers/live.py` | The window attaches to `/api/live`; `run_command` sends `{"t": "run", "id", "command", "params"}` and waits up to 60 seconds for `{"t": "result", "id", "ok", "result" or "error"}`. `POST /api/commands/catalogue` holds the window's mirrored commands for `list_commands` and `describe_command` |
| `backend/app/routers/mcp.py` | `WINDOW_ONLY`: `terminal-toggle`, `terminal-new`, `claude-code`, `claude-chat`, every `install-*` and `assistant` are refused to every agent; `frontend/src/automation/bridge.ts` refuses the same set |
| `backend/app/main.py` | Binds the event loop for the PTY pumps at start; stops the Chat and closes every terminal at shutdown |
| `frontend/src/dock/` | The family's shared dock module (tabs, Chat, side switch, More agents), copied whole from FormVis; never edited here, `./formtools agents check` fails when a file differs from its `MANIFEST.json` |
| `frontend/src/dock-adapter.ts`, `styles/dock-tokens.css`, `io/api.ts` | What the module knows about formtools: the routes above, the window key, host classes, storage key `formtools.dock`, and the `--dock-*` token map |
| `backend/app/services/agent_programs.py` | Codex, Cursor, Antigravity, Grok Build, OpenCode and Ollama tabs (`POST /api/terminal/agent`) when `codex`, `cursor-agent`, `agy`, `grok`, `opencode` or `ollama` is found by `agent_lookup.py`, each with its own in-app token in the child's environment; an Antigravity tab gets the `formtools_tab` entry in `.agents/mcp_config.json`, a Grok Build tab in `.mcp.json` and an OpenCode tab in `opencode.json` (under `mcp`, type `remote`), each in a folder of the tab's own, taken out when the tab closes. An Ollama tab runs the model chosen for the Ollama provider (or the first one Ollama lists) and gets no tools. OpenCode, Ollama and the Grok Build label are registered at run time in `claude_code.py`, so the hash-locked finder stays as the family ships it. `programs` answers `GET /api/agents/status`: Claude Code, Codex, Cursor, Antigravity, Grok Build, OpenCode and Ollama in one call, each with installed, version, signed in (true, false, or null when the program does not say) and its install line; it runs the programs' own version and sign-in commands, is kept for a minute, and is never called by the engine itself. Under Blocked a tab's token is refused like any other caller |

## Rules for terminal and process code

1. Process control belongs to the engine, never to page code. The page talks to the engine through `frontend/src/io/api.ts`.
2. A PTY endpoint runs code on this computer: every route and socket keeps the loopback Host and Origin checks, and the engine binds 127.0.0.1 only behind `core/guard.py`.
3. Every child ends when the dock closes it or the engine stops; never leave orphans.
4. Windows uses ConPTY through pywinpty; `setup/freeze_backend.bat` collects `winpty`, `setup/freeze_backend` adds `ptyprocess`.
5. The in-app token stays out of argv and logs. Nothing reads or stores a Claude Code sign-in.
6. A new dock command that starts a process is added to `WINDOW_ONLY` on both sides.
7. Record the change in `backend/HASHOUT_LOG.md` or `frontend/HASHOUT_LOG.md`, and update this table with any new file.

## Do not

- Do not shell out from a request handler with `shell=True` or an unvalidated string.
- Do not auto-approve a Chat permission request on the person's behalf.
