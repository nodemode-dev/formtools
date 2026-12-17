# Desktop utilities

Small tools that work on your whole screen or your system, in the desktop app only. Open them from the Desktop menu, from Home (Desktop), from the Desktop Utilities page (Desktop, Desktop Utilities), or with their global shortcuts, which work even when FormTools is in the background. Part of the [[User-Manual]].

## Global shortcuts

| Tool | Default shortcut |
| --- | --- |
| Colour picker | Cmd or Ctrl+Shift+Alt+C |
| Screen ruler | Cmd or Ctrl+Shift+Alt+M |
| Text extractor | Cmd or Ctrl+Shift+Alt+T |
| Zoom | Cmd or Ctrl+Shift+Alt+Z |
| Zoom and draw | Cmd or Ctrl+Shift+Alt+D |
| Break timer | Cmd or Ctrl+Shift+Alt+B |
| Always on top | Cmd or Ctrl+Shift+Alt+P |

Change, turn off or reset them in Preferences, Desktop utilities. A shortcut another program already holds is reported there.

## Screen tools

These freeze the screen and draw over it. A strip of hints at the bottom shows the keys.

| Tool (menu label) | How to use it |
| --- | --- |
| **Pick a Colour** | move to any pixel; Click or Enter picks it, the arrows move 1 px, with Shift 10 px; Esc cancels. The value is copied in the format you chose (HEX, RGB, HSL, HSV or CMYK), and the Desktop Utilities page keeps a colour history |
| **Measure the Screen** | 1 to 4 switch between bounds, spacing, horizontal and vertical; Click copies the size; the Wheel changes the edge tolerance; arrows move 1 px; Esc closes |
| **Extract Text from the Screen** | drag a box around text; it is recognised on this computer and copied. "No text found there. Drag another region." means try again. Esc cancels |
| **Zoom and Draw** | the Wheel or + and - zoom, moving pans, D starts drawing, Esc closes |
| **Draw on the Screen** | 1 to 6 pick pen, marker, line, arrow, box, ellipse; R G B Y O P pick a colour, 0 and 9 black and white; T adds text; Shift, Ctrl or Tab while drawing make a line, box or ellipse; W and K switch to a plain board to draw on; Ctrl+Z undoes; E clears; Ctrl+C copies the result; Esc closes |
| **Break Timer** | a full-screen countdown; Up and Down add or remove a minute; when time is up it shows "Time is up" and counts the overtime; Esc closes. Preferences, Desktop utilities sets the default minutes |

On Linux the screen tools need an X11 session (they say they are not supported on Wayland), and the text extractor needs `tesseract`.

## System tools

- **Always on Top** pins the window that is in front of FormTools above every other window, or releases it.
- **Awake...** keeps the computer, or the computer and the screen, awake for a while or until you turn it off. "Off. The computer sleeps on its normal schedule." confirms it is off.
- **Hosts File...** shows the hosts file as a list. **Add an entry** with an address (IPv4 or IPv6) and host names, edit or remove entries, then save. FormTools checks every line, keeps a backup before each save, and asks "Write as administrator?" when the file needs it.
- **Environment Variables...** lists variables per scope (for example This app and System), and lets you change them where the system allows it. Filter the list, add, change or remove a variable.

## On Android

None of these are available on Android; the app says so where you would use them.
