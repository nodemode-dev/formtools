# Changelog

## 0.20.1 · 2027-01-02

A fix release: your settings stay as you set them.

### Added

- Android: when the device has no room left to keep your settings, formtools says so.

### Fixed

- Android: the theme, accent colour, folder layout and every other preference are kept when you close and open the app. Before, each start went back to the defaults (#37). Settings lost that way cannot be brought back, so choose them once more after the update.
- Android: the app opens in your theme from the first moment.
- macOS, Windows and Linux: Reset all preferences works. Before, the window reloaded and the old settings came back.

## 0.20.0 · 2026-12-29

formtools for Android can now work with the files in the phone's or tablet's shared folders, once you allow it.

### Added

- Android, Browse has an Allow Access button. It opens Android's own settings page for All files access, where you decide. Nothing is asked when the app starts, and you can take the access back there at any time.
- With access, Places and Folders show Internal storage, Download, DCIM, Pictures, Documents, Movies, Music, SD cards, USB drives and App files.
- With access, files formtools writes next to an original in shared storage stay there, without the save sheet, and show up in the Gallery.
- Phones have a Places button, because the side panel is hidden there.

### Changed

- The engine inside the Android app now answers only the app's own window.
- On Android, formtools asks you before an outside agent uses any tool that touches files, reading ones included.

### Fixed

- Android: Browse showed only the app's private Home and the content of `/mnt`, not the shared folders. `/mnt` is no longer listed (#34).
- Android: the address bar's Enter key had become a Next key that jumped to the filter field. It is now Go, and opens the path (#34).
- Android: a file picked with Open was copied into the Inbox, so next and previous did not walk its folder. With access, it is opened where it is (#34).
- Android: batch convert and rename treat names that differ only in case as the same file, so one does not replace the other.
- Android: Find Duplicates and Clean Up say before you start that Android has no system trash formtools can use, so files cannot be removed there, and the trash buttons are off.

## 0.19.0 · 2026-12-26

Remote Help is here: let someone you know see your screen, or help them with theirs. In this version a screen can be shared only from Linux with X11.

### Added

- Desktop, Share This Screen... and Help Someone..., for two people who know each other, on computers in the same private network. The person sharing reads out an address and a code that works once, after a plain warning about scams and a box to tick.
- Seeing the screen, using the mouse and keyboard, and receiving a file are asked for one by one, with Allow Once and Deny. A question nobody answers counts as Deny, and the dialog counts the seconds. Each permission can be taken back by itself.
- Stop is on every page while a session runs, and closing formtools ends the session too.
- The person helping sees the other screen fitted or at full size, and sends keyboard and pointer only when that is allowed and the picture has the focus. Shift+Esc gives the keyboard back.
- Remote Help is done by `formremote`, a program of its own that is installed only when you press Install and only when it matches the hashes recorded in formtools. The page says what it does on the network. Agents, the Assistant and the command line cannot start it or answer its questions.

### Not there yet

- A screen can be shared only from Linux with X11. On Wayland, macOS and Windows the program says that it cannot share; helping someone works there.
- There is no `formremote` for Linux on ARM, and the page says so.
- Remote Help is not available on Android.

## 0.18.2 · 2026-12-25

A fix release: pictures, their camera data and their ratings come through saving, turning, converting and renaming whole.

### Changed

- Crop, Resize and batch runs no longer write over an original that holds an animation, several pages, Photoshop layers or more than 8 bits for each colour, because they write one flat 8-bit picture. The save is refused with the reason; a batch leaves the file alone and lists it. Saving to a new file works as before.
- After a Similar pictures scan you tick the files to remove yourself. Pictures that look alike can still be different photos, so the three Keep choices are for identical content only.

### Fixed

- Saving, cropping or resizing a TIFF gives a file that opens in other programs. Before, the saved file could not be read, also when it replaced the original. TIFF files saved that way by an earlier version cannot be repaired.
- TIFF files with camera data can be cropped, resized and converted, and photos with a date can be saved as TIFF. The camera, date, exposure and place stay in the file, also when a batch writes TIFF.
- Quick clicks on Rotate and Flip all count, one after the other. Before, a turn could be lost or the picture damaged.
- Rename takes the rating and the colour label along, and undo brings them back. Before, they stayed under the old name and could end up on another picture.
- Turning a WebP or a GIF keeps its rating, label, description and copyright, and turning a TIFF keeps its date, exposure and place.
- Accents and the copyright sign in a picture's camera data stay as they are when it is turned, saved or converted. Before, they became question marks.
- TIFF files with an orientation tag are shown and saved the right way up. Before, they were turned twice.
- Batch results get the names that Check names showed. Before, two pictures with the same name could be given each other's.
- Converting a folder with its sub-folders again no longer converts the earlier results, which doubled the files on every run. An output folder that is the source folder, or one above it, no longer makes the sub-folders be left out.
- Similar pictures no longer puts blank pages, single colours and simple icons in one group.
- Checksums verifies BLAKE2 files (B2SUMS) and files written by OpenSSL 3, and says which algorithm it used. Before, a sound file could be called changed.
- The Hosts File utility saves large blocking lists. Before, a file with more than 20000 entries opened but could not be saved.
- A 3D model whose parts contain themselves is refused with a plain message.
- Cursor files (`.cur`) open in the viewer, and Find broken files no longer lists sound ones.
- The README no longer promises an undo for batch conversion; renaming has one.

## 0.18.1 · 2026-12-23

A small fix release.

### Fixed

- Right-clicking the window no longer opens the browser's menu (Back, Refresh, Save as, Print), in the main window, the screen tools' overlays and the splash. Text fields and the terminal keep Cut, Copy and Paste, and a right-click on a theme in Preferences still makes it a favourite.

## 0.18.0 · 2026-12-21

### Added

- All 26 themes of the Form family: Paper, Mist, Sage, Blossom, Graphite, Dusk, Fjord, Aurora and Cocoa are new, and Deep Ocean, Rose Noir, Terminal Green and High Contrast are back. formtools' other looks follow under More looks.
- The menus work from the keyboard on Windows and Linux: Alt goes to the menu bar, Alt with a menu's first letter or F10 opens a menu, the arrows, Home and End move, and typing a name jumps to it.
- Lists such as Sort by and Format look like formtools' menus, and long ones have a search field.
- Home has Back to files at the top, and Recent comes before Demos. The side panel is 232 pixels wide unless you chose another width, and it lists Local only beside Preferences.
- Preferences > Integration has Show agent dock tour again.
- `formtools-engine run mcp` in the installed app, and `./formtools run mcp`, start formtools for outside agents, the same words in every Form app; `mcp` alone still works. The tools are listed with formtools closed, and it opens when a tool needs it. `run mcp --check` prints the version and the number of tools.

### Changed

- AMOLED Black has the same colours as in the other Form apps: a little more contrast between fields and the background.

### Fixed

- Your theme, panel widths and other window choices come back at every start. formtools used a new address each time, so the window could forget them.
- The agent dock's tour shows on the first opening only, also after closing the dock halfway, restarting or updating.
- Opening Preferences no longer reads your saved keys from the system keychain, which could bring up a password question on a Mac. A key saved before this version shows without its last four characters until you save it again.
- Windows: two ways a start could hang are closed. The engine no longer asks a part of Windows (WMI) that may never answer, and nothing it loads or starts can wait on the pipe to its window, which stopped FormWav on one PC. Neither was reported for formtools.

## 0.17.2 · 2026-12-16

A small fix release.

### Fixed

- The Android app builds again: the build fetches Android's Python runtime from a second source when the first is busy, and checks that both serve the same file.

## 0.17.1 · 2026-12-16

A small fix release.

### Fixed

- Android: video and audio work in the Android app, which now carries FFmpeg and ffprobe from the published FFmpeg 7.1.5 release. Before, that release had no Android build, so the app could be built only without them.
- The FFmpeg that formtools downloads on macOS, Windows and Linux comes from the same new release. The programs are the same as before; it is placed in a new folder beside the old one.

## 0.17.0 · 2026-12-15

formtools for Android, language model providers with an Assistant, OpenCode and Ollama in the dock, and formtools' own title bar on Windows and Linux.

### Added

- formtools for Android (Android 14 and later, arm64): the same window over the same engine, which runs inside the app. A wide window with a mouse gets the desktop layout, a tablet the same at touch sizes, a phone one column, and every menu stays in its row, scrolling sideways when the screen is narrow. Files come in from Android's file picker or from other apps that share them; every save, export, snapshot, sums file and batch result goes out through Android's save sheet, and File, Save a Copy... saves the file in the viewer. Video and audio use FFmpeg shipped inside the app.
- On Android, what cannot run there says so plainly where you would use it: terminal tabs and installing agent programs, the desktop utilities, Who Has This Open, ExifTool, the system trash, XXH64 checksums, camera RAW and OpenEXR pictures, and 7z, RAR and ISO archives. PSD files show their flattened picture.
- Language model providers: Preferences, Providers (also Edit, Providers...) sets the model you use, from OpenCode, OpenCode Go, Anthropic, OpenAI, xAI, Google, OpenRouter, Ollama, LM Studio or an OpenAI-compatible service of your own, with its address, model and key. The model list can be read from the provider. OpenCode uses its current address; a setting saved with the older one keeps working.
- The Assistant: once you turn it on in Preferences, Providers, the Assistant tab in the dock (Window, Assistant) asks your model, which works only through formtools' own commands. It is off until you turn it on.
- OpenCode and Ollama in the dock: tabs of their own when they are on this computer, OpenCode with formtools' tools attached and Ollama running the model you chose for it, and Install commands for both. `./formtools agents install opencode` connects OpenCode for your user account.
- On Android the dock has the Assistant, Ollama at any address on your network, and a Termux Agents tab that starts Claude Code, Codex, OpenCode or Grok Build in Termux when Termux has them, or shows the two steps that let it.
- A Window menu with the dock, the Assistant and, on Windows and Linux, Minimize and Maximize.

### Changed

- Windows and Linux: the window opens without the system frame and formtools' title bar holds its icon, the menus, the title and the window buttons, with resize edges on every side. On Linux, Preferences, Integration has Use the desktop's titlebar, which keeps the desktop's own title bar with the menus in a row under it; formtools remembers it for every start.
- macOS: every menu is in the system menu bar and none is drawn in the window. The Menus in Window setting is gone.
- Grok is shown as Grok Build everywhere formtools names it.
- Provider keys are kept in the system keychain, or, where none answers, in an encrypted file only you can read whose key is kept in your user config folder.

## 0.16.1 · 2026-12-10

### Changed

- FormTools has ports of its own: the window is on 5360 (5361 for the built preview) and the engine on 8360, which were 5240, 5241 and 8240, the same as FormWeb's. FormTools and FormWeb can now run at the same time. `FORMTOOLS_PORT` still moves the engine. The MCP entries `./formtools agents install` writes start `./formtools mcp` over stdio and hold no port, so existing agent setups keep working.

## 0.16.0 · 2026-12-10

Grok as a fifth agent, one-click installs, sturdier starts on Windows, an interface size, new themes and a Linux menu entry.

### Added

- Grok (xAI's `grok` program, Grok Build) is the fifth agent beside Claude Code, Codex, Cursor and Antigravity: the dock finds it, reports its version and opens it in a tab of its own with formtools' tools attached.
- Install buttons: a program that is not on this computer gets an Install button in the dock (More agents, and Claude Code's not-installed note) and an "Install <Program>" command in the palette. One click runs the maker's own install command in a new terminal tab that shows the command; when it ends, the dock looks again and opens the program.
- The dock opens on Claude Code when it is installed and no tab was open.
- Interface size: Settings, Appearance has presets of 75, 90, 100, 110, 125 and 150% and a custom size from 50 to 200%. The View menu has Zoom In, Zoom Out and Actual Size, on Ctrl or Cmd with +, - and 0. The desktop app uses the window's own page zoom, so text stays sharp, and the size is applied before the window shows.
- Themes: formtools offers 26 themes, FORM-DARK among them, with nine light ones. For someone starting formtools for the first time the theme is FORM-DARK and the accent is FormTools' own pink (#de6c94). Everyone who already chose a theme or an accent keeps it exactly, Deep Ocean, Rose Noir, Terminal Green and High Contrast included, which leave the picker; anyone can switch to the new ones in Settings.
- Text on the accent colour (primary buttons, the selected choice, the open Settings tab) turns black or white by contrast, so it stays readable with any accent.
- Linux AppImage: formtools adds itself to the applications menu, with its icons, the first time it starts, says so once with a Remove button, and Settings, Integration has "Add to the applications menu (AppImage)" to turn it off or on at any time.
- The Home side panel header has the family's layout: the FormTools mark, its name and "by nodemode.ai". About shows the version.

### Fixed

- Linux AppImage no longer crashes at start on Wayland desktops; it uses the system's Wayland libraries when present; FORMTOOLS_BUNDLED_WAYLAND=1 keeps the AppImage's own copies; deb, rpm and Flatpak are not affected.
- Windows: Claude Code starts in Chat and in its tab when it is installed as a batch file. Its instructions now go in a private file, paths with spaces are given by their short names, and a first prompt the command interpreter would refuse is typed into the tab once it is ready.
- Windows: the terminal tab starts PowerShell when the system's command interpreter setting points nowhere.
- Windows: the installer stops a running formtools engine before it replaces or removes files.
- AMOLED Black is true black on every surface, panels included.
- Restart works in an Antigravity tab.
- The shared agent finder is version 1.2.0 and the shared dock is module 2.3.0.

## 0.15.1 · 2026-11-30

A small fix release for Windows. 0.15.0 was never published, so this release also carries everything listed under 0.15.0.

- Windows: the app builds again. The step that packs the engine stopped with "unrecognized arguments", because the licence notices file and the option after it ran together into one argument.

## 0.15.0 · 2026-11-30

Menus that fit the window.

- A menu from the menu bar (File, View, Tools and the rest) opens just under its name and is at most three quarters of the window tall; the rest of its rows scroll. Before, a long menu in a short window ran off the bottom of the window and its last rows could not be reached.
- Submenus keep under the menu bar and take the same limit, and still open beside their row. Before, a long submenu could be moved up over the menu bar.
- A menu that is cut off fades out at its bottom and shows a small pill with a down arrow while rows remain below. Both go away at the last row and come back when you scroll up. A menu that fits shows neither, and with reduced motion asked for they show and hide without fading.
- Resizing the window closes an open menu.
- Settings, About has Third-party notices: the full licence text of every component formtools ships. The same text is in `THIRD-PARTY-NOTICES.txt` beside the app.
- Windows: agent programs start the same way as in the other Form apps. Program names in any letter case or with trailing dots, and pnpm and bun launchers, are read the way Windows opens them.
- The three browser demos are rebuilt from this version.

## 0.14.1 · 2026-11-29

Hardening fixes for outside agents, the environment tool and served files; nothing new.

- Asking before an agent acts: the request in the formtools window now shows the files, folders and options the call names, with the tool's own path and target arguments first. Long paths show their end, every shortened value says its full length, the request says how many arguments were left out, and it names the agent that sent the call. A call that names an argument its tool does not declare is refused before you are asked.
- Commands on Windows: an npm `.cmd` shim starts its own program directly with Node.js, with the words unchanged, but never through a `node` that is itself a batch file. When a command has to go through the command interpreter, words that hold characters it would read again (`& | < > ^ ( ) ! %`, the double quote or a control character) are refused, as are operators and extra quoted words after a quoted batch file path. The message says to pass long text through standard input or a file.
- Environment variables: when an agent reads the environment, values that look like keys, tokens or passwords, and variables with password-style names, are hidden.
- Files: raw files and 3D model assets are served as plain documents that cannot run script in the window.

## 0.14.0 · 2026-11-23

formtools has a full test suite.

- `./formtools test` runs two layers: interface logic (vitest with happy-dom, `frontend/tests/unit`) and the engine (pytest against the real FastAPI app, `backend/tests`). `./formtools test unit` or `./formtools test engine` runs one. `docs/TESTING.md` says how to run them and what a test must do to be accepted.
- 1,244 new cases run the app and check what a user or a calling program would notice: archives read back by independent readers and equal to their source byte for byte, hashes against published vectors, picture edits against geometry, renames with nothing lost, duplicates, disk usage, hosts files, glTF read by the format's rules, the MCP surface against JSON-RPC 2.0 and agreeing with the HTTP routes, the command-line tools, and viewers, tool forms and dialogs mounted in a document. With the 90 cases that were already here, 1,334 pass.
- No app code changed. Where a test showed the app to be wrong, the test stays as a strict expected failure whose reason starts with `DEFECT:`. There are 2 such cases: the environment.d writer leaves `$` unescaped, so systemd expands it at login, where environment.d(5) says to write `$$`; and a copy job that fails because ffmpeg is missing leaves an empty reserved output file beside the source, where every other failed copy removes its output. `git grep -n "DEFECT:" backend/tests frontend/tests` lists them.
- CI runs the tests on every pull request in one job, `test`, on Linux.
- Not run for this version: the browser demo in `demo/` was not rebuilt, so its built script still says 0.13.0. Real ffmpeg, ffprobe and exiftool output was not run, only stand-in programs. The desktop shell has no tests. The tests did not run on macOS or Windows.

## 0.13.0 · 2026-11-20

The family's colour and layer names, all of them.

- Every colour, size and layer name the other Form apps use now also means the same thing in FormTools, so the shared terminal panel and anything else the family shares draws the same here as in FormVis. Nothing on screen changes: FormTools already used the same values.
- The README says that FormTools is released, built for macOS, Windows and Linux and tested on all three.
- The three browser demos are rebuilt from this version.

## 0.12.0 · 2026-11-20

Loose ends of the four agent programs, and a calmer start.

- Two Antigravity tabs open at the same time each keep their own connection to formtools. Before, the second took over the first one's, and closing either tab cut the other off. Settings you add to a tab's own file are kept when it closes.
- The terminal panel's first-run guide says that Codex, Cursor and Antigravity each get a button of their own when they are on this computer.
- Under Outside agents, the note on Blocked names the Antigravity tab with the Chat, Claude Code, Codex and Cursor tabs.
- macOS: an engine left behind that has already ended no longer keeps FormTools from opening. Before, the start could wait ten seconds and then say it could not stop an engine that was left running.
- FormTools now waits up to 90 seconds for its engine's address (it was 60), the same in every app of the family, so a slow first start on a busy computer is not given up on too early.
- Windows: the engine runs with no console window. For the people who build it: `FORMTOOLS_ENGINE_WINDOWED=0` gives the old console build.
- The three browser demos are rebuilt from this version.

Not yet tried on Windows or macOS, and not yet tried with the real Antigravity program.

## 0.11.0 · 2026-11-19

Four agent programs, found however FormTools was started.

- Antigravity (Google's `agy` program) is offered beside Claude Code, Codex and Cursor: a fourth agent tab in the terminal panel, a fourth line in the panel's list of programs, and `./formtools agents install antigravity` to connect it for your user account.
- FormTools finds these programs however it was started. Opened from the Dock, the Start menu or a desktop launcher, an app gets a shorter list of folders than a terminal has, and programs installed by Homebrew, npm, a version manager or into your home folder could be reported as missing. FormTools now also looks in the usual install folders and asks your own shell where its programs are.
- A program that is found but does not start is said to be so, with the system's own error line. Before, it was shown as installed and the tab failed.
- When a program is not found, the message says where FormTools looked and how to install it.
- An Antigravity tab reaches formtools's tools through a settings file in a folder of formtools's own, never in a folder of your files. The entry is removed when the tab closes.
- Connecting Antigravity keeps everything else in its settings file, makes a dated backup first, and changes nothing when formtools is already there.
- For the people who build it: the test suite can no longer start a real agent program; it runs only stand-ins and says how many it started.

Not yet tried with the real Antigravity program, and not yet tried on Windows or macOS.

## 0.10.0 · 2026-11-19

Starting and stopping, mostly for Windows. This is the first app in the family to carry these changes; the others follow once this build has been tried on Windows.

- Windows: when FormTools closes, its engine closes with it, and anything the engine started closes too. Before, an engine could stay behind after the app was gone.
- An engine left behind by a crash no longer keeps FormTools from opening. The new start ends it and takes over. A second FormTools that is really open is still refused, with the same sentence as before.
- A start that fails says why before the window closes: the sentence, the engine's last lines, and where the log is. Before, the loading window could close first and nothing was shown.
- Every wait at start has a limit and names what it was waiting for: 60 seconds for the engine's address, 10 for its key.
- Starting FormTools a second time while it is still loading brings the loading window forward.
- Started by itself, the engine opens FormTools and steps aside. Before, it served the page with no window (Windows showed a console).
- The engine no longer needs a console: it runs when it has nowhere to write messages, and its errors then go to a file in the Logs folder.
- For the people who build it: the Windows engine can be built as a window program with `FORMTOOLS_ENGINE_WINDOWED=1`. It is off, and goes on only after a Windows build has shown the app starts that way.

## 0.9.1 · 2026-11-19

The Mac build of 0.9.0 was never released: Apple's notary refused it. This release is 0.9.0 with that fixed.

- macOS: the app is built so that Apple's notary accepts it. The engine now carries its Python library once, as a plain file, signed for that place; before, a second copy inside a framework folder carried a signature that was wrong where it sat.
- The build stops early, with the reason, if a library in the engine would not pass the notary where it sits.

## 0.9.0 · 2026-11-19

FormTools takes the Form family's shared terminal panel and its rules for agents: only the app's own window changes things, and a program outside it asks first.

- Only the formtools window can change things. Changes that come from outside the app's window are refused; agents keep working through the MCP tools, and the command line goes through the MCP tools too. Ctrl+C while the command line waits for a job now stops the waiting instead of cancelling the job.
- Agents: a program outside formtools (an AI agent, the command line, a stdio bridge) asks in the formtools window before it runs any tool that is not read-only. Settings, Integration, Outside agents is Ask each time (the default), Allowed or Blocked. Under Ask the window shows Deny, Allow once and Always allow all outside agents; a request nobody answers within two minutes is refused, and with no window open it is refused at once. Only the window can change the choice, the saved choice is sealed with a key in the system keychain, a choice changed outside the app turns back into Ask (the app says so once), and with no keychain Allowed is not kept.
- Agents: the question names the program that asks and what it asked for, it stays in front of Preferences, and a second formtools window closes its question when the first one answers. The command line names itself.
- Agents: Blocked stops every agent from changing anything, the Chat, Claude Code, Codex and Cursor tabs inside formtools included, and they say where to change the choice.
- The Claude Code tab runs the tools that only look at files or add new ones on its own and asks before the ones that can delete, move or overwrite files. The MCP server marks each tool as read-only or destructive. Each Claude Code tab and each Chat run gets its own access, removed when the tab closes.
- Terminal panel: it is now the panel the Form family shares. It can sit at the bottom or in a column on the right, the button in its top bar moves it, and a running program keeps running through the move. It shows a Codex tab and a Cursor tab when those programs are found, and More agents gives the install line for a missing one. Keys typed in the panel stay in the panel.
- Terminal panel: the first time you open it, a short guide shows what it is. If you already used the panel in an earlier version, its height is kept and the guide stays away.
- New theme, AMOLED Black: a true-black window for OLED screens, with panels told apart by their borders.
- The desktop app does not open a window when the engine does not finish starting.
- The ffmpeg download tries the formai-binaries address first and falls back to formcut-binaries; every file is still checked against its recorded SHA-256.
- Agents: `agents/manifest.json` lists what formtools offers agents (35 tools, 22 read-only, 13 that ask, 2 skills, the terminal panel), and `./formtools agents check` keeps it true and fails when the shared panel's files differ from their record.
- The README, SECURITY.md, CLAUDE.md, AGENTS.md and the skills describe all of this, including what the command line and an outside agent meet when no window is open.

## 0.8.1 · 2026-11-14

- macOS: the app starts again. In 0.8.0 the desktop app stopped at "The formtools engine failed to start" because macOS refused the code signature of the engine's Python library; the build now signs that library so the signature stays valid inside the app, and stops if it would not. If you have 0.8.0, update to this version.
- macOS: opening a demo, or any folder under Home, no longer asks for access to Desktop, Documents, Downloads and other folders you did not open. The folder tree used to look inside every folder it listed to decide whether to draw an arrow beside it.

## 0.8.0 · 2026-11-13

- The three demos (A photo shoot, A shelf of Form files, 3D and media bench) also open as offline browser pages, `demo/index.html`, `demos/family` and `demos/bench`, that replay recorded engine answers in the real window.
- The formtools mark leads the title bar, as in formlit, and clicking it opens Home.
- A long folder path in the title bar trims with an ellipsis before the centred app name instead of running underneath it.
- `./formtools sparkle` also checks the browser demo pages.

## 0.7.0 · 2026-11-13

FormTools joins the Form family standard for Home, agents and demos, in formlit's look.

- Home: the side panel looks and behaves like formlit's: the formtools mark with "by nodemode.ai", then Agents, Recent, Demos and the tool groups as sections. It resizes, and a drag or the edge tab hides it. The icon rail is gone.
- Terminal dock: Ctrl or Cmd+J opens a dock with shell tabs, Claude Code tabs that have formtools' tools attached, and a Chat with Claude tab; tabs survive a reload, and two title bar buttons light with it. Claude Code is your own install; formtools does not bundle it.
- Agents: `run_command` now runs commands in the open window, agents see the window's command list, and `./formtools agents install` connects Claude Code, Codex and Cursor in one step. The MCP server has 35 tools.
- Demos: three demo folders (a photo shoot, a shelf of Form files, a 3D and media bench) are generated on this computer the first time you open them, from Home, the side panel, Help > Demos or a command each.
- Icons: `./formtools sparkle` fails if a sparkle icon is ever added; the app has none.

## 0.6.4 · 2026-11-13

The second pass of fixes from the full review; nothing new.

- Pictures and video: JPEGs saved as MPO by phones and cameras can be turned; remuxing an MP4 with mov_text subtitles to MKV works; a snapshot of a video named with `%d` no longer overwrites another file; batch names and previews use a RAW picture's real size.
- Rename and checksums: renaming a folder together with items inside it is refused with a clear message; Verify reads the B3SUMS, SHA3-256SUMS and XXH64SUMS files formtools saves, and saved sums files list files by their path from the shared folder.
- 3D: OBJ models with relative face indices show and convert with all their geometry; hidden groups drop out of the counts and measuring.
- Hosts: saving after another program changed the file is refused and the table reloads; scoped IPv6 entries no longer block Save.
- Duplicates and Clean up: Duplicates opened from dropped files scans their folders; a folder chosen with a folder inside it is scanned once; bulk selection picks only what is shown; more than 5000 files can go to the trash at once.
- Viewer: a file that fails to open no longer shows the previous file's content; the slideshow and busy spinner carry on past videos and documents; old Mac line endings show one line per row; Shift+Arrow extends the archive selection; long lists no longer jitter.
- Window: Light or Dark switches between your chosen themes; a damaged stored preference no longer blanks the window; a job lost to an engine restart is marked failed; the save dialog no longer saves on Enter from Cancel or twice.
- Agents and the desktop app: the MCP bridge and the desktop extension reach the desktop app's engine and handle non-ASCII paths on Windows; the MCP endpoint accepts only JSON; an engine left behind on Windows exits; the app reports a failed start after a minute instead of waiting for ever.
- Windows: scans skip junctions and count hard links once; font install works after an environment save; a variable edited to hold `%VAR%` is saved as expandable.
- Docs: the README rename example renames the pictures, and it gives the right tool count and 3D formats.

## 0.6.3 · 2026-11-12

Fixes from a full review; nothing new.

- Safety: a web page on another site can no longer drive the engine's tools; only this computer's own window, and agents that send no Origin, are answered.
- Files kept whole: rotating or flipping a multi-page TIFF is refused instead of dropping its pages; renaming a link onto the file it points at no longer destroys the file; Duplicates no longer lists a file reached through two folders as a duplicate of itself.
- Viewer: Mod+C copies selected text instead of the file path; the PDF page box takes typed digits and page jumps land on the page; fonts whose path holds brackets or an apostrophe preview; the metadata panel no longer shows another file's tags after stepping back.
- Tools: rows a tool hides (Resize sizes, Output quality, Rename sub-folders) stay hidden.
- Linux: the deb's thumbnailer points at the FormTools engine folder, so thumbnails work again.

## 0.6.2 · 2026-11-03

- The README follows the Form family template, with screenshots in `docs/images/`. Nothing in the app changed.

## 0.6.1 · 2026-11-03

- The app icon is the Form family's unified icon on the desktop, in the splash and in the browser tab, and the compiled app is named FormTools. The repo now has a CODEOWNERS file. Nothing else in the app changed.

## 0.6.0 · 2026-11-03

- Desktop builds: `./build_app` (macOS and Linux) and `build_app.bat` (Windows) build the app start to finish in the family's pattern, passing formcompiler's `--config` through. Linux makes deb, rpm and an AppImage; the AppImage now bundles with the frozen engine's own libraries.
- The family: formtools is registered in formcompiler and listed in formskills, formMCP and FormPortal.
- All metadata: every file's tags through ExifTool, grouped by source, filterable and copyable, in the viewer's information panel; ExifTool is fetched on request when the computer does not have it, and agents read it through `exif_read`.
- Preferences follows formvis: rail with scroll spy and the connector wire, foldable cards, sliders with number boxes, interface font size, following the system theme, keyboard shortcuts, privacy and data, engine status and reset.
- Home: the whole main area takes dropped files and suggests the tools for them; everything fits without scrolling; the left panel resizes and collapses to a minirail, and the tool groups fold like formvis's toolbar.
- Disk usage: a heatmap of every file coloured by type, a type and extension breakdown, allocated against apparent size, and the largest files.

## 0.5.0 · 2026-11-03

- Desktop utilities, each with its own global shortcut set in Preferences: a colour picker with a loupe and twelve formats (HEX, RGB, HSL, HSV, HWB, CMYK, CIE Lab and LCh, OKLab, OKLCH, decimal, float) and a history; a screen ruler (bounds, spacing by colour tolerance, horizontal, vertical); a text extractor recognised on this computer (Vision on macOS, Windows OCR, Tesseract on Linux); zoom and draw with shapes, arrows, text, boards and copy as PNG; a break timer; Awake; Always on top for another app's window; a hosts file editor with checks and a backup; environment variables per scope. Utilities that cannot work on a system or session are hidden there.
- OS integration: formtools registers as a viewer (never the default) for pictures, RAW, PSD, EXR, 3D models, fonts, archives and formvis projects; `formtools --tool convert|resize|rename|hash|dupes|disk|view files...` opens a tool with files, from a second launch too; opt-in file manager menu entries for Nautilus, Dolphin and Nemo, macOS Quick Actions and the Windows menu; a Linux thumbnailer for formats the desktop cannot preview.
- Agents and release: `./formtools agents sync` and `agents check` keep the agent skills mirrored and within the format rules, `./formtools mcpb check` and `mcpb build` make the Claude Desktop extension, and CI runs both checks. The formcompiler entry, the FormPortal row and the formMCP and formskills steps are drafted for the owner.
- Fonts in WOFF2 open (Brotli).

## 0.4.0 · 2026-11-03

- 3D viewer: glTF and GLB, OBJ with MTL, STL, PLY, FBX, 3MF, DAE and USDZ open in the viewer; OFF and XYZ open through the engine. Orbit, fit, lit, wireframe, normals and matcap modes, a neutral built-in environment, grid and axes, a two-click measure, animation playback, a scene panel, triangle and vertex counts, a PNG screenshot, and conversion to GLB, OBJ, STL, PLY or OFF.
- Documents and data: text and code with highlighting, find and line numbers; Markdown rendered or as source; CSV and TSV grids that sort; JSON as a tree; SQLite tables, read-only; PDF pages with thumbnails and zoom; fonts with a waterfall, a glyph grid, variable axes and Install; a hex view for any file.
- Archives: browse ZIP, TAR (gz, bz2, xz, zst) and, where the system has libarchive, 7z, RAR and ISO; preview a member; extract all or a selection. Extraction refuses parent and absolute paths, never follows or creates links that leave the folder, never overwrites, and stops on archives that expand past a safe ratio.
- Checksums: MD5, SHA-1, SHA-256, SHA-512, SHA3-256, BLAKE3, XXH64 and CRC32 for many files, a compare field for a published value, a sums file to save, and verification of SHA256SUMS, .md5, .sfv and BSD style files.
- Duplicates: identical files (size, then a quick hash of each end, then BLAKE3) or similar pictures, with thumbnails, quick selection rules, and Move to trash after a confirm.
- Disk usage: a squarified treemap and a size list that you click into, with breadcrumbs.
- Clean up: empty folders and broken pictures or media files, moved to the trash after a confirm. New from template, from a templates folder you can edit. Who has this file open.
- Engine: three new tools (model, files, utilities) with 14 MCP tools between them, 31 in all; nothing is ever deleted permanently, only moved to the system trash. The frozen engine collects the new libraries' runtime imports.
- Fixes: a second crop or resize of the same picture now saves as "name edited (2)" instead of failing; a new archive gets its format's extension; the browser hides XMP sidecars beside their files; toasts no longer move when a longer message arrives.

## 0.3.0 · 2026-11-02

- Browser: a folder tree that follows the open folder, multi-select (Shift and Mod), star ratings (0 to 5) and colour labels (6 to 9) written to XMP sidecars and shown on each tile, video thumbnails.
- Viewer: crop with aspect presets, resize, save as JPEG, PNG, WebP, AVIF or TIFF (never over the original unless asked), a pixel inspector that copies the colour, ratings and labels in the information panel, IPTC and XMP in the information panel. Actual pixels moved to A.
- Batch convert: 19 actions in an ordered list with a live before and after preview, presets, naming tokens, a plan that shows name conflicts, and progress in the status bar.
- Resize: by longest side, shortest side, width, height, box, percent or megapixels, with size presets.
- Rename: find and replace (with regular expressions), case, insert, remove, numbers, dates, tidy and extension rules, a live preview, and undo.
- Player: every video and audio file; MKV and other containers play through a lossless remux; speed, A-B loop, frame steps, subtitles (embedded and beside the file), snapshots, lossless clips and audio extraction; a waveform for audio; streams, codecs, HDR, chapters and tags in the information panel.
- Engine: a shared job queue, the batch and media tools, MCP tools for both, and `./formtools cli convert | resize | rename`.
- Desktop: the engine ships as a folder on every OS; `./formtools desktop build` runs from the repository root; the Tauri packages follow the 2.12 crates.

## 0.2.0 · 2026-11-02

- The window: Home with every tool grouped (ready and planned), a title bar and in-window menus (the system menu bar on macOS in the desktop app), a command palette, Preferences with 28 themes and an accent colour, a status bar with the engine's state.
- Browser: places, a typed path bar, a thumbnail grid and a list, sort, reverse, filter, thumbnail size, keyboard navigation, Space for a quick look.
- Viewer: fit, fill, 1:1, zoom at the pointer, pan, lock zoom, neighbour prefetch, compare two images, slideshow, full screen, an information panel with a histogram and EXIF, lossless JPEG rotate and flip, video and audio the system can play.
- Engine: RAW (LibRaw), PSD, EXR and HDR with tone mapping, AVIF, TIFF and more, ICC to sRGB, cached thumbnails, a Host-checked local API, MCP over HTTP and through `./formtools mcp`.
- Form family: formvis projects (`.fvd`, `.fmv`, `.formvis`) preview without formvis, with their size, layer count and layer names.
- Desktop shell: the family's splash and boot sequence, window state, file dialogs, drag and drop of files and folders, one instance at a time.
- Research: a gap pass over the encyclopedia, and the formvis project format spec in `docs/family-formats/`.

## 0.1.0 · 2026-11-02

- Repository created: Apache-2.0 licence headed Copyright (C) 2026 NodeAgentc, Inc., notice, git settings and agent rules.
- Research encyclopedia: 130 sourced pages on the XnSoft suite, Microsoft PowerToys, Apple Preview and Quick Look, image viewers, media players, converters, 3D viewers and converters, file utilities, and engine licensing, with an index and a gap register.
- No code yet: the development plan waits for the owner's approval.
