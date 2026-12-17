# Window

The window is the vanilla TypeScript and Vite program in `frontend/`: Home, the folder browser, the viewers, the tool pages, Preferences, the command palette, the dock and the Assistant. It reads the window key before it starts, renders once, and patches in place as the engine answers. One command list feeds the menus, the shortcuts, the palette, the Assistant and agents; the window mirrors that list to the engine so an agent's `run_command` runs the same command the menu runs.

## Layout

| Path | What lives there |
| --- | --- |
| `frontend/index.html` | the page and its boot script (platform classes before the first paint) |
| `frontend/src/main.ts` | applies the Android platform, the interface size, loads the window key, then `startApp` |
| `frontend/src/app.ts` | the shell and `MENUS` (File, Edit, View, Tools, Desktop, Window, Help) |
| `frontend/src/ui/commands.ts`, `frontend/src/ui/palette.ts`, `frontend/src/ui/menu.ts` | the command list, the palette and the in-window menus |
| `frontend/src/ui/native-menu.ts`, `frontend/src/ui/osmenu.ts`, `frontend/src/ui/caption-buttons.ts` | the macOS menu bar, and formtools' own title bar on Windows and Linux |
| `frontend/src/automation/catalogue.ts`, `frontend/src/automation/bridge.ts` | mirrors the command list to the engine and runs commands the engine forwards from agents |
| `frontend/src/extensions/registry.ts`, `frontend/src/extensions/tools/index.ts` | the tool list shown on Home, by group |
| `frontend/src/ui/home.ts`, `frontend/src/ui/home/` | Home: navigation, drop target, suggestions |
| `frontend/src/ui/browser.ts`, `frontend/src/ui/inspector.ts`, `frontend/src/ui/crop.ts` | the folder browser, the information panel, crop |
| `frontend/src/ui/docview/` | text, code, data, CSV, JSON, SQLite, PDF, fonts, archives, checksums and hex views |
| `frontend/src/ui/model/` | the 3D viewer (three.js loaders and panel) |
| `frontend/src/ui/meta/` | rating, label and metadata panel |
| `frontend/src/ui/desk/` | the desktop utilities' pages (picker, ruler, text, zoom, timer, Awake, always on top, hosts, environment) |
| `frontend/src/overlay/`, `frontend/overlay.html` | the full-screen overlay those utilities draw on |
| `frontend/src/dock/` | the family's shared dock module (2.3.1), hash-locked |
| `frontend/src/dock-adapter.ts` | formtools' adapter for the dock: OpenCode and Ollama, the Grok Build label, the Assistant and Termux tabs |
| `frontend/src/ui/providers-page.ts`, `frontend/src/ui/assistant.ts`, `frontend/src/io/providers.ts` | Preferences, Providers and the Assistant tab |
| `frontend/src/io/api.ts`, `frontend/src/io/window-key.ts` | engine calls and the window key header |
| `frontend/src/io/android.ts`, `frontend/src/ui/android-dock.ts` | the Android save sheet and the Android dock |
| `frontend/src/ui/themes.ts`, `frontend/src/styles/tokens.css` | themes and tokens |
| `frontend/src/ui/icons.ts`, `frontend/src/ui/ft-icons.ts` | inline `currentColor` SVG icons |
| `frontend/vite.config.ts`, `frontend/vite.demo.config.ts` | dev server on 5360 (preview 5361), and the demo build |
| `frontend/tests/unit/` | vitest tests |
| `frontend/HASHOUT_LOG.md` | the window's decision log; `frontend/src/ui/desk/HASHOUT_LOG.md`, `frontend/src/ui/docview/HASHOUT_LOG.md`, `frontend/src/ui/model/HASHOUT_LOG.md`, `frontend/src/ui/meta/HASHOUT_LOG.md` and `frontend/src/overlay/HASHOUT_LOG.md` sit beside their code |

## How it works

In development Vite serves the window on 127.0.0.1:5360 with `host: false` and `strictPort`, and proxies `/api` (WebSockets included) and `/mcp` to the engine. `loadWindowKey` claims the window key from the engine once; every changing request then carries it. The window opens the `/api/live` WebSocket and posts its command list to `/api/commands/catalogue`, so agents and the Assistant can list and run the window's commands.

On Windows and Linux the shell builds the window without the system frame, and `caption-buttons.ts` draws the title bar with the menus and window buttons; on Linux, Preferences, Integration can keep the desktop's title bar. On macOS every menu is in the system menu bar.

## The contract

1. Render once, then patch in place, with space reserved before content arrives. Lists are keyed and patched row by row.
2. Colours and z-index from tokens only; icons are inline `currentColor` SVG; no icon libraries. The three-star sparkle icon is banned in any form; `./formtools sparkle` (also in CI) fails if it returns.
3. A new feature is a command in the one command list, so the menus, the palette, the Assistant and agents get it together.
4. Do not edit `frontend/src/dock/`; it is the shared module and `./formtools agents check` checks its hashes. App changes go in `frontend/src/dock-adapter.ts`.
5. On Android every save goes through `frontend/src/io/android.ts` (the save sheet), never a browser download.
6. Vite keeps `server.host` false with the pinned port.

## Gotchas

- The window key can be claimed once per engine; a second claim gets none, so a second window's changing requests are refused.
- `npm run build` runs `tsc --noEmit` first, so a type error fails the build.
- The 3D viewer needs WebGL.

## Related

[[Architecture]] · [[Engine-and-Tools]] · [[Desktop-Shell]] · [[Agents-and-MCP]]
