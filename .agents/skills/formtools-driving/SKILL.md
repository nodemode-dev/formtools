---
name: formtools-driving
description: Use formtools, the media and file utility belt, through its MCP tools. Use whenever the person wants to browse a folder, read a picture's or video's details, batch convert, resize or rename pictures, inspect or convert a 3D model, list or safely extract an archive, compute or verify checksums, read text, fonts or data files, find duplicates, measure disk usage, find empty folders, create files from templates, or move files to the trash, and formtools tools are available or formtools is mentioned. Explains how to start the server, the tool loop and the limits. Not for changing formtools' own source code (use formtools-harness).
---

# formtools-driving

formtools runs on this computer as an engine with a window. Its MCP server, named `formtools`, is started by `./formtools run mcp` or `./formtools mcp` (a stdio bridge to the engine's `/mcp` on 127.0.0.1:8360). If the engine is not running the bridge starts it at the first tool call. `./formtools run mcp --check` prints the version and the number of tools. `./formtools mcp --where` prints the address and the config for a client.

## Tools

| Group | Tools | Use them to |
| --- | --- | --- |
| Catalogue | `list_commands`, `describe_command`, `run_command` | see and run the window's commands |
| Folders | `fs_list` | list a folder: name, path, kind, extension, size, modified time and file type |
| Pictures | `image_info`, `image_meta_write`, `image_edit` | read size, format, profile, EXIF and GPS; set rating and label; crop, resize, rotate, flip into a new file |
| Batch | `batch_actions`, `batch_plan`, `batch_run`, `rename_plan`, `rename_apply`, `rename_undo` | plan before running; every run is a job |
| Media | `media_info`, `media_copy`, `media_snapshot` | streams and tags; lossless remux, trim and audio extraction; a still frame |
| 3D | `model_info`, `model_convert` | counts, bounds and materials; convert to GLB, OBJ, STL, PLY or OFF |
| Files | `archive_list`, `archive_extract`, `hash_files`, `hash_verify`, `text_read`, `font_info` | archives with safe extraction, eight checksum algorithms and sums files, text with encoding, font names and axes |
| Utilities | `dupes_scan`, `disk_usage`, `empty_folders`, `templates_list`, `template_create`, `trash_files` | duplicates, folder sizes, empty folders, new files from templates, moving files to the system trash |
| Metadata | `exif_read` | every tag ExifTool reads from any file (pictures, video, audio, documents, fonts, archives), grouped by source; optionally keep only named groups |
| System | `hosts_read`, `env_read` | read the hosts file entries and the environment variables per scope; changes to either are made in the window, where the person confirms them |
| Demos | `demo_open` | make one of the three demo folders (photos, family, bench) from generated files, if it is not made yet, and return its path to browse or run tools on |
| Jobs | `job_status` | follow any tool that returned a job id until its state is `done`, `failed` or `cancelled` |

## The loop

1. Use absolute local paths. Expand `~` yourself.
2. `fs_list` the folder to see what is there. Do not guess file names.
3. Read before acting: `image_info`, `media_info`, `model_info`, `archive_list` or `font_info` on the file.
4. Plan before writing: `batch_plan` before `batch_run`, `rename_plan` before `rename_apply`, `dupes_scan` before `trash_files`.
5. Long work returns a job; poll `job_status` and report its result and errors.
6. If a call returns `{"ok": false, "error": ...}`, say the sentence plainly and stop or change course; do not retry the same call.

## Limits

- Nothing deletes permanently. `trash_files` moves to the system trash and refuses drive roots and the home folder. Show the person the list and get a yes before calling it.
- `tools/list` marks each tool: `readOnlyHint` for tools that only read, and `destructiveHint` for tools that can delete, move or overwrite files. In a Claude Code tab opened by formtools the destructive ones ask in Claude Code's own prompt; the Chat tab asks for every call.
- You are an outside agent. Every tool that is not read-only waits for the person in the formtools window (Deny, Allow once, Always allow, up to two minutes) unless they chose Allowed in Settings, Integration, Outside agents. A refusal says why and where to change it; tell the person and stop, do not retry. With no window open under Ask, those tools are refused at once. Under Blocked they are refused for every agent, and that includes the Claude Code, Codex, Cursor and Chat tabs inside formtools, which are otherwise not asked; reading still works. You cannot change the choice.
- Remote Help (Desktop, Share This Screen... and Help Someone...) is the person's alone: no tool or command starts it, answers its questions, reads its code or stops it. If someone asks you to get them connected, tell them where the menu is, and that they should only share with someone they know and contacted themselves.
- New files do not replace old ones unless the call says so: extraction, conversion, templates and edits add " (2)" and so on. The two exceptions are `batch_run` with output `overwrite` set to `replace` and `image_edit` with `overwrite` true; use them only when the person asked to replace the files.
- Extraction refuses parent and absolute paths, skips links and stops on archives that expand too far; say so when it reports skipped members.
- Formats the window cannot show (RAW, PSD, EXR, HDR, TIFF, OFF) are handled by the engine. Unsupported formats come back as a 415 error with a plain sentence.
- Layered editing, transcoding, PDF editing, video and audio editing belong to sibling apps (formvis, formencoder, formpdf, formcut, formwav). Offer "Open in ..." instead of doing a worse version here.

## Sub-skills

Each sub-skill is `sub-skills/[name]/SUB-SKILL.md` next to this file.

- `terminal`: the terminal dock, Claude Code and the Chat in the window, the other agent tabs and the Assistant, Android's dock, what an agent may do there, and what to ask the person to run.

## Android, providers and menus

- formtools for Android runs the same engine inside the app; other Form apps signed with the same key find it through its engine provider (`/mcp` on its loopback address). There it works on files in the app's own storage: files come in from Android's picker or from other apps, and every save goes through Android's save sheet. Terminal tabs, agent installs, the hosts file and environment variables, Who Has This Open, ExifTool, the trash, XXH64, camera RAW, OpenEXR and 7z, RAR and ISO archives answer with a sentence that starts "Not available in formtools for Android"; pass it on and stop.
- The person's language model provider (OpenCode, OpenCode Go, Anthropic, OpenAI, xAI, Google, OpenRouter, Ollama, LM Studio or their own) is set in Preferences, Providers and only the window changes it or its key. No tool reads a key.
- Every command in the window's menus (File, Edit, View, Tools, Desktop, Window, Help) is in `list_commands`, except the window-only ones.

## Troubleshooting

- The tools do not appear: run `./formtools doctor`, then `./formtools boot`, and reconnect.
- A call is refused with 403: the request did not come from 127.0.0.1 or localhost; use the bridge, not a remote address.
- A request is refused with "Only the formtools window can do this": you called one of the engine's own routes. Anything that changes something goes through the MCP tools (`tools/call` on the bridge or on `/mcp`); the other routes answer the window only.
- A tool is refused with a sentence about outside agents or the formtools window: see Limits. Under Ask with no window open, ask the person to open formtools; under Blocked, tell them where the choice is and stop.
- The first call is slow: the bridge may be starting the engine; its log is `formtools-engine.log` in the temporary folder.
