---
name: android-providers-menus
description: formtools for Android, the language model providers and the Assistant, provider keys, and the menus and titlebar on each system. Use when changing the Android shell in android/ or setup/build_android, what the engine leaves out on Android, the save sheet and file picker bridge, the Termux and Ollama dock tabs, Preferences Providers, the Assistant tab, the shared key store, the Window menu, the Linux titlebar setting or the macOS menu bar. Lists the real files and the rules each part keeps.
---

# android-providers-menus

## Android (contract C5)

| Where | What it does |
| --- | --- |
| `android/` | FormPDF's Kotlin shell: `MainActivity.kt` (WebView, window key and `__FORM_PLATFORM__` at document start, the `FormtoolsAndroid` bridge), `Engine.kt` (Keystore data key, `formtools_android.start`, engine provider), `Files.kt` (Inbox, 1 GiB cap on copies, shared volumes, locating picked files, saves only from the app's storage or, with All files access, a shared volume), `WindowStore.kt` (the window's `localStorage`, kept in the app's private storage). `EngineProvider.kt`, `Termux.kt`, `SecretKey.kt` are the family's shared files: never edit them here beyond the package line |
| `backend/formtools_android.py` | Starts the same FastAPI app on a free loopback port, data in `files/formtools`, FFmpeg from the native library folder (`FORMTOOLS_NATIVE_DIR`) |
| `backend/app/core/android.py` | One list of what Android leaves out: `available(name)`, `sentence(name)` and `AndroidGuard`, which answers 501 with one plain sentence for terminal tabs, agent installs, Claude Code in the window, the hosts file and environment variables, Who Has This Open, ExifTool and the trash |
| `backend/requirements_android.txt`, `setup/android_wheels.py` | Chaquopy's builds of numpy, Pillow, cryptography, Brotli, zstandard and psutil; pydantic-core and blake3 built with maturin; no rawpy, OpenEXR, psd-tools (PSD shows its flattened picture through Pillow), xxhash or libarchive |
| `setup/build_android`, `setup/android_binaries.py`, `setup/notices_android.py` | The APK, FFmpeg and its libraries from formai-binaries into `jniLibs` (stops without them unless `FORMAI_ANDROID_ALLOW_MISSING_BINARIES=1`), and the APK's notices with FFmpeg's LGPL texts |
| `frontend/src/io/android.ts`, `styles/android.css`, `ui/android-dock.ts` | Form factor (`data-os`, `data-form`, set by the boot script in `index.html` before the first paint), `androidSave`, `androidSaveBlob`, `androidSaveJob`, `androidPick`, the Termux and Ollama tabs |

Rules: All files access (`MANAGE_EXTERNAL_STORAGE`) is never asked at start, only from Browse, Allow Access, and the app must work without it; the engine on Android answers only the window's key, reading included; a save or export out of the app's private storage goes through `ACTION_CREATE_DOCUMENT` (never a browser download), while files written next to an original in shared storage stay there; intents take `content:` only; nothing is downloaded or run at run time; a feature Android cannot run says so through `android.sentence`, never silently.

Settings: the engine's port is new at each start, and a web view keeps `localStorage` per address, so nothing in it lasts by itself. `WindowStore.kt` on Android and `src-tauri/src/window_store.rs` on the desktop keep it and put it back before the page's first script. A new preference in `localStorage` is kept with no further work. Anything else the page stores (`sessionStorage`, IndexedDB, a cookie) is lost at the next start. Put the entries back once for each window, never on a reload, or Reset all preferences stops working. A change to one of the two files is checked against the other.

## Providers and the Assistant (contract C2)

- `backend/app/services/providers.py`: the nine presets and your own, stored as `providers` and `assistant` in the engine's `settings.json` (beside the outside agents choice, under `consent._lock`). OpenCode is `https://opencode.ai/inference/openai/v1`; a stored `https://opencode.ai/zen/v1` is kept and still works. `wire()` picks Responses for `gpt-` models, Messages for Anthropic and Anthropic-compatible OpenCode models, chat completions for the rest.
- `backend/app/routers/providers.py`: `/api/providers` (GET, PUT), `/api/providers/key`, `/api/providers/models`, `/api/assistant`, all behind the window key. The Assistant runs `list_commands`, `describe_command` and `run_command` from `routers/mcp.py`, so it can only do what the window's commands do; Blocked stops it.
- Keys: `backend/app/core/form_secrets.py` is the family's shared store, copied unchanged; `services/keys.py` configures it once at start. Never log a key, never put one in a settings file or an environment.
- Window: `frontend/src/ui/providers-page.ts` (Preferences, Providers) and `ui/assistant.ts` (the dock's Assistant tab, off until turned on).

## Menus and the titlebar (contract C4)

- One command list in `frontend/src/app.ts` feeds the in-window menu bar, the macOS menu bar (`ui/native-menu.ts`), shortcuts, the palette, MCP and the Assistant. Menus: File, Edit, View, Tools, Desktop, Window, Help.
- Windows and Linux: `src-tauri/src/titlebar.rs` builds the main window without decorations and tells the page in `__FORMTOOLS_TITLEBAR`; `ui/caption-buttons.ts` draws minimise, maximise or restore, close and the resize edges. Linux's Use the Desktop's Titlebar is kept in `titlebar.json` in the app's config folder and read before the window is built.
- macOS: the boot script marks `has-native-menus` before the first paint; no menu bar is drawn in the window, ever.
- Android: the full menu row on every form factor, scrolling sideways when narrow.
