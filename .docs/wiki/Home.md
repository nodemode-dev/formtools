# FormTools

FormTools is the Form family's media and file utility belt, Apache-2.0, local and with no account. One window holds viewers for almost any file (pictures including RAW, HDR, EXR and PSD, video and audio, 3D models, fonts, text and data, PDFs, databases and archives), batch image tools (convert, resize, rename), file utilities (checksums, duplicates, disk usage, clean up, templates, who has a file open) and desktop utilities (colour picker, screen ruler, text extractor, zoom and draw, break timer, Awake, always on top, the hosts file and environment variables). A Python engine does the work; the window, a small command line and an MCP server with 35 tools all call the same code. It does not duplicate a sibling app's job: transcoding, libraries, layered editing, PDF editing and the rest hand off with "Open in ...".

**Current version:** v0.18.0 · **Stack:** vanilla TypeScript and Vite (window), Python and FastAPI (engine), Tauri 2 (desktop shell), Kotlin and Chaquopy (Android shell), FFmpeg and ExifTool as downloaded programs · **Platforms:** macOS, Windows, Linux, Android (14 or later, arm64), web (the window in a browser against a local engine)

## Status at a glance

| Area | State |
| --- | --- |
| Viewers, folder browser, batch convert, resize and rename | Stable, released on all three desktops |
| File utilities and desktop utilities | Stable on the desktop; most desktop utilities are not available on Android |
| Agents and MCP (35 tools, outside agents ask first) | Stable · see [[Agents-and-MCP]] |
| Language model providers and the Assistant (v0.17.0) | Working, off by default |
| Android (v0.17.0 to v0.17.2) | **In testing** · built as an experimental formcompiler extra; v0.17.2 fixed the build · see [[Android]] |
| 3D viewer | Working; needs WebGL |
| Tests | Two layers (vitest for the window, pytest for the engine) in CI; no browser or desktop end-to-end layer · see [[Development-Workflow]] |

## Where to go

- Using FormTools: the [[User-Manual]], with [[Manual-Browsing-and-Viewing]] · [[Manual-Batch-Tools]] · [[Manual-File-Utilities]] · [[Manual-Desktop-Utilities]] · [[Manual-Settings]] · [[Manual-Agents-and-Assistant]] · [[Manual-Android]]
- New machine or new contributor: [[Getting-Started]]
- How the parts fit together: [[Architecture]]
- Subsystems: [[Engine-and-Tools]] · [[Window]] · [[Desktop-Shell]] · [[Android]] · [[Agents-and-MCP]]
- Conventions, CI and branches: [[Development-Workflow]]
- Version sites and the release: [[Releasing]]
- Something broke: [[Troubleshooting]]

Other documents in the repository: `docs/TESTING.md` (the test rules), `docs/family-formats/INDEX.md` (how FormTools reads Form project files) and `docs/encyclopedia/INDEX.md` (research on comparable tools, paraphrased, with sources).

## Editing this wiki

The source of truth is the `.docs/wiki/` folder in this repository. Edit pages there on a `docs/*` branch and merge through a pull request. The `wiki` workflow (`.github/workflows/wiki.yml`) publishes the folder to the GitHub wiki on every push to main that touches `.docs/wiki/`, and can be started by hand. Direct edits in the GitHub wiki UI are overwritten by the next publish, so keep every change in the repository. The GitHub wiki must have one page created by hand once before the first publish, or the workflow stops and says so.

Changing a subsystem's contract means updating its page in the same pull request.

Formatting rule for every page: no emoji, no em dash (use the interpunct `·`, a comma, a colon or parentheses), real paths rather than abstract descriptions, versions written `v1.2.3` with dots.
