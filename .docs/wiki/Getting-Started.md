# Getting started

## Download the app

Most people need none of the tooling below. The README's Download table links the installers for macOS, Windows and Linux on formai.tools. Every build is compiled, signed and released by formcompiler; the releases are listed on formcompiler's releases page under `formtools-v`.

The Android APK, formtools-<version>-android-arm64.apk, is attached to the same release when formcompiler's experimental Android extra builds it. It needs Android 14 or later on 64-bit Arm (`arm64-v8a`). See [[Android]].

## Requirements to run from source

- Python 3.12 or newer.
- Node.js 20.19 or newer (`frontend/package.json` engines); CI uses Node 22.
- Rust, only for the desktop window.

`./formtools doctor` (`formtools.bat doctor` on Windows) checks the toolchain, the installs and the ports.

## macOS and Linux

```sh
git clone git@github.com:nodemode-dev/formtools.git
cd formtools
./formtools_oc_install     # backend venv, Python packages, frontend packages
./formtools                # engine on 127.0.0.1:8360 and the window at http://127.0.0.1:5360
```

- `./formtools_oc_install` runs `setup/install_all`, which runs `setup/install_backend` and `setup/install_frontend`. `--lite` is accepted and changes nothing yet.
- `./formtools backend` or `./formtools frontend` boots one half. `FORMTOOLS_PORT` moves the engine; the window's dev server stays on 5360 (preview 5361).
- `./formtools desktop dev` opens the desktop window around the same engine. Run `./formtools install-desktop` first (PyInstaller, plus a check of the Rust and Tauri toolchain).
- The engine keeps its settings and logs in the platform's app data folder (`~/Library/Application Support/FormTools`, `%APPDATA%\FormTools`, or `$XDG_DATA_HOME/FormTools`), or in `FORMTOOLS_DATA_DIR`.

## Windows

Use the batch twins: `formtools_oc_install.bat`, then `formtools.bat`, `formtools.bat desktop dev` and so on. Every shell script in `setup/` has a `.bat` beside it except `setup/build_android`, a bash script with no batch twin (formcompiler runs it on Ubuntu). `formtools.bat` also routes `mcp`, `cli`, `agents`, `mcpb` and `sparkle` to the Python scripts in `setup/`.

## Build

| Goal | Command | Result |
| --- | --- | --- |
| Production window | `./formtools build` (`setup/build_frontend`) | the built window in frontend/dist |
| Serve the built window from the engine | `./formtools serve` | one process on 127.0.0.1:8360 |
| Freeze the engine | `./formtools freeze` (`setup/freeze_backend`) | a PyInstaller onedir copied to src-tauri/engine, then its `--selfcheck` |
| Desktop app, start to finish | `./build_app` (`build_app.bat` on Windows) | engine, window and bundle; `--open`, `--clean`, `--install` and `--bundles` (Linux), `--no-install` (macOS), `--config` |
| Desktop bundle only | `./formtools desktop build` (`setup/desktop_build`) | bundles under src-tauri/target/release/bundle |
| Claude Desktop extension | `./formtools mcpb build DIR` | formtools.mcpb in DIR |
| Browser demos | `npm run demo` in `frontend/` | the three offline demo pages |
| Android APK | `setup/build_android <version>` | see [[Android]] |

The folders named in plain text above are build output and are not in the repository.

## Tests

`./formtools test` runs both layers; `./formtools test unit` (vitest in `frontend/`) or `./formtools test engine` (pytest in `backend/tests/`) runs one. The engine layer needs `pytest` and `httpx` in the backend venv. `docs/TESTING.md` has the rules every test follows.

## First steps in the app

1. Open a folder from Home: the folder browser shows thumbnails with star ratings and colour labels.
2. Open a picture: the viewer shows it with the information panel (rating, label, histogram, file details).
3. Select several pictures and choose Batch convert: add actions, pick an output format and naming tokens, check the names, convert.
4. Try the demos from Home, Help > Demos, or the `demo-photos`, `demo-family` and `demo-bench` commands: each is a folder the engine makes on your computer.

## Next

[[Architecture]] for how the parts fit, [[Agents-and-MCP]] to drive FormTools from an agent.
