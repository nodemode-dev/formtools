# FormTools user manual

This manual is for the person using FormTools. It explains every screen, menu, tool and setting in plain words, with the labels exactly as the app shows them. It describes v0.17.2. For installing from source or changing the code, see [[Getting-Started]] and the developer pages instead.

## What FormTools is

FormTools opens almost any file and does the small jobs around files: view pictures, video, audio, 3D models, fonts, text, data and archives; convert, resize and rename many pictures at once; check sums, find duplicates, see what fills a disk, tidy folders; and a set of desktop utilities such as a colour picker and a screen ruler. Everything happens on your own computer. Nothing is uploaded and there is no account. The one thing that shows this computer to another is [[Manual-Remote-Help]], a separate program that runs only when you start it.

## The window at a glance

| Part | What it does |
| --- | --- |
| Title bar | the FormTools mark, the menus, the title and the window buttons (on macOS the menus are in the system menu bar) |
| Home | every tool in groups: View, Form family, Batch images, Media, 3D, Files, Desktop. Drop files here to start |
| Browser | a folder of thumbnails or a list, with ratings, colour labels and multi-select |
| Viewer | the open file, with a toolbar and the information panel |
| Tool pages | Batch Convert, Resize Pictures, Rename, and the file utilities |
| Dock | terminals, agent tabs, Chat and the Assistant, at the bottom or the right |
| Status bar | the engine's state and version ("Engine not answering" when it is down) |

## The menus

| Menu | Items |
| --- | --- |
| File | Open... (Mod+O), Open Folder... (Mod+Shift+O), New from Template..., Open in Its App (Mod+E), Show in Folder (Mod+Shift+R). On Android: Save a Copy... instead of the last two |
| Edit | Undo, Redo, Cut, Copy, Paste, Select All, Preferences... (Mod+,), Providers... |
| View | Home (Mod+Shift+H), Browser (Mod+B), Viewer, Previous Item, Next Item, Commands... (Mod+K), Light or Dark (Mod+Shift+L), Zoom In (Mod+=), Zoom Out (Mod+-), Actual Size (Mod+0) |
| Tools | Batch Convert... (Mod+Shift+C), Resize Pictures... (Mod+Shift+E), Rename... (Mod+Shift+N), Find Duplicates..., Disk Usage..., Checksums..., Clean Up..., Who Has This Open..., Select All Files |
| Desktop | Pick a Colour, Measure the Screen, Extract Text from the Screen, Zoom and Draw, Draw on the Screen, Break Timer, Always on Top, Awake..., Hosts File..., Environment Variables..., Share This Screen..., Help Someone..., Stop Remote Help, Desktop Utilities |
| Window | Minimize and Maximize or Restore (Windows and Linux), Terminal (Mod+J), New Terminal, Claude Code (Mod+Shift+J), Chat with Claude (Mod+Alt+J), Assistant, and on Linux Use the Desktop's Titlebar |
| Help | Demos (Photo Shoot Demo, Form Files Demo, 3D and Media Demo), Commands... |

Mod is Cmd on a Mac and Ctrl on Windows and Linux. Commands... (Mod+K) searches every command by name, so you never need to know which menu holds it. Preferences, Keyboard shortcuts lists every shortcut.

## The manual's pages

- [[Manual-Browsing-and-Viewing]] · Home, the browser, the viewer for every kind of file, ratings and labels, the 3D viewer
- [[Manual-Batch-Tools]] · Batch Convert, Resize Pictures and Rename
- [[Manual-File-Utilities]] · Checksums, Find Duplicates, Disk Usage, Clean Up, New from Template, Who Has This Open
- [[Manual-Desktop-Utilities]] · the colour picker, ruler, text extractor, zoom and draw, timer, Awake, Always on Top, hosts file and environment variables
- [[Manual-Remote-Help]] · share this screen with someone you know, or help them with theirs
- [[Manual-Settings]] · every section of Preferences
- [[Manual-Agents-and-Assistant]] · the dock, Claude Code and other agents, the Assistant, outside agents
- [[Manual-Android]] · FormTools on Android tablets and phones, with touch

## Desktop differences

| | macOS | Windows | Linux |
| --- | --- | --- | --- |
| Menus | in the system menu bar | in FormTools' own title bar | in FormTools' own title bar, or under the desktop's title bar if you turn on Use the Desktop's Titlebar |
| Text extractor | macOS text recognition | Windows text recognition | needs `tesseract` installed |
| Screen tools | work | work | work on X11; not on Wayland sessions |
| Applications menu | not needed | the installer adds it | the AppImage adds itself the first time (Preferences, Integration can remove it) |

In a browser tab (when FormTools runs from source) dropping files does not work; type a folder path instead.

## Common tasks

1. **Look through photos.** File, Open Folder..., pick the folder, double-click a picture, use the arrow keys.
2. **Make web copies of many photos.** Select them in the browser, Tools, Batch Convert..., add Resize, choose WebP, check the names, Convert.
3. **Check a download.** Tools, Checksums..., add the file, Compute, paste the published value to compare.
4. **Free disk space.** Tools, Disk Usage..., pick a folder, read the treemap; then Find Duplicates... to move extra copies to the trash.
5. **Grab a colour from anywhere.** Desktop, Pick a Colour (or Cmd or Ctrl+Shift+Alt+C), click the pixel; the value is copied.
