# Architecture

FormTools is one engine with several faces. The Python engine reads files, decodes pictures, runs batch jobs and talks to FFmpeg and ExifTool; the window renders what it returns and sends requests; the command line and the MCP server call the same engine. Each feature area is a tool module that registers itself with the engine at start, so a module that fails to load is reported and the rest keep working.

## The pieces

| Piece | Where | Job | Page |
| --- | --- | --- | --- |
| Window | `frontend/` | vanilla TypeScript and Vite: Home, folder browser, viewers, tools, Preferences, command palette, dock | [[Window]] |
| Engine | `backend/` | Python and FastAPI: the tool registry, file access, jobs, MCP, terminals, providers | [[Engine-and-Tools]] |
| Tool modules | `backend/app/tools/` | ten modules: batch, demos, desktop, exif, files, image, media, model, remote, utilities | [[Engine-and-Tools]] |
| Desktop shell | `src-tauri/` | Tauri 2: splash, window, menus, file dialogs, the desktop utilities' native side, the engine start | [[Desktop-Shell]] |
| Overlay window | `frontend/overlay.html`, `frontend/src/overlay/` | the full-screen layer for the colour picker, ruler, text extractor, zoom and draw, and timer | [[Desktop-Shell]] |
| Android shell | `android/` | Kotlin WebView app; the engine runs in process under Chaquopy | [[Android]] |
| MCP, CLI and skills | `backend/app/routers/mcp.py`, `setup/mcp_stdio.py`, `setup/cli.py`, `.claude/skills/` | 35 tools over HTTP and a stdio bridge, the outside agents rule, two skill packs | [[Agents-and-MCP]] |
| Scripts | `setup/`, `formtools`, `formtools.bat` | install, boot, build, freeze, desktop, test, agents, doctor | [[Getting-Started]] |

## Top-level folders

| Folder | What lives there |
| --- | --- |
| `frontend/` | the window; `frontend/src/main.ts` boots it and `frontend/src/app.ts` holds the menus and shell |
| `backend/` | the engine; `backend/formtools_engine.py` is the entry for the server, `--selfcheck` and the frozen program |
| `src-tauri/` | the desktop shell (Rust) |
| `android/` | the Android shell (Gradle, Kotlin) |
| `setup/` | every script behind `./formtools`, with `.bat` twins |
| `agents/` | `agents/manifest.json`, written by `./formtools agents sync` |
| `.claude/skills/`, `.agents/skills/` | the skill packs and their mirror |
| `demo/`, `demos/` | three offline demos that replay recorded engine answers |
| `docs/` | `docs/TESTING.md`, `docs/family-formats/`, `docs/encyclopedia/` and README images |
| `scripts/` | `scripts/demo-record.py`, which records the demos' engine answers |
| `assets/` | the app icon at several sizes |

## How a request flows

1. The window sends a request to the engine on 127.0.0.1:8360 (a free port in the desktop app). `HostGuard` (`backend/app/core/guard.py`) refuses other hosts and origins.
2. Every request that changes something (any method but GET, HEAD and OPTIONS) needs the window key header, which only the window holds (`backend/app/core/window_key.py`). `/mcp` and `/api/window/key` are the exceptions; `/mcp` has its own token and the outside agents rule.
3. The router of the tool module handles it. Long work (a batch, a duplicate search, a disk usage walk) becomes a job (`backend/app/core/jobs.py`) that the window polls at `/api/jobs` and can cancel.
4. The window patches only what changed.

Agents take another path: an MCP call goes through `backend/app/routers/mcp.py`. A tool that is not read-only from an outside program waits for the person's answer in the window (`backend/app/services/consent.py`). `run_command` runs one of the window's own commands through the `/api/live` WebSocket (`backend/app/services/bridge.py`), so menus, shortcuts, the palette, the Assistant and agents share one command list.

On the desktop the shell starts the frozen engine and hands the window its key; on Android the shell starts the same engine in process; in a browser the window talks to the engine that `./formtools` started.

## Contract for new capabilities

- Work belongs in the engine. A new feature area is a tool module under `backend/app/tools/` that calls `registry.register(Tool(...))`; its routers, commands, formats and MCP tools come with it.
- Every MCP tool declares its effect: `reads`, `adds` or `alters`. The registry refuses a tool without one.
- The window renders once and patches in place; colours and z-index come from tokens; icons are inline `currentColor` SVG.
- A feature another Form app owns is a hand-off ("Open in ..."), not a copy.
- Every dependency is checked against `docs/encyclopedia/engines/engine-licensing-matrix.md` and gets a `NOTICE.md` row in the same commit.
