# NOTICE

formtools
Copyright (C) 2026 NodeAgentc, Inc.

Licensed under the Apache License, Version 2.0 (see `LICENSE`).

## Third-party software

Every dependency gets a row here with its name, version, licence and where it ships, after it clears the licence policy in `docs/encyclopedia/engines/engine-licensing-matrix.md`. Rust crates resolve exactly through `src-tauri/Cargo.lock`, npm packages through `frontend/package-lock.json`.

The full licence texts (copyright lines, conditions and disclaimers) of everything the app ships, the packages each row pulls in included, are in `THIRD-PARTY-NOTICES.txt`. It ships in every installer and inside the engine, and Settings, About shows it. `python3 setup/notices.py` writes it from the installed packages, the lock files and the cargo registry; `python3 setup/notices.py --check` (also in CI) fails when it does not cover what ships.

| Component | Version | Licence | Ships in |
| --- | --- | --- | --- |
| formvis shared UI files (`themes.ts`, `icons.ts`, `dom.ts`, `caption-buttons.ts`, `tokens.css`, `fonts.css`, `scrollbars.css`, `light-mode.css`, the `index.html` theme boot, the splash and boot sequence, `native-menu.ts` pattern), Copyright (C) 2026 NodeAgentc, Inc. | 1.98.7 | Apache-2.0 | frontend, desktop shell |
| Tauri, tauri-build, tauri-plugin-shell, -dialog, -updater, -single-instance, -opener | 2.12.x (Cargo.lock) | Apache-2.0 OR MIT | desktop shell |
| objc2, objc2-app-kit, objc2-foundation | 0.6, 0.3 | MIT | desktop shell (macOS) |
| regex, serde, serde_json | 1.x (Cargo.lock) | MIT OR Apache-2.0 | desktop shell |
| tauri-plugin-global-shortcut, tauri-plugin-clipboard-manager | 2.4.1, 2.5.0 | Apache-2.0 OR MIT | desktop shell (desktop utilities) |
| image | 0.25 (Cargo.lock) | MIT OR Apache-2.0 | desktop shell |
| x11rb | 0.14 | MIT OR Apache-2.0 | desktop shell (Linux capture and always on top) |
| xcap | 0.9 | Apache-2.0 | desktop shell (macOS and Windows capture) |
| windows | 0.62 | MIT OR Apache-2.0 | desktop shell (Windows) |
| objc2-vision and the objc2 crates it needs | 0.3 | Zlib OR Apache-2.0 OR MIT | desktop shell (macOS text recognition) |
| ExifTool by Phil Harvey | 13.60 | GPL-1.0-or-later OR Artistic-1.0-Perl | not shipped in the app: an `exiftool` on PATH (or `FORMTOOLS_EXIFTOOL`) is used first; otherwise the engine fetches, on request, the npm packages exiftool-vendored.pl or exiftool-vendored.exe 13.60.0 (MIT packaging by Matthew McEachen), checks the registry's sha512 integrity, and keeps it in the per-person folder `formtools-binaries`; it runs as a separate process |
| formremote (formai-binaries), Copyright (C) 2026 NodeAgentc, Inc. | 0.1.0 | Apache-2.0 | not shipped in the app: the engine fetches it on request from `nodemode-dev/formai-binaries`, checks the SHA-256 of the archive and of the program, and keeps it with its own notices in the per-person folder `formtools-binaries`; it runs as a separate process |
| Tesseract OCR | system copy, not shipped | Apache-2.0 | used on Linux when installed, run as a separate process |
| @tauri-apps/api | 2.12.4 | Apache-2.0 OR MIT | frontend |
| @tauri-apps/plugin-clipboard-manager | 2.5.0 | MIT OR Apache-2.0 | frontend (desktop utilities) |
| @fontsource/inter (Inter typeface) | 5.3.0 | OFL-1.1 | frontend |
| @fontsource/jetbrains-mono (JetBrains Mono typeface) | 5.3.0 | OFL-1.1 | frontend |
| three (three.js, with its `examples/jsm` loaders and OrbitControls) | 0.187.0 | MIT | frontend (3D viewer chunk, loaded on demand) |
| highlight.js | 11.12.0 | BSD-3-Clause | frontend (text viewer chunk) |
| markdown-it (with its bundled dependencies entities, linkify-it, mdurl, punycode.js, uc.micro) | 15.0.3 | MIT | frontend (Markdown chunk) |
| pdfjs-dist (pdf.js and its worker) | 6.5.438 | Apache-2.0 | frontend (PDF chunk) |
| xterm.js (@xterm/xterm) and its fit addon (@xterm/addon-fit) | 6.0.0, 0.11.0 | MIT | frontend (the terminal dock, View > Terminal) |
| FastAPI | 0.141.1 | MIT | engine |
| uvicorn[standard] | 0.53.0 | BSD-3-Clause | engine |
| Pillow | 12.3.0 | MIT-CMU | engine |
| NumPy | 2.5.3 | BSD-3-Clause (its wheels bundle further libraries, listed in the wheel's own licence file) | engine |
| rawpy with LibRaw | 0.27.1 | MIT; LibRaw used under its CDDL-1.0 option | engine (not on macOS x64, no wheel) |
| psd-tools | 1.23.0 | MIT | engine |
| OpenEXR | 3.5.2 | BSD-3-Clause | engine |
| trimesh | 5.2.0 | MIT | engine |
| fontTools | 4.68.0 | MIT | engine |
| Brotli (Python bindings with the brotli library) | 1.2.1 | MIT | engine (WOFF2 fonts) |
| blake3 (Python bindings and the BLAKE3 reference code) | 1.0.11 | CC0-1.0 OR Apache-2.0 | engine |
| xxhash (Python bindings with the xxHash library) | 4.0.2 | BSD-2-Clause | engine |
| zstandard (with the bundled zstd library) | 0.25.0 | BSD-3-Clause | engine |
| Send2Trash | 2.1.0 | BSD-3-Clause | engine |
| psutil | 7.2.2 | BSD-3-Clause | engine |
| libarchive-c | 5.3 | CC0-1.0 | engine; it loads the system libarchive (BSD-2-Clause) where one exists and is not bundled |
| formvis terminal and Claude Code engine files (`services/terminal.py`, `services/claude_code.py`, `routers/terminal.py`, `routers/claude_code.py`, with formlit 0.51.3's terminal environment and Claude Code folder) and formtxt's window bridge (`routers/live.py`, `services/bridge.py`, formtxt 0.30.8), ported to `backend/app`, Copyright (C) 2026 NodeAgentc, Inc. | 2.3.4 | Apache-2.0 | engine |
| ptyprocess | 0.7.0 | ISC | engine, the pseudo-terminals behind the terminal dock on macOS and Linux |
| pywinpty | 3.0.5 | MIT | engine, the same on Windows (ConPTY) |
| keyring 25.7.0 by Jason R. Coombs, with jaraco.classes 3.4.0, jaraco.context 6.1.2, jaraco.functools 4.6.0 and more-itertools 11.2.1 (on Linux jeepney 0.9.0, on Windows pywin32-ctypes) | 25.7.0 | MIT | engine, keeps the key that seals the outside agents choice and the language model provider keys in the system keychain; imported only when needed, so an engine without a keychain still starts |
| SecretStorage (Linux), pywin32-ctypes (Windows) | 3.5.0 | BSD-3-Clause | engine, keychain access for keyring |
| cryptography (with its statically linked OpenSSL), cffi, pycparser | 50.0.2, 2.x, 3.x (resolved at build) | Apache-2.0 OR BSD-3-Clause, MIT-0, BSD-3-Clause | engine on every system, required: the shared key store's AES-GCM file where no keychain answers (and on Android); on Linux also needed by SecretStorage |
| Packages FastAPI and uvicorn[standard] pull in: Starlette, Pydantic and pydantic-core, AnyIO, h11, httptools, uvloop (not on Windows), watchfiles, websockets, python-dotenv, PyYAML, click, idna, typing-extensions, typing-inspection, annotated-types, annotated-doc, attrs | resolved at build | MIT, BSD-3-Clause, Apache-2.0 OR MIT (per package, listed in `THIRD-PARTY-NOTICES.txt`) | engine |
| Python runtime (CPython) | 3.12 | PSF-2.0 | engine (frozen with it) |
| PyInstaller bootloader | 6.22.3 | GPL-2.0-or-later with the bootloader exception | engine (starts the frozen engine); the exception allows it with a program under any licence |
| Claude Code | the person's own install, not shipped | the person's own terms with its maker | the Claude Code tabs and the Chat tab run the `claude` program already installed on this computer as a separate process; formtools neither bundles it nor reads or stores its sign-in |
| FFmpeg and ffprobe (LGPL build with libvpx and libopus, configured `--disable-gpl --disable-nonfree --disable-version3`) | 7.1.5 (record 7.1.5-3) | LGPL-2.1-or-later | not shipped in the app: an `ffmpeg` on PATH is used first; otherwise the frozen engine downloads the family's pinned build from `nodemode-dev/formai-binaries` (and, when that address does not answer, from the older `nodemode-dev/formcut-binaries` address that builds made before the rename use and that keeps working), checks every file's SHA-256, and keeps it in the per-person folder `formcut-binaries/ffmpeg-7.1.5-3` shared with formcut and formvis; the binaries are run as separate processes. Source: the offer published with formai-binaries and formcut-binaries |
| formvis `ffmpeg_fetch.py` and `ffmpeg_record.py`, ported to `backend/app/tools/media/fetch.py` and `record.py`, Copyright (C) 2026 NodeAgentc, Inc. | 1.98.7 | Apache-2.0 | engine |
| PyInstaller | 6.22.3 | GPL-2.0 with the bootloader exception | build tool only; the exception covers the frozen engine |
| TypeScript, Vite, @tauri-apps/cli | 7.0.2, 8.3.5, 2.12.4 | Apache-2.0, MIT, Apache-2.0 OR MIT | build tools only |
| vitest | 5.0.5 | MIT | test only, not shipped |
| happy-dom | 21.0.4 | MIT | test only, not shipped |
| The three demo folders (pictures, documents, 3D models, sounds and the Demo Pixel font) | generated | Apache-2.0, own work | made on the person's computer by `backend/app/tools/demos`; nothing is bundled in the app and no third-party picture or font is used. The browser demo pages (`demo/`, `demos/family/`, `demos/bench/`) carry the engine's recorded answers for these folders in `assets/recording.js`, made by `scripts/demo-record.py` |

## Android

The Android app (`android/`, built by `setup/build_android`) carries its own `THIRD-PARTY-NOTICES.txt`, written by `setup/notices_android.py` from what the APK holds; Settings, About shows it there. The rows below are what it adds to or changes from the desktop table.

| Component | Version | Licence | Ships in |
| --- | --- | --- | --- |
| Chaquopy (with the CPython runtime it embeds and the OpenSSL, SQLite, bzip2 and xz it links) | 17.2.0 (Python 3.13) | MIT, PSF-2.0, Apache-2.0, blessing, bzip2-1.0.6, 0BSD | Android app, runs the engine inside the app |
| AndroidX AppCompat, Activity, Core, WebKit | 1.x | Apache-2.0 | Android app shell |
| Kotlin standard library | 2.2.21 | Apache-2.0 | Android app shell |
| NumPy, Pillow, cryptography with cffi, Brotli, zstandard, psutil | 1.26.2, 11.0.0, 42.0.8 with 1.17.1, 1.1.0, 0.23.0, 7.1.3 | BSD-3-Clause, MIT-CMU, Apache-2.0 OR BSD-3-Clause with MIT, MIT, BSD-3-Clause, BSD-3-Clause | Android app engine, Chaquopy's Android builds |
| pydantic-core, blake3 | 2.50.5, 1.0.11 | MIT, Apache-2.0 OR CC0-1.0 | Android app engine, built for Android by `setup/android_wheels.py` |
| wsproto | 1.2.0 | MIT | Android app engine (websockets for uvicorn) |
| FFmpeg and ffprobe with their seven libraries (the same LGPL build, triple `aarch64-linux-android`) | the engine's record | LGPL-2.1-or-later | Android app: `libffmpeg.so`, `libffprobe.so` and the libraries in `jniLibs/arm64-v8a`, taken from formai-binaries when the APK is built and checked against the record's SHA-256; separate programs started from the app's native library folder, never linked. Source: the offer published with formai-binaries, also in the APK's notices |

Not in the Android app: rawpy (LibRaw), OpenEXR, psd-tools, xxhash, libarchive, Send2Trash, keyring, ptyprocess, PyInstaller, Tauri and ExifTool.

## Trademarks

Product names in `docs/encyclopedia/` and `docs/family-formats/` (XnView, XnConvert, PowerToys, Preview, VLC, OpenRaster and others) belong to their owners. They appear only to describe what those products do, as research for an independent implementation. formtools is not affiliated with or endorsed by any of them, and no code, text or artwork from them is copied into this repository.
