<p align="center">
  <img src="assets/app-icon/formtools-256.png" width="128" height="128" alt="FormTools icon: a dark rounded square holding a window with a photo, a waveform, a 3D cube, text lines and a column of tool switches">
</p>

<h1 align="center">FormTools</h1>

<p align="center">
  <b>Media and file utilities; the Form family's utility belt.</b><br>
  Viewers for almost any file, batch image tools, 3D viewing and desktop utilities,<br>
  in one window with no account. Local, and yours.
</p>

<p align="center">
  <img alt="version 0.20.1" src="https://img.shields.io/badge/version-0.20.1-eef0f4?style=flat-square">
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-Vite-3178c6?style=flat-square&logo=typescript&logoColor=white">
  <img alt="Python FastAPI engine" src="https://img.shields.io/badge/Python-FastAPI-009688?style=flat-square">
  <img alt="macOS, Windows, Linux" src="https://img.shields.io/badge/macOS%20%C2%B7%20Windows%20%C2%B7%20Linux-native-2f7bf5?style=flat-square">
  <img alt="License: Apache-2.0" src="https://img.shields.io/badge/license-Apache--2.0-3a3a3a?style=flat-square">
  <img alt="Status: Live - v0.20.1" src="https://img.shields.io/badge/status-Live%20--%20v0.20.1-2ea043?style=flat-square">
</p>

<p align="center">
  <a href="https://formai.tools/"><b>Download FormTools on formai.tools</b></a> ·
  <a href="#run-it-from-source">Run it from source</a>
</p>

<br>

<p align="center">
  <img src="docs/images/formtools-hero.png" alt="The FormTools folder browser showing twelve CC0 photos as thumbnails, with star ratings and colour labels on several of them and two selected" width="100%">
  <br>
  <sub>The folder browser: thumbnails, star ratings, colour labels and multi-select.</sub>
</p>

<p align="center">
  <a href="#features">Features</a> ·
  <a href="#everything-in-the-box">In the box</a> ·
  <a href="#built-for-agents">Agents</a> ·
  <a href="#under-the-hood">Under the hood</a> ·
  <a href="#download">Download</a> ·
  <a href="#run-it-from-source">Run from source</a>
</p>

<br>

<table>
  <tr>
    <td width="25%" valign="top"><h3>View anything</h3>Open RAW, HDR, EXR, PSD, video, audio, 3D models, fonts, PDFs, databases and archives in one app.</td>
    <td width="25%" valign="top"><h3>Batch images</h3>Convert, resize and rename whole folders with an ordered action pipeline, a live preview and shared presets.</td>
    <td width="25%" valign="top"><h3>Desktop utilities</h3>Colour picker, screen ruler, text extractor, zoom and draw, break timer and more, on global shortcuts.</td>
    <td width="25%" valign="top"><h3>Agent-ready</h3>The same engine from the window, the CLI and an MCP server with 35 tools.</td>
  </tr>
</table>

## Features

<table>
  <tr>
    <td width="33%" valign="top">
      <img src="docs/images/formtools-image-info.webp" alt="The image viewer with a Venice sunset photo and the information panel open, showing rating, colour label, histogram and file details" width="100%">
      <br><sub>The image viewer with the information panel.</sub>
      <h3>Image viewer</h3>Crop, resize, save as, compare and inspect pixels. Rate and label from the keyboard.
    </td>
    <td width="33%" valign="top">
      <img src="docs/images/formtools-batch-convert.webp" alt="Batch convert with twelve photos listed, a resize action, WebP output and a live preview" width="100%">
      <br><sub>Batch convert: twelve photos, a resize action, WebP output.</sub>
      <h3>Batch convert</h3>Chain actions, pick a format and naming tokens, check the names, then convert. Renaming can be undone.
    </td>
    <td width="33%" valign="top">
      <img src="docs/images/formtools-3d-viewer.webp" alt="The 3D viewer showing a brass lantern glTF model on a grid with triangle and vertex counts" width="100%">
      <br><sub>The 3D viewer with a glTF lantern.</sub>
      <h3>3D viewer</h3>View, measure and inspect models, play animation, and convert to GLB, OBJ, STL, PLY or OFF.
    </td>
  </tr>
</table>

## Everything in the box

<table>
  <tr>
    <td width="33%" valign="top"><h4>Viewers</h4>Folder browser · Image viewer · Player · Media info · 3D viewer · Text, code and data · Archives · Fonts · Form projects</td>
    <td width="33%" valign="top"><h4>Tools</h4>Batch convert · Resize · Rename · Checksums · Duplicates · Disk usage · Clean up · New from template · Who has this open</td>
    <td width="33%" valign="top"><h4>Formats</h4>Opens: JPEG, PNG, WebP, AVIF, TIFF, RAW, PSD, EXR, HDR, SVG, GIF, JXL, HEIC, MP4, glTF, CSV, JSON, SQLite, PDF · Saves: JPEG, PNG, WebP, AVIF, TIFF, BMP, GIF</td>
  </tr>
</table>

Desktop utilities: colour picker · screen ruler · text extractor · zoom and draw · break timer · Awake · always on top · hosts file · environment variables.

## Remote Help

**For now a screen can be shared only from Linux with X11.** Helping someone works from Linux, macOS and Windows.

Desktop, Share This Screen... lets someone you know see your screen; Desktop, Help Someone... shows you theirs. **Only share with someone you know and reached yourself. Nobody from a bank or a support line needs this.**

The person sharing reads out an address and a nine-digit code that works once. Seeing the screen, using the mouse and keyboard, and receiving files are three separate questions, each with Allow Once and Deny, and each ends with the session. Stop is on every page, on the notice that stays on the shared screen, and on the Esc key pressed three times. Everything ends when formtools closes. There is no unattended access.

FormTools does not do this itself. It is done by `formremote`, a separate open-source program (Apache-2.0) that formtools installs when you press Install and runs only while you share or help. What each does on the network:

| | What it does on the network |
|---|---|
| formtools' engine | nothing new: it still answers only this computer and uploads nothing itself. Pressing Install downloads `formremote` once from [formai-binaries](https://github.com/nodemode-dev/formai-binaries/releases) and keeps it only if it matches the hashes recorded in this repository |
| `formremote`, sharing | listens on this computer's private network addresses from Start Sharing until one person has connected or you press Stop; then sends pictures of the screen straight to that computer over TLS 1.3, and takes input and files only for what you allowed |
| `formremote`, helping | connects only to the address you typed, which must be on a private network, and hands the picture to the formtools window over a connection inside this computer |

There is no server in between, no account, and no connection across the internet. Agents, the Assistant and the command line have no way to share, approve or control: only a person in the window can. Not available on Android.

## Built for agents

35 MCP tools, one engine; the window, the CLI and the MCP server call the same code.

**Outside agents ask first.** A program outside formtools, whether an AI agent, the command line or a stdio bridge, is asked about in the formtools window before any tool that is not read-only runs. Settings, Integration, Outside agents is Ask each time (the default), Allowed or Blocked. Under Ask the window shows Deny, Allow once and Always allow, and a call nobody answers within two minutes is refused. With no formtools window open there is nobody to ask, so under Ask each time such a call is refused at once with a sentence that says why: open formtools, or choose Allowed there. Reading always works. Only the window can change the choice; it is sealed with a key in the system keychain, and a choice changed outside the app turns back into Ask, which the app says once. With no system keychain Allowed is not kept and formtools asks each time. The Claude Code, Codex, Cursor, Antigravity, Grok Build, OpenCode, Chat and Assistant tabs inside formtools are not asked. Blocked stops every agent, those tabs included: under Blocked no tool that is not read-only runs for anyone.

```sh
./formtools cli convert --format webp --out ~/Pictures/web ~/Pictures/trip   # batch convert
./formtools cli resize --longest 2048 ~/Pictures/trip                        # resize
./formtools cli rename --find IMG --replace trip --counter ~/Pictures/trip/* # print the plan; add --apply
./formtools run mcp                                                          # MCP server on stdio for Claude Code, Codex, Cursor, Antigravity, Grok Build and OpenCode (mcp alone works too)
./formtools run mcp --check                                                  # its version and number of tools as one JSON line
./formtools agents install                                                   # connect Claude Code, Codex, Cursor, Antigravity and OpenCode for your user account
```

The `cli` commands talk to a running engine, so start formtools first (`./formtools`, then open http://127.0.0.1:5360) and keep that window open. `convert`, `resize` and `rename --apply` change files, so each one waits for your answer in the window unless Outside agents is Allowed; `info`, `list` and a rename plan only read and run without asking.

`.mcp.json` (read by Claude Code and Grok Build), `.codex/config.toml` and `.cursor/mcp.json` are already wired in this repo. See [`AGENTS.md`](AGENTS.md).

**Terminal.** A dock above the status bar holds real terminals run by the engine: your login shell in as many tabs as you like, kept running while the dock is hidden. Open it with the Terminal button in the title bar or View > Terminal (Mod+J).

**Claude Code.** If Claude Code is installed, a Claude Code tab (Mod+Shift+J) starts your own `claude` with formtools' MCP tools attached (the ones that only look at files or add new ones run on their own; the ones that can delete, move or overwrite files ask in Claude Code's own prompt), and the Chat tab (Mod+Alt+J) talks to it in a chat with Allow and Deny cards for each step, then hands the conversation to a Claude Code tab when you want the full terminal. formtools does not bundle Claude Code and never reads or stores its sign-in; if it is missing, the dock's Install button runs the maker's own installer in a terminal tab that shows the command. Codex, OpenCode, Grok Build, Cursor and Antigravity get tabs of their own the same way, each with formtools' tools attached, Ollama gets a tab that runs the model chosen for it, and More agents installs a missing one with one click. Agents cannot open terminals, Claude Code, an installer or the Assistant through MCP: those stay yours.

**Language model providers and the Assistant.** Preferences, Providers (also Edit, Providers...) sets the language model you want to use: OpenCode (`https://opencode.ai/inference/openai/v1`; `gpt-` models use Responses and Anthropic-compatible ones Messages), OpenCode Go, Anthropic, OpenAI, xAI, Google, OpenRouter, Ollama, LM Studio, or any OpenAI-compatible service of your own, with its address, model (typed or picked from its model list) and key. Keys go to the system keychain, or, where none answers, to an encrypted file only you can read whose key is kept in your user config folder; they are never written in plain text or sent anywhere but the provider's own address. The Assistant is off until you turn it on there; then the Assistant tab in the dock (Window, Assistant) asks your model, which works only through formtools' own commands, the same ones the menus run.

## Menus and the title bar

On Windows and Linux formtools draws one title bar: its icon, the menus (File, Edit, View, Tools, Desktop, Window, Help), the title and the minimise, maximise and close buttons, with resize edges on every side. On Linux, Preferences, Integration has Use the desktop's titlebar: on, the window keeps the desktop's own title bar and the menus sit in a row under it, from the next window on and right away. On macOS every menu is in the system menu bar and none is drawn in the window. One command list feeds the menus, the shortcuts, the command palette, the Assistant and agents.

## Android

formtools for Android (Android 14 and later, arm64) is the same window over the same engine, which runs inside the app; the APK is `formtools-<version>-android-arm64.apk`, built by `setup/build_android` and released from FormCompiler. A wide window with a mouse gets the desktop layout, a tablet the same at touch sizes, a phone one column; every menu stays in its row and scrolls sideways when the screen is narrow.

- Nothing is asked at start. Browse has an Allow Access button that opens Android's settings page for All files access; with it, formtools browses internal storage, SD cards and USB drives, opens picked files where they are, and keeps what it writes next to an original there. You can take the access back in Android's settings.
- Without it, formtools works in its own storage: files from Android's file picker (File, Open...) or shared by another app are copied into the Inbox. Files made in the app's own storage go out through Android's save sheet; File, Save a Copy... saves the file in the viewer.
- The viewers, the batch tools, Find Duplicates, Disk Usage, Checksums (BLAKE3 included), Clean Up, templates, the 3D viewer, archives (zip, tar and the single compressed files) and fonts work as on a computer. Video and audio use FFmpeg shipped inside the APK.
- Not available on Android, and the app says so where you would use them: terminal tabs and installing agent programs, the desktop utilities (screen tools, Awake, always on top, the hosts file and environment variables), Remote Help, Who Has This Open, ExifTool, the system trash, XXH64 checksums, camera RAW and OpenEXR pictures (PSD shows its flattened picture), and 7z, RAR and ISO archives.
- The dock there has the Assistant, Ollama at any address on your network, and a Termux Agents tab: with Termux installed and allowed, it starts Claude Code, Codex, OpenCode or Grok Build in Termux when Termux has them, or shows the two setup steps.

## Under the hood

- **Window:** vanilla TypeScript and Vite, on port 5360 in development.
- **Engine:** Python and FastAPI on 127.0.0.1:8360, with 10 tool modules registered at start.
- **Desktop:** a Tauri 2 shell that starts its own engine on a free port.
- **Local:** every file is read on this computer and nothing is uploaded. Only [Remote Help](#remote-help), a separate program you start yourself, shows this screen to another computer.
- **Media:** FFmpeg (LGPL build) for playback, inspection and lossless clips; transcoding stays in FormEncoder.
- **Checked in CI:** frontend build, type check, byte-compile of the engine and the agents kit.

<!-- formbench:start -->
## FormBench

<p>
  <a href="https://formai.tools/benchmarks/formtools/">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="https://formai.tools/benchmarks/formtools/score-dark.svg">
      <img src="https://formai.tools/benchmarks/formtools/score.svg" alt="FormTools's current FormBench scores: Parity and Beyond" width="720">
    </picture>
  </a>
</p>

How FormTools compares with what it replaces and with its open rivals, check by check: [formai.tools/benchmarks/formtools](https://formai.tools/benchmarks/formtools/). The picture always shows the newest scores.
<!-- formbench:end -->

## Download

| Platform | Download | Release |
|---|---|---|
| macOS | [Download FormTools for macOS](https://formai.tools/get/formtools/macos) | [FormTools releases on FormCompiler](https://github.com/nodemode-dev/formcompiler/releases?q=formtools-v&expanded=true) |
| Windows | [Download FormTools for Windows](https://formai.tools/get/formtools/windows) | [FormTools releases on FormCompiler](https://github.com/nodemode-dev/formcompiler/releases?q=formtools-v&expanded=true) |
| Linux | [Download FormTools for Linux](https://formai.tools/get/formtools/linux) | [FormTools releases on FormCompiler](https://github.com/nodemode-dev/formcompiler/releases?q=formtools-v&expanded=true) |

All FormTools builds are compiled and released from [FormCompiler](https://github.com/nodemode-dev/formcompiler); this repo holds the source.

## Demo

[`demo/index.html`](demo/index.html) is an offline demo that opens from `file://` or any static server and runs the real FormTools window on A photo shoot, the demo folder the engine generates: browse it, open every picture in the viewer with its information, and see Find Duplicates, Clean Up, Disk Usage and Checksums on it. FormTools does its work in its engine, so the page replays answers recorded from the real engine for that folder; anything not recorded says it needs the engine. See [`demo/README.md`](demo/README.md) for what is live and what is replayed. Two more pages of the same window link to each other and to it from the status bar:

- [`demos/family/index.html`](demos/family/index.html): A shelf of Form files, with a formvis project, a PDF, a database, a font, an archive, data and code, and a checksum file to verify. See [`demos/family/README.md`](demos/family/README.md).
- [`demos/bench/index.html`](demos/bench/index.html): 3D and media bench, with a GLB scene, OBJ, STL, PLY and OFF models in the 3D viewer, a sweep and a chord to play, and a short video. See [`demos/bench/README.md`](demos/bench/README.md).

The same three demos open inside the app from Home, from Help > Demos, or with the `demo-photos`, `demo-family` and `demo-bench` commands, each as a folder the engine makes on your computer.

## Run it from source

Prefer it in your browser, or want to contribute? Run the web UI straight from this repo.

**Requires:** Python 3.12 or newer, and Node.js 20.19+ or 22.12+. The desktop window also needs Rust.

```sh
git clone git@github.com:nodemode-dev/formtools.git
cd formtools
./formtools_oc_install     # backend venv, Python packages, frontend packages
./formtools                # engine on :8360 and the web UI at http://127.0.0.1:5360
```

The engine listens on 127.0.0.1:8360 (`FORMTOOLS_PORT`). `./formtools desktop dev` opens the desktop window instead (run `./formtools install-desktop` first). On Windows use `formtools_oc_install.bat` and `formtools.bat`.

> [!IMPORTANT]
> **Status:** live. FormTools is built and released for macOS, Windows and Linux. The 3D viewer needs WebGL. See [`CHANGELOG.md`](CHANGELOG.md).

**Contributing:** branch from `main`, keep changes to source here, and leave packaging and releases to FormCompiler. See [`AGENTS.md`](AGENTS.md).

## Repository

| Path | What it is |
|---|---|
| `frontend/` | Vanilla TypeScript and Vite window: Home, browser, viewer, Preferences, command palette |
| `backend/` | Python and FastAPI engine: file listing, image decoding, project reader, MCP |
| `src-tauri/` | Tauri 2 desktop shell: splash, window, menus, file dialogs |
| `setup/` | The scripts behind `./formtools` |
| `docs/` | Encyclopedia of comparable tools and how FormTools reads Form project files |

Docs: [`docs/encyclopedia`](docs/encyclopedia) · Agents: [`CLAUDE.md`](CLAUDE.md), [`AGENTS.md`](AGENTS.md)

<br>

---

## Maintainers

| Maintainer | Role |
|---|---|
| [@nodemode-ai](https://github.com/nodemode-ai) | Owner |
| [@gbarnai](https://github.com/gbarnai) | Co-owner |

Code owners are set in [`.github/CODEOWNERS`](.github/CODEOWNERS).

## License

FormTools is licensed under the Apache License, Version 2.0 ([`LICENSE`](LICENSE), SPDX `Apache-2.0`). Copyright (C) 2026 NodeAgentc, Inc. Third-party notices: [`NOTICE.md`](NOTICE.md).

<sub>Screenshot content: CC0 photos and models from Poly Haven.</sub>
