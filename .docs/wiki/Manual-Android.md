# FormTools on Android

FormTools runs on Android 14 or later, on 64-bit Arm phones and tablets. It is the same window as on a computer, with the engine running inside the app. Part of the [[User-Manual]].

## Installing

Download formtools-<version>-android-arm64.apk from the FormTools release and open it. Android may ask you to allow installs from your browser or file manager. Each new APK installs over the one before.

## Layouts and touch

| Screen | Layout |
| --- | --- |
| A wide window with a mouse or touchpad | the desktop layout |
| A tablet | the same layout at touch sizes |
| A phone | one column |

Every menu stays in its row and scrolls sideways when the screen is narrow. Tap where you would click; long lists scroll with a finger. Keyboard shortcuts work with a hardware keyboard.

## Opening files

- File, Open... opens Android's own file picker. FormTools copies what you pick into its own storage and opens it.
- Share a file to FormTools from Files, Photos, mail or another app.
- No storage permission is asked for.

## Saving

Every save, export, snapshot, sums file and batch result goes out through Android's save sheet: you choose the place and the name. File, Save a Copy... saves the file shown in the viewer the same way.

## What works

The viewers, batch convert, resize and rename, Find Duplicates, Disk Usage, Checksums (BLAKE3 included), Clean Up, templates, the 3D viewer, archives (zip, tar and single compressed files) and fonts work as on a computer. Video and audio play with FFmpeg built into the app. PSD files show their flattened picture.

## What does not

The app says so where you would use these: terminal tabs and installing agent programs, the desktop utilities (screen tools, Awake, Always on Top, the hosts file and environment variables), Remote Help, Who Has This Open, ExifTool, the system trash, XXH64 checksums, camera RAW and OpenEXR pictures, and 7z, RAR and ISO archives.

## Agents through Termux

1. Install Termux and, inside it, the agent you want (Claude Code, Codex, OpenCode or Grok Build).
2. Give FormTools Termux's "Run commands in Termux" permission in Android's app settings.
3. In Termux, set `allow-external-apps=true` in `~/.termux/termux.properties`.
4. Open the dock's **Termux Agents** tab; FormTools lists the agents Termux has and starts the one you pick.

The Assistant and Ollama (at any address on your network) work in the dock too. See [[Manual-Agents-and-Assistant]].
