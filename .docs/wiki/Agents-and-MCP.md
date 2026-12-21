# Agents and MCP

FormTools exposes its engine to agents through one MCP server with 35 tools, served by the engine at `POST /mcp` and bridged to standard input and output by `./formtools mcp`. The rule that governs it is "outside agents ask first": a program outside the app may read freely, but a tool that adds, moves, deletes or overwrites files waits for the person's answer in the FormTools window. The same engine also backs a small command line, two skill packs, the dock's agent tabs and the Assistant.

## Layout

| Path | What lives there |
| --- | --- |
| `backend/app/routers/mcp.py` | the MCP endpoint (`GET` and `POST /mcp`, `GET /api/mcp/status`), `list_commands`, `describe_command`, `run_command` |
| `backend/app/core/registry.py` | `McpTool` with its `effect`; each tool module declares its tools |
| `backend/app/services/consent.py`, `backend/app/core/seal.py` | the outside agents choice (Ask each time, Allowed, Blocked), the pending questions, the keychain seal |
| `backend/app/services/bridge.py`, `backend/app/routers/live.py` | `run_command` forwarded to the window over `/api/live` |
| `setup/mcp_stdio.py` | the stdio bridge behind `./formtools mcp`: finds a running engine (from `engine.port` in the data folder), or starts one, and forwards each line to `/mcp` |
| `setup/cli.py` | `./formtools cli`: `info`, `list`, `version`, `convert`, `resize`, `rename` against a running engine |
| `setup/agents.py` | `agents sync`, `check` and `install` |
| `agents/manifest.json` | the tool list, which tools are read-only and which ask, the transports, the skills and the dock tabs |
| `.claude/skills/formtools-driving`, `.claude/skills/formtools-harness` | the skill packs, mirrored to `.agents/skills/` |
| `.mcp.json`, `.codex/config.toml`, `.cursor/mcp.json` | the server named for a checkout |
| `.claude-plugin/plugin.json` | the Claude Code plugin: the server plus the driving skill |
| `setup/mcpb/manifest.json`, `setup/mcpb.py` | the Claude Desktop extension (`./formtools mcpb check`, `./formtools mcpb build DIR`) |
| `frontend/src/dock/`, `frontend/src/dock-adapter.ts`, `backend/app/services/agent_programs.py` | the agent dock |

## The tools

From `agents/manifest.json`: 35 tools, 22 read-only and 13 that ask. They cover the window's commands (`list_commands`, `describe_command`, `run_command`), files (`fs_list`, `hash_files`, `hash_verify`, `text_read`, `archive_list`, `archive_extract`, `trash_files`, `empty_folders`), pictures (`image_info`, `image_meta_write`, `image_edit`, `exif_read`), batch work (`batch_actions`, `batch_plan`, `batch_run`, `job_status`, `rename_plan`, `rename_apply`, `rename_undo`), media (`media_info`, `media_copy`, `media_snapshot`), 3D (`model_info`, `model_convert`), utilities (`dupes_scan`, `disk_usage`, `templates_list`, `template_create`, `font_info`, `hosts_read`, `env_read`) and `demo_open`. Each declares `reads`, `adds` or `alters`; MCP annotations follow from it.

## Outside agents ask first

Settings, Integration, Outside agents holds the choice: **Ask each time** (the default), **Allowed** or **Blocked**. Under Ask each time a tool that is not read-only shows Deny, Allow once and Always allow in the window; a call nobody answers within two minutes is refused, and with no window open it is refused at once with a sentence saying why. Reading always works. Only the window can change the choice; it is sealed with a key in the system keychain, and a choice changed outside the app turns back into Ask. The dock's own tabs (Claude Code, Codex, Cursor, Antigravity, Grok Build, OpenCode, Chat, Assistant) are not asked, but Blocked stops them too. `./formtools cli` and `./formtools mcp` count as outside agents.

## Transports and connecting programs

Two transports: HTTP at `POST /mcp` on the engine, and stdio through `./formtools mcp` (`--url URL` points it at another engine, `--where` prints where it would connect). The bridge lists its tools with no engine running, and starts one for a tool call, unless `FORMTOOLS_MCP_AUTOSTART=0`. `run mcp` is the command every Form app takes: `./formtools run mcp` here, `formtools-engine run mcp` in the installed app (which opens FormTools when a tool needs it). `run mcp --check` prints the version and the number of tools as one JSON line.

| Program | How it connects |
| --- | --- |
| Claude Code | `.mcp.json` in a checkout, the plugin in `.claude-plugin/plugin.json`, or `./formtools agents install claude` for the user account |
| Codex | `.codex/config.toml`, or `./formtools agents install codex` |
| Cursor | `.cursor/mcp.json`, or `./formtools agents install cursor` |
| Antigravity | `./formtools agents install antigravity` (the MCP server only, no skill) |
| OpenCode | `./formtools agents install opencode` writes the entry into OpenCode's `opencode.json` |
| Grok Build | reads `.mcp.json` in a checkout; `agents install` has no Grok Build target |
| Claude Desktop | the `.mcpb` extension from `./formtools mcpb build DIR` |

`./formtools agents install` with no names sets up all five targets; `--dry-run` says what it would change. `./formtools agents sync` writes `agents/manifest.json` and mirrors `.claude/skills` into `.agents/skills`; `./formtools agents check` checks the manifest, the mirror, the skills, the MCP configs and the dock module's hashes (CI runs it).

## The dock and the Assistant

A dock above the status bar (View > Terminal, Mod+J) holds real terminals in the login shell. A Claude Code tab (Mod+Shift+J) starts the person's own `claude` with FormTools' tools attached; the Chat tab (Mod+Alt+J) talks to Claude Code with Allow and Deny cards for each step. Codex, OpenCode, Grok Build, Cursor and Antigravity get tabs the same way, each with its own MCP token in a config file of its own; Ollama gets a tab that runs the chosen model and no tools. A program that is missing gets an Install button that runs the maker's installer in a visible terminal tab. Agents cannot open terminals, start installers or open the Assistant through MCP.

The Assistant (off until turned on in Preferences, Providers) asks the chosen language model, which can act only through `list_commands`, `describe_command` and `run_command`, at most 12 steps per request. Providers: OpenCode, OpenCode Go, Anthropic, OpenAI, xAI, Google, OpenRouter, Ollama, LM Studio, or any OpenAI-compatible service; keys go to the system keychain or an encrypted file.

On Android the dock has the Assistant, Ollama at a network address and a Termux Agents tab instead of terminals (see [[Android]]).

## Gotchas

- Under Ask each time with no window open, every tool that is not read-only is refused. Open FormTools, or choose Allowed there.
- With no system keychain, Allowed is not kept and FormTools asks each time.
- The `cli` commands need a running engine; start `./formtools` first.

## Related

[[Architecture]] · [[Engine-and-Tools]] · [[Window]]
