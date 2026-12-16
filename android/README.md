# formtools for Android

FormPDF's Android shell with formtools' names (contract C5): a Kotlin app whose WebView shows the same window as the desktop app, over the same engine, which Chaquopy runs inside the app on `127.0.0.1`.

- `applicationId` `ai.nodemode.formtools`, `minSdk 34`, `targetSdk 35`, `compileSdk 35`, ABI `arm64-v8a`.
- AGP 8.13.2, Kotlin 2.2.21, Chaquopy 17.2.0 (Python 3.13), Gradle 8.14.3, NDK 28.2.13676358, Java 17.
- Build from the repository root: `setup/build_android [VERSION]` writes `release-dist/formtools-VERSION-android-arm64.apk`. It builds the window, the Android wheels no index publishes (pydantic-core and blake3, `setup/android_wheels.py`), takes FFmpeg and ffprobe from formai-binaries (`setup/android_binaries.py`, triple `aarch64-linux-android`, checked against `backend/app/tools/media/record.py`) into `jniLibs/arm64-v8a` with every FFmpeg library, writes the notices (`setup/notices_android.py`) and runs Gradle.
- `FORMAI_ANDROID_ALLOW_MISSING_BINARIES=1` lets the build go on while formai-binaries has no Android FFmpeg; video and audio then say they are not in this build.
- Signing: the release key from `FORMAI_ANDROID_KEYSTORE`, `FORMAI_ANDROID_KEYSTORE_PASSWORD`, `FORMAI_ANDROID_KEY_ALIAS`, `FORMAI_ANDROID_KEY_PASSWORD` (the `FORMPDF_ANDROID_*` names still work); Android's debug key otherwise.

## Files

| File | What it does |
| --- | --- |
| `MainActivity.kt` | The WebView, the window key and `window.__FORM_PLATFORM__` (desktop, tablet or phone) at document start, files shared from other apps (`content:` only, 1 GiB cap, copied into the Inbox), the `FormtoolsAndroid` bridge: `save` and `saveData` through Android's save sheet (`ACTION_CREATE_DOCUMENT`), `pick` through `ACTION_OPEN_DOCUMENT`, and the Termux calls |
| `Engine.kt` | Unwraps the data key (`SecretKey.kt`), starts `formtools_android.start` with the native library folder, publishes the engine through `EngineProvider`, clears it on stop, a failed start and an unexpected exit |
| `Files.kt` | The Inbox, the size cap, and the check that a file to save lies inside the app's own storage |
| `EngineProvider.kt`, `Termux.kt`, `SecretKey.kt` | The family's shared files, unchanged but for the package line |

Every save and export goes through Android's save sheet, never a browser download. Nothing here downloads or runs a program at run time.
