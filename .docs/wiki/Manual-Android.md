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

## Allowing access to your files

FormTools asks for nothing when it starts. To work with the files in your shared folders:

1. Open **Browse** and tap **Allow Access**.
2. Android opens its own settings page. Turn on All files access for FormTools.
3. Go back to FormTools.

Places and Folders then show Internal storage, Download, DCIM, Pictures, Documents, Movies, Music, SD cards, USB drives and App files. On a phone, tap **Places** to reach them. To go to a folder by its path, type it in the address bar and tap Go.

Some folders, such as `Android/data` and `Android/obb`, stay closed by Android even with access.

To take the access back, open Android's settings, find All files access (under special app access; the exact place differs between devices) and turn it off for FormTools.

## Without access

The app works with **App files**, its own private storage, which includes the Inbox. File, Open... and sharing from another app copy the file into the Inbox, and saves go out through Android's save sheet.

## Opening files

- File, Open... opens Android's own file picker.
- Share a file to FormTools from Files, Photos, mail or another app.
- With access, a file on the device, an SD card or a USB drive is opened where it is, and next and previous walk its folder.
- A file FormTools cannot locate that way, such as one from a cloud service, is copied into the Inbox (at most 1 GiB).

## Saving

With access, files FormTools writes next to an original in shared storage stay there, and show up in the Gallery. Files made in App files go out through Android's save sheet: you choose the place and the name. File, Save a Copy... saves the file shown in the viewer the same way.

## Your settings

The theme, the accent colour, the folder layout and every other preference stay as you set them when you close and open FormTools again (since v0.20.1). They are kept on the device, in the app's own storage. Clearing the app's storage in Android's settings, or uninstalling FormTools, removes them. To go back to how FormTools comes, use Preferences, General, Reset all preferences.

## Removing files

Android has no system trash FormTools can use, so it does not remove files. Find Duplicates and Clean Up say so before you start, and their trash buttons are off.

## What works

The viewers, batch convert, resize and rename, Find Duplicates, Disk Usage, Checksums (BLAKE3 included), Clean Up, templates, the 3D viewer, archives (zip, tar and single compressed files) and fonts work as on a computer. Video and audio play with FFmpeg built into the app. PSD files show their flattened picture.

## What does not

The app says so where you would use these: terminal tabs and installing agent programs, the desktop utilities (screen tools, Awake, Always on Top, the hosts file and environment variables), Remote Help, Who Has This Open, ExifTool, the system trash, XXH64 checksums, camera RAW and OpenEXR pictures, and 7z, RAR and ISO archives.

## Agents through Termux

1. Install Termux and, inside it, the agent you want (Claude Code, Codex, OpenCode or Grok Build).
2. Give FormTools Termux's "Run commands in Termux" permission in Android's app settings.
3. In Termux, set `allow-external-apps=true` in `~/.termux/termux.properties`.
4. Open the dock's **Termux Agents** tab; FormTools lists the agents Termux has and starts the one you pick.

The Assistant and Ollama (at any address on your network) work in the dock too. What the Assistant reads goes to the provider you chose. See [[Manual-Agents-and-Assistant]].

## Outside agents and other apps

An outside agent, FormMCP included, is asked about in the window before it uses any tool that touches files, reading ones included (Settings, Integration, Outside agents: Ask, Allowed or Blocked). Other Form apps signed with the same key can connect to FormTools on the device.
