# android HASHOUT_LOG

Decisions, reasons and anything left out, newest first. Code carries no comments; the context lives here.

## 0.17.0 (2026-12-15): formtools for Android

- **The shell.** FormPDF's layout by way of FormDepth's copy (contract C5), with formtools' names and three changes for a file utility: VIEW, SEND and SEND_MULTIPLE take images, video, audio, models, fonts, text, PDF, JSON, SQLite and the archive types, plus `application/octet-stream`, since formtools views almost any file; the cap is 1 GiB; and FFmpeg ships in `jniLibs` (`extractNativeLibs`, legacy packaging) because the engine runs it as a separate program.
- **Saves.** The engine writes into the app's own storage. Every save the person sees goes through `ACTION_CREATE_DOCUMENT`: `save(path)` for a file the engine wrote (refused unless it lies inside the app's storage) and `saveData(base64)` for a file the window made (a model snapshot, a sums file), at most 256 MiB of text.
- **Opening.** `pick` opens Android's own picker and copies what the person picked into `formtools/Inbox`; the window opens it. No storage permission is asked for.
- **Key.** `FormSecretKey.load(context, "formtools-secrets")` before Python starts; a `SecretKeyError` stops the start and its message is shown as is.
- **Engine provider.** Published with `/mcp` once the engine serves; `EngineProvider.clear()` on `stop()`, on a failed start and when `formtools_android.wait()` returns.
