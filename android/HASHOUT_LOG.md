# android HASHOUT_LOG

Decisions, reasons and anything left out, newest first. Code carries no comments; the context lives here.

## 0.20.1 (2027-01-02): settings are kept (GitHub issue #37)

- **Cause.** The engine takes a free port at each start and a WebView keeps `localStorage` per address, port included. Every start therefore opened an empty storage: theme, accent, folder layout, dock, panel widths and the tour's flag were all back to defaults. The desktop shell got its answer in 0.18.0 (`src-tauri/src/window_store.rs`); Android had none.
- **Not a fixed port.** Another app could hold that port, and the start would fail. A free port stays.
- **`WindowStore.kt`.** Keeps the window's `localStorage` in `window-store.json` in the app's `noBackupFilesDir`, outside the App files that Browse shows. Written through `AtomicFile`, so a write that is cut short leaves the version before it. A file that cannot be read counts as none, and the window starts with defaults.
- **Put back before the page's first script**, so the boot script in `index.html` paints the kept theme at once. It happens once for each WebView, marked in `sessionStorage`: on a reload the live storage is newer than the copy in the script, and Reset all preferences reloads. The storage is cleared first, because a free port can be one that was used long ago and still hold old values.
- **`keepStore(key, entries)`.** Called 250 ms after a change, and at once when the page is hidden or left. It is synchronous, so the file is written before the page goes away. A bridge object is visible to every frame, so the call carries the window key, which only the app's own address is given. No key or token is in the window's `localStorage`.
- **A failed write** is said in a toast, once until a write works again.
- **Checked.** The module compiles (`:app:compileReleaseKotlin`). `WindowStore.kt` ran on Android 14's framework classes (Robolectric, Linux), and its script ran in Chrome with the real window and engine, each start on a new port.
- **Not run.** No device or emulator: Android's own WebView, the bridge call and the toast are untested.

## 0.20.0 (2026-12-29): shared storage (GitHub issue #34)

- **All files access.** `MANAGE_EXTERNAL_STORAGE`, asked for only when the person chooses to (`filesAllow`). It is the one permission under which the engine's Python can read real paths in shared storage, and the APK is sideloaded, so Google Play's limits on it do not apply. The settings page returns no useful result, so the state is read again on return.
- **Volumes.** An app cannot list `/storage`, so Kotlin reads `StorageManager.storageVolumes` and tells the engine before it starts and on each change; the window hears `form-files` afterwards.
- **Open in place.** With access, a picked or handed-over file is opened at its real path, so next and previous walk its folder. The path is not trusted: the address itself must open, the file must be readable inside a shared volume, and it must be the one the address opened (same inode where both are on one device, else the same known size). A numeric downloads id is a DownloadManager id and may name another MediaStore row, so there the file name must match too. Anything else is copied into the Inbox as before.
- **Saves.** `save(path)` now also takes a file in a shared volume while access is held.
- **Window cookie.** The engine now asks for the window key on every `/api/` read, and pictures and media are fetched by the page without headers, so the shell sets the key as an HttpOnly, SameSite=Strict session cookie before it loads the window.
- **Gallery.** `scan(paths)` passes files formtools wrote in shared storage to `MediaScannerConnection`, at most 500 a call.
- **Not run.** No device or emulator: the permission page, the volume callback, the providers' ids, the cookie and the scan are untested.

## 0.17.0 (2026-12-15): formtools for Android

- **The shell.** FormPDF's layout by way of FormDepth's copy (contract C5), with formtools' names and three changes for a file utility: VIEW, SEND and SEND_MULTIPLE take images, video, audio, models, fonts, text, PDF, JSON, SQLite and the archive types, plus `application/octet-stream`, since formtools views almost any file; the cap is 1 GiB; and FFmpeg ships in `jniLibs` (`extractNativeLibs`, legacy packaging) because the engine runs it as a separate program.
- **Saves.** The engine writes into the app's own storage. Every save the person sees goes through `ACTION_CREATE_DOCUMENT`: `save(path)` for a file the engine wrote (refused unless it lies inside the app's storage) and `saveData(base64)` for a file the window made (a model snapshot, a sums file), at most 256 MiB of text.
- **Opening.** `pick` opens Android's own picker and copies what the person picked into `formtools/Inbox`; the window opens it. No storage permission is asked for.
- **Key.** `FormSecretKey.load(context, "formtools-secrets")` before Python starts; a `SecretKeyError` stops the start and its message is shown as is.
- **Engine provider.** Published with `/mcp` once the engine serves; `EngineProvider.clear()` on `stop()`, on a failed start and when `formtools_android.wait()` returns.
