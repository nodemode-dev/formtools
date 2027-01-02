# Android

FormTools for Android (since v0.17.0) is the same window over the same engine, packaged as one APK for Android 14 or later on 64-bit Arm. Chaquopy runs the engine's Python inside the app on 127.0.0.1, and an Android WebView shows the window. Video and audio use FFmpeg and ffprobe carried inside the APK. formcompiler builds it as an experimental extra, so a failed APK does not fail a desktop release.

## Layout

| Path | What lives there |
| --- | --- |
| `android/README.md` | the shell's summary: application id `ai.nodemode.formtools`, `minSdk` 34, `targetSdk` 35, `arm64-v8a`, AGP, Kotlin, Chaquopy 17.2.0 with Python 3.13, NDK 28.2 |
| `android/app/build.gradle.kts`, `android/build.gradle.kts`, `android/settings.gradle.kts` | the Gradle build |
| `android/app/src/main/java/ai/nodemode/formtools/MainActivity.kt` | the WebView, the window key and `window.__FORM_PLATFORM__` at document start, files shared from other apps, the `FormtoolsAndroid` bridge (`save`, `saveData`, `pick`, Termux calls) |
| `android/app/src/main/java/ai/nodemode/formtools/Engine.kt` | unwraps the data key, starts the engine, publishes it through `EngineProvider` |
| `android/app/src/main/java/ai/nodemode/formtools/WindowStore.kt` | keeps the window's settings between starts |
| `android/app/src/main/java/ai/nodemode/formtools/Files.kt` | the Inbox, the 1 GiB cap, the shared volumes, finding where a picked file really is, and the check that a file to save lies inside the app's storage or, with access, a shared volume |
| `android/app/src/main/java/ai/nodemode/formtools/EngineProvider.kt`, `android/app/src/main/java/ai/nodemode/formtools/Termux.kt`, `android/app/src/main/java/ai/nodemode/formtools/SecretKey.kt` | the family's shared files, unchanged but for the package line |
| `backend/formtools_android.py`, `backend/app/core/android.py` | the engine's Android start, and the one list of what Android leaves out |
| `backend/requirements_android.txt` | the package set the APK carries |
| `setup/build_android`, `setup/android_wheels.py`, `setup/android_binaries.py`, `setup/notices_android.py` | the build, the wheels no index publishes, FFmpeg from formai-binaries, the APK's notices |
| `frontend/src/io/android.ts`, `frontend/src/ui/android-dock.ts`, `frontend/src/styles/android.css` | the save sheet, the Android dock, the Android styles |
| `android/HASHOUT_LOG.md` | the shell's decision log |

## How the APK is built

```sh
setup/build_android 0.17.2
```

The version defaults to the one in `src-tauri/tauri.conf.json`. The script needs Java 17, the Android SDK (`ANDROID_SDK_ROOT` or `ANDROID_HOME`), Node 22 with npm, Python 3.13 as `python3.13`, and Rust with the `aarch64-linux-android` target; it installs NDK 28.2 unless `NDK_HOME` names one. It builds the window, builds pydantic-core and blake3 for Android (`setup/android_wheels.py`, which since v0.17.2 fetches Chaquopy's runtime from Maven Central or Google's mirror and checks its pinned SHA-256), stages the engine for Chaquopy, takes FFmpeg and ffprobe with every FFmpeg library from formai-binaries for `aarch64-linux-android` (`setup/android_binaries.py`, checked against `backend/app/tools/media/record.py`), writes the notices and runs Gradle. The result is formtools-<version>-android-arm64.apk in a release-dist folder at the repository root (build output, not committed).

`FORMAI_ANDROID_ALLOW_MISSING_BINARIES=1` lets the build go on when formai-binaries has no Android FFmpeg; video and audio then say they are not in this build. The APK is signed with the family's release key from `FORMAI_ANDROID_KEYSTORE`, `FORMAI_ANDROID_KEYSTORE_PASSWORD`, `FORMAI_ANDROID_KEY_ALIAS` and `FORMAI_ANDROID_KEY_PASSWORD`, or with Android's debug key otherwise.

In a release, formcompiler runs the same script from the `android` extra of its FormTools registry entry: `ubuntu-24.04`, `experimental` true, Node 22, Python 3.13, Java 17, Rust with `aarch64-linux-android`, and the APK as the artifact. Every Form APK is signed with the same key, so each installs over the one before.

## What works and what does not

| Works on Android | Not available on Android (the app says so where you would use it) |
| --- | --- |
| the viewers, batch convert, resize and rename, Find Duplicates, Disk Usage, Checksums (BLAKE3 included), Clean Up, templates, the 3D viewer, zip and tar archives and single compressed files, fonts, video and audio through the bundled FFmpeg, the Assistant | terminal tabs and installing agent programs, the desktop utilities (screen tools, Awake, always on top, the hosts file, environment variables), Who Has This Open, ExifTool, the system trash, XXH64 checksums, camera RAW and OpenEXR pictures, 7z, RAR and ISO archives |

With no system trash the app can use, Find Duplicates and Clean Up say so before they start and their trash buttons are off. Batch convert and rename treat names that differ only in case as the same file. PSD files show their flattened picture. Find Duplicates hashes with BLAKE2b where xxhash or blake3 is missing. A wide window with a mouse gets the desktop layout, a tablet the same at touch sizes, a phone one column; every menu stays in its row and scrolls sideways when narrow.

## Opening, saving and sharing

The app can hold Android's All files access (`MANAGE_EXTERNAL_STORAGE`; the APK is sideloaded, not on Google Play). Nothing is asked at start: Browse has an Allow Access button (`filesAllow`) that opens Android's settings page, and the person can take the access back there. The shell tells the engine whether access is held and which volumes are mounted (`Files.storage`, `formtools_android.storage`), because Python cannot list them.

Files come in through Android's own picker (File, Open..., which uses `ACTION_OPEN_DOCUMENT`) or when another app shares them. With access, a file that can be located in a shared volume is opened where it is, so next and previous walk its folder. Otherwise it is copied into the app's Inbox (at most 1 GiB each).

Files written next to an original in shared storage stay there. Files made in the app's private storage go out through `ACTION_CREATE_DOCUMENT`, Android's save sheet, where the person picks the place and the name: `save` for a file the engine wrote (refused unless it lies inside the app's storage or, with access, a shared volume) and `saveData` for a file the window made. File, Save a Copy... saves the file in the viewer. Nothing is saved as a browser download.

## How settings are kept

The engine takes a free port at each start, and a WebView keeps `localStorage` per address, so the page's own storage is empty at every start. Since v0.20.1 `WindowStore.kt` keeps a copy in the app's private storage (`window-store.json`, outside App files) and puts it back before the page's first script, so the first paint already has the chosen theme. The page sends its storage through the bridge (`keepStore`) shortly after each change and when it is hidden. The desktop shell does the same in `src-tauri/src/window_store.rs`.

## Who the engine answers

On Android the engine answers only the app's own window: every request needs the window's key, reading included. Other Form apps signed with the same key can get it through `EngineProvider`. Outside agents, FormMCP included, reach `/mcp`, and the person is asked in the window before such a caller uses any tool that touches files (Settings, Integration, Outside agents: Ask, Allowed, Blocked).

## Agents through Termux

The Android dock has the Assistant, Ollama at any address on the network, and a Termux Agents tab: with Termux installed and allowed, it starts Claude Code, Codex, OpenCode or Grok Build in Termux when Termux has them, or shows the two setup steps (grant FormTools the Run commands in Termux permission, and set `allow-external-apps=true` in Termux's properties file).

## Gotchas

- v0.17.0 and v0.17.1 APK builds could fail when Maven Central answered 429 to many builds at once; v0.17.2 added the second source.
- There is no Android test layer and CI does not build the APK; only formcompiler's experimental extra does.
- Python on the build machine must be exactly 3.13.

## Related

[[Architecture]] · [[Engine-and-Tools]] · [[Getting-Started]] · [[Releasing]]
