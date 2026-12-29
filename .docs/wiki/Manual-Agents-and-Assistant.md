# Agents and the Assistant

FormTools can be driven by AI agents and by a language model of your choice, always through its own commands and always with you in control. Part of the [[User-Manual]].

## The dock

Window, Terminal (Mod+J) shows or hides the dock, at the bottom or the right of the window. Programs in it keep running while it is hidden.

| Tab | What it is |
| --- | --- |
| Terminal | your own login shell; Window, New Terminal opens another |
| Claude Code (Mod+Shift+J) | your own `claude` program with FormTools' tools attached. Tools that only look at files or add new ones run on their own; tools that can delete, move or overwrite files ask in Claude Code's own prompt |
| Chat (Mod+Alt+J) | a chat with Claude Code, with Allow and Deny cards for each step; hand the conversation to a Claude Code tab when you want the full terminal |
| Codex, OpenCode, Grok Build, Cursor, Antigravity | each in its own tab with FormTools' tools attached |
| Ollama | runs the model you chose for Ollama in Preferences, Providers (no FormTools tools) |
| Assistant | your chosen language model, working through FormTools' commands |

FormTools does not include these programs and never reads their sign-ins. If one is missing, **More agents** in the dock (or the "Install ..." command in the palette) shows an Install button; it runs the maker's own installer in a new terminal tab that shows the command, and opens the program when it is done.

## The Assistant

1. Edit, Providers... (or Preferences, Providers): choose a provider, its address where needed, a model and your key, and turn the Assistant on. It is off until you do.
2. Window, Assistant opens its tab. Ask in plain words, for example "convert the pictures in this folder to WebP".
3. The model can only list, describe and run FormTools' own commands, the same ones the menus run, at most 12 steps per request.

Keys go to the system keychain, or, where none answers, to an encrypted file only you can read. They are sent only to the provider's own address.

## Outside agents ask first

A program outside FormTools (an agent connected over MCP, or the `./formtools cli` command line) can always read. Before it changes files, FormTools asks you in its window: **Deny**, **Allow once** or **Always allow**. A question nobody answers in two minutes is refused.

Preferences, Integration, **Outside agents** sets the rule:

| Choice | What happens |
| --- | --- |
| Ask each time (default) | a tool that changes files asks in the window; with no FormTools window open it is refused at once, with a sentence saying why |
| Allowed | outside agents may change files without asking |
| Blocked | no agent may change files, the dock's own tabs included; reading still works |

Only the window can change this choice. With no system keychain, Allowed is not kept and FormTools asks each time.

## Connecting an agent program yourself

Run `./formtools agents install` from a FormTools checkout to set up Claude Code, Codex, Cursor, Antigravity and OpenCode for your user account, or name one (for example `./formtools agents install codex`). Grok Build reads the server from the checkout's `.mcp.json`. Claude Desktop takes the FormTools extension. The full developer view is on [[Agents-and-MCP]].

## On Android

The Android dock has the Assistant, Ollama at any address on your network, and **Termux Agents**, which starts Claude Code, Codex, OpenCode or Grok Build inside Termux when Termux has them, or shows the two setup steps. Terminal tabs and installing agents are not available there. On Android an outside agent is also asked about before any tool that touches files, reading ones included, and what the Assistant reads goes to the provider you chose. See [[Manual-Android]].
