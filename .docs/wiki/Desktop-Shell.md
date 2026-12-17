# Desktop shell

The desktop shell is the Tauri 2 program in `src-tauri/`. It shows a splash, starts the frozen engine from the app's `engine/` resource folder on a free loopback port, hands the window its key, and shows the window the engine serves. It also carries the native half of the desktop utilities (screen capture, text recognition, Awake, always on top, global shortcuts, the overlay windows) and the operating system integration (file manager menu entries and the Linux thumbnailer). The engine ships as a resource folder, not as a Tauri `externalBin`.

## Layout

| Path | What lives there |
| --- | --- |
| `src-tauri/src/main.rs` | single instance, splash, engine start, the initialization script with the window key, the main window, plugins, app commands |
| `src-tauri/src/engine_start.rs` | waits for the engine's address (90 seconds) and key (10 seconds), says why a start failed, reads the engine log tail |
| `src-tauri/src/packaged.rs` | where a release build finds `formtools-engine` in each bundle layout |
| `src-tauri/src/win_job.rs` | a Windows job object, so the engine's process tree ends with the shell |
| `src-tauri/src/titlebar.rs`, `src-tauri/src/traffic_lights.rs` | the frameless window on Windows and Linux; the macOS window buttons |
| `src-tauri/src/desk/` | desktop utilities: `capture.rs`, `ocr.rs`, `overlay.rs`, `awake.rs`, `topmost.rs`, `shortcuts.rs`, `caps.rs` |
| `src-tauri/src/osint/` | file manager menu entries (view, convert, resize, rename, hash) per system: `linux.rs`, `macos.rs`, `registry.rs` (Windows) |
| `src-tauri/src/files.rs` | files handed to the app at start or by a second launch |
| `src-tauri/src/ui_scale.rs`, `src-tauri/src/window_state.rs`, `src-tauri/src/reveal.rs`, `src-tauri/src/text_edit.rs` | interface size, window state, first-paint reveal, edit menu actions |
| `src-tauri/src/desktop_entry.rs`, `src-tauri/src/system_wayland.rs` | the AppImage's applications menu entry; the system's Wayland libraries for the AppImage |
| `src-tauri/tauri.conf.json` | identifier `ai.nodemode.formtools`, version (a version site), bundle targets `all`, resources `engine/`, `LICENSE`, `NOTICE.md`, `THIRD-PARTY-NOTICES.txt`, the updater block |
| `src-tauri/tauri.macos.conf.json`, `src-tauri/tauri.windows.conf.json` | per-system overrides |
| `src-tauri/formtools.desktop.hbs` | the Linux desktop entry template |
| `src-tauri/capabilities/` | permissions for the main window and the `overlay-*` windows |
| `src-tauri/windows/hooks.nsh` | the Windows installer stops a running engine before install and uninstall |
| `src-tauri/HASHOUT_LOG.md` | the shell's decision log |

## How it works

1. `main()` installs the single-instance plugin, then the global shortcut, clipboard, shell, dialog, opener and updater plugins.
2. The shell starts the engine with `FORMTOOLS_PORT=0`, `FORMTOOLS_WINDOW_KEY_STDOUT=1` and its own process id, and waits for the address and then the key on the engine's output (`engine_start.rs`). A start that fails says why before the last window closes.
3. The initialization script sets `window.__FORMTOOLS_WINDOW_KEY` only when the page's origin is the engine's.
4. On Windows and Linux the main window is built without decorations and the window draws its own title bar; on macOS the menus go to the system menu bar.
5. A desktop utility asks the shell for a screen capture, opens transparent `overlay-N` windows on each monitor showing `overlay.html`, and closes them when done. Text recognition uses macOS Vision, Windows.Media.Ocr, or tesseract on Linux.

`./formtools freeze` builds the engine folder with PyInstaller, copies it into the resource folder and runs its `--selfcheck`; `./build_app` or `./formtools desktop build` then bundles. `./formtools desktop dev` runs the shell against a development engine.

## The contract

1. Keys reach the page only through the origin-checked initialization script.
2. A new Tauri command is listed in `src-tauri/build.rs` (`APP_COMMANDS`) and gets a permission in `src-tauri/capabilities/` in the same change.
3. Overlay windows get only the narrow overlay capability, never the main window's.
4. Family modules (`desktop_entry.rs`, `ui_scale.rs`, `system_wayland.rs`) are copied unchanged from the family.
5. A new crate gets a `NOTICE.md` row and a line in the notices (`setup/notices_crates.py` reads them).

## Gotchas

- Screen capture tools are unsupported on Linux Wayland sessions and when the X11 display cannot be opened; the window says so.
- `FORMTOOLS_BUNDLED_WAYLAND=1` keeps the AppImage's own Wayland libraries if the system's cause trouble.
- `cargo check` for the Windows and macOS targets cannot fully run on Linux (the shell log records what was and was not checked); CI does not run a Rust job for this repository.

## Related

[[Architecture]] · [[Window]] · [[Engine-and-Tools]] · [[Releasing]]
