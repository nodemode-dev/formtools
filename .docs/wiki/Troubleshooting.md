# Troubleshooting

Real failure modes, taken from the CHANGELOG, the HASHOUT logs and the scripts' own messages, each with its fix.

## From source

| Symptom | Cause | Fix |
| --- | --- | --- |
| `backend venv missing, run ./formtools install` | the engine venv was never created | `./formtools_oc_install` (`formtools_oc_install.bat` on Windows) |
| `the engine tests need pytest and httpx` from `./formtools test engine` | the test packages are not in the venv | install `pytest` and `httpx` into the backend venv, as the message says |
| the dev server stops at once | port 5360 is taken and the port is strict | free it; `./formtools doctor` lists busy ports |
| FormTools and FormWeb clash on ports | before v0.16.1 both used 5240, 5241 and 8240 | update to v0.16.1 or later (5360, 5361, 8360) |
| `./formtools cli convert` waits and nothing happens | the call changes files, so it waits for an answer in the window | answer in the FormTools window, or choose Allowed in Settings, Integration, Outside agents |
| a `cli` or MCP call that changes files is refused at once | Ask each time with no FormTools window open | open FormTools first, or choose Allowed there |
| CI's `lint` job fails at `agents check` | a skill changed without `agents sync`, or `frontend/src/dock/` was edited | run `./formtools agents sync`; restore the shared dock and put changes in `frontend/src/dock-adapter.ts` |
| CI fails at `./formtools sparkle` | the banned three-star sparkle icon came back, often in a ported icon | use the `agent`, `agentChat` or `terminal` icon |
| CI's `test` job fails at `notices.py --check` | a new dependency is not in `THIRD-PARTY-NOTICES.txt` | run `python3 setup/notices.py` and commit the file with the `NOTICE.md` row |

## The desktop app

| Symptom | Cause | Fix |
| --- | --- | --- |
| the Linux AppImage crashed at start on Wayland | the bundled Wayland libraries were older than the system's EGL driver needs | fixed in v0.16.0; `FORMTOOLS_BUNDLED_WAYLAND=1` keeps the bundled copies if needed |
| a Windows update or uninstall failed on locked files | the engine still ran from the install folder | fixed in v0.16.0: the installer stops the engine first |
| on Windows, Claude Code did not start in Chat or its tab | it was installed as a batch file and paths had spaces | fixed in v0.16.0 |
| on Windows, the terminal tab did not open | the system's command interpreter setting pointed nowhere | fixed in v0.16.0: PowerShell is used |
| the Windows build stopped with "unrecognized arguments" | the notices file and the next option ran together | fixed in v0.15.1 |
| a long menu ran off the bottom of the window | menus were not limited in height | fixed in v0.15.0: menus scroll and show a fade and a pill |
| the start fails with a message about the engine's address or key | the frozen engine did not print its address within 90 seconds, or its key within 10 | the message quotes the end of `formtools-engine.log` in the data folder; reinstall if the engine folder is incomplete |
| Reset all preferences reloaded the window and changed nothing | the shell put the settings from the start back at every reload | fixed in v0.20.1 |
| colour picker, ruler or text extractor report that they are unsupported on Linux | Wayland sessions cannot be captured; the text extractor also needs `tesseract` | use an X11 session; install tesseract |
| video and audio say FFmpeg is missing | the first use downloads FFmpeg from formai-binaries | allow the download; since v0.17.1 it goes to a new 7.1.5-3 folder beside the old one |

## Android

| Symptom | Cause | Fix |
| --- | --- | --- |
| the APK build failed in a release run with 429 from Maven Central | dozens of builds fetched Chaquopy's runtime at once | fixed in v0.17.2: a second source and a pinned SHA-256 |
| `setup/build_android` stops: no Android FFmpeg | the pinned FFmpeg release has no `aarch64-linux-android` build | fixed in v0.17.1 (FFmpeg 7.1.5-3); `FORMAI_ANDROID_ALLOW_MISSING_BINARIES=1` builds without it |
| the theme, accent and every preference were back to defaults at each start | the engine's port is new at each start, and a WebView keeps its storage per address | fixed in v0.20.1; choose your settings once more after the update |
| a feature says it is not available on Android | its package or system feature does not exist there | use the desktop app; see [[Android]] for the list |

## Related

[[Getting-Started]] · [[Agents-and-MCP]] · [[Desktop-Shell]] · [[Android]]
