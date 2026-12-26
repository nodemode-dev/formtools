# Engine and tools

The engine is the Python and FastAPI program in `backend/`. It owns file access, decoding, batch jobs, the downloaded helper programs (FFmpeg and ExifTool), terminals, model providers and the MCP server. Each feature area is a tool module in `backend/app/tools/` that registers a `Tool` with the registry when it is imported: its routers, its commands, the file formats it opens and its MCP tools. The registry imports every module at start; a module that fails is logged and listed, and the others keep working.

## Layout

| Path | What lives there |
| --- | --- |
| `backend/formtools_engine.py` | entry: serve, `--selfcheck`, `--version`, `--thumbnail` (the Linux thumbnailer) |
| `backend/app/main.py` | `build()`: discovers tools, mounts the core routers and every tool router, adds `WindowKeyGuard`, `HostGuard` and on Android `AndroidGuard` |
| `backend/app/__init__.py` | the engine's version (a version site) |
| `backend/app/core/registry.py` | `Tool`, `Command`, `McpTool` (effect `reads`, `adds` or `alters`), `register`, `discover`, `startup`, `shutdown` |
| `backend/app/core/config.py` | ports (5360, 8360), `FORMTOOLS_PORT`, `FORMTOOLS_DATA_DIR`, `FORMTOOLS_DIST`, `is_android` |
| `backend/app/core/guard.py`, `backend/app/core/window_key.py` | loopback host and origin checks; the window key on every changing request |
| `backend/app/core/jobs.py` | cancellable background jobs, served at `/api/jobs` |
| `backend/app/core/android.py` | the one list of what Android leaves out, and the guard that answers for it |
| `backend/app/core/seal.py`, `backend/app/core/form_secrets.py` | the outside agents choice sealed with a keychain key; the family's secret store |
| `backend/app/routers/` | system, fs, mcp, live (the window's WebSocket), agents, terminal, claude_code, jobs, providers |
| `backend/app/services/` | consent (outside agents), bridge (commands run in the window), terminals, agent programs, providers and keys |
| `backend/requirements.txt`, `backend/requirements_desktop.txt`, `backend/requirements_macos.txt`, `backend/requirements_android.txt` | the engine's packages, the freeze extras, macOS's set and the Android set |
| `backend/tests/` | the engine test layer, grouped by area |
| `backend/HASHOUT_LOG.md` | the engine's decision log; each tool module has its own beside its code |

## The tool modules

| Module | Path | What it does |
| --- | --- | --- |
| image | `backend/app/tools/image/` | decode (RAW, PSD, EXR, HDR and the common formats), info, rating and label metadata, rotate and flip, crop, resize, save as, tone mapping |
| batch | `backend/app/tools/batch/` | the ordered action pipeline for convert, resize and rename, naming tokens, presets, a worker pool, rename undo |
| media | `backend/app/tools/media/` | probe, preview, stream and lossless copy through FFmpeg and ffprobe; `record.py` pins the FFmpeg release and every file's SHA-256 |
| model | `backend/app/tools/model/` | 3D model info and conversion to GLB, OBJ, STL, PLY or OFF (trimesh) |
| files | `backend/app/tools/files/` | archives (read, extract and create), fonts, text and data, checksums (`hashing.py`), path safety checks |
| utilities | `backend/app/tools/utilities/` | duplicates, disk usage, clean up, templates, who has a file open (`locks.py`), the trash |
| exif | `backend/app/tools/exif/` | finds, fetches and runs ExifTool |
| desktop | `backend/app/tools/desktop/` | hosts file and environment variables (with elevation), the Linux thumbnailer |
| demos | `backend/app/tools/demos/` | makes the three demo folders on the person's computer |
| remote | `backend/app/tools/remote/` | Remote Help: finds, installs on request (`record.py` pins it), starts and stops the separate `formremote` program and speaks to it over stdin and stdout; no MCP tool, by intent |

## How it works

`build()` in `backend/app/main.py` calls `registry.discover()`, which imports every package under `backend/app/tools/` in name order. Each package's `__init__.py` calls `registry.register(Tool(...))`. `lifespan` then starts logging, starts the key store (not on Android), logs any module that failed, and runs every tool's `startup` in the background; on shutdown it stops Claude Code sessions, terminals and every tool's `shutdown`.

FFmpeg is not bundled: `backend/app/tools/media/fetch.py` downloads the pinned release for this system from the formai-binaries releases (with a second address as fallback) into a per-person folder and checks every file against `backend/app/tools/media/record.py`. ExifTool is found in this order: `FORMTOOLS_EXIFTOOL`, `exiftool` on the PATH, then a copy fetched from the npm registry with a pinned integrity hash (`backend/app/tools/exif/fetch.py`). On Android FFmpeg ships inside the APK instead.

## The contract

1. A new feature area is a new package under `backend/app/tools/` with its own `router.py`, registered through `registry.register`. Do not mount its routers in `backend/app/main.py` by hand.
2. Every MCP tool declares `effect`: `reads` (runs for anyone), `adds` (new files only) or `alters` (deletes, moves or overwrites). The registry raises on a missing effect, and the outside agents rule depends on it.
3. Work that takes long runs as a job in `backend/app/core/jobs.py` and can be cancelled.
4. A helper program is fetched, never bundled, and every downloaded file is checked against a pinned hash.
5. Anything that cannot run on Android is listed in `backend/app/core/android.py` so the app says so in one sentence.
6. A new dependency is checked against `docs/encyclopedia/engines/engine-licensing-matrix.md`, gets a `NOTICE.md` row in the same commit, and keeps `python setup/notices.py --check` passing.
7. Decisions go to the HASHOUT log beside the code in the same change.

## Gotchas

- A tool module that raises on import does not stop the engine: look for "tool ... is not available" in the engine log.
- `requirements.txt` pins rawpy only where a wheel exists (not on Intel macOS).
- The engine's API docs routes are off (`docs_url=None`).

## Related

[[Architecture]] · [[Window]] · [[Agents-and-MCP]] · [[Android]]
