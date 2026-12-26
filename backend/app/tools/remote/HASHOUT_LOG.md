# remote tool HASHOUT_LOG

Decisions, reasons and anything left out, newest first. Code carries no comments; the context lives here.

## Unreleased · 2026-12-26 · Remote Help, with a separate program

- **Who does what.** `formremote` (formai-binaries, Apache-2.0, contract C8) captures, listens, encrypts and asks. This tool finds it, installs it on request, starts it as a child and speaks JSON lines over its stdin and stdout. The engine opens no port and sends nothing to another computer, and `core/guard.py` is unchanged.
- **Finding it** (`fetch.py`) · `FORMTOOLS_FORMREMOTE` (an absolute path, for a build of your own), then the installed copy in `<data folder>/formtools-binaries/formremote-<version>/`. PATH is not searched: a program that can show the screen should not be picked up by name.
- **Installing it** · only from the button (`POST /api/remote/install`, a job). The archive must match `ARCHIVES`, then every program file `FILES`; nothing else in it is written but its licence texts. The files are hashed again before every start, so a changed program is refused. `FORMTOOLS_FORMREMOTE_RELEASE` names another place to download from; the hashes still decide.
- **`record.py` is empty until a release of formremote exists.** Until then the page says there is no build for this kind of computer. The first file in `FILES[triple]` is the program.
- **The session** (`session.py`) · one at a time, either role. The code goes to `view` over stdin, never on the command line, where other programs could read it. One code per start: when the program asks for a second one the session ends with its reason, and the form is still filled in. The address must be a private one before the program is even started; the program checks again.
- **The picture** · `formremote view` offers a WebSocket on 127.0.0.1 at an address nobody can guess. The window connects to it directly, so pictures and input do not pass through the engine. The engine passes the window's own origin as `--origin`, so no other page can use it, and hands the address only to a window that has the window key.
- **It ends when formtools does** · the engine's shutdown stops it; if the engine is killed its stdin closes, which the program takes as stop; and ten seconds with no window connected to `/api/remote/stream` end it too, because then nobody could see a question or press Stop.
- **`at`** · every state carries a rising number, and the window drops one older than what it shows: the answer to a click could otherwise arrive after the newer state from the stream and leave the page on "Stopping".
- **Agents** · no MCP tool, not even a status, and the three commands are in `WINDOW_ONLY` on both sides. The code would otherwise be one tool call away from an agent. Every route needs the window key, the reading ones too, except `GET /api/remote/program`, which says only whether the program is installed.
- **Files** · an accepted file goes to the Downloads folder, or the home folder when there is none. The program asks about every file; the engine passes the question on.
- **What the program says is not trusted** · the helper's computer decides how many files are offered and cancelled, so the list keeps the last hundred, and the dialog tells one question from another by all it says, not by its number alone: another file under the same number is shown as a new question.
- **Android** · listed in `core/android.py` as `remote`; no other app's screen can be shown and no downloaded program can run there.
