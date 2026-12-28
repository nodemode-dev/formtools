# Remote Help

Let someone you know see your screen, and use it if you allow that too, or help them with theirs. Both computers run FormTools and are on the same network. Part of the [[User-Manual]].

**Only share with someone you know and reached yourself.** If somebody called you, wrote to you or showed you a message asking for this, stop: it is a scam. Nobody from a bank or a support line needs to see your screen.

## The formremote program

FormTools does not do this itself. A separate program, `formremote`, does it. The first time, press **Install** on the page: it is downloaded once and kept only if it matches the hash recorded in FormTools. "What it does on the network" on the page says exactly what it does. If the page says there is no build for your kind of computer yet, Remote Help cannot be used there.

## Share This Screen

1. Desktop, **Share This Screen...**
2. Read the warning and tick **I know this person, and I contacted them myself**, then press **Start Sharing**.
3. Read the **address** and the **code** to the person helping you, by phone or in the room. The code works once.
4. FormTools asks before each thing: seeing the screen, using the mouse and keyboard, receiving files. Choose **Allow Once** or **Deny**. A question nobody answers counts as Deny.

The page shows who is connected and what is allowed. **Take Back** ends one permission and keeps the rest. **Stop** ends everything at once; it is on the strip at the bottom of every page, on the notice that stays on your screen, and pressing Esc three times does the same. Closing FormTools ends it too.

A file the other person offers is asked about by name. If you allow it, it goes into your Downloads folder and is not opened. Like every question, it counts as Deny after a minute, and the dialog counts the seconds.

If the session ends before a file has arrived whole, nothing of it is kept. Only when the connection breaks does the part that came stay in Downloads, as a file that ends in `.part`, and FormTools says so: connect again and have the same file sent, and it goes on from there. Otherwise FormTools removes the part after the next session, or when it starts again.

## Help Someone

1. Desktop, **Help Someone...**
2. Type the address and the code they read to you, and press **Connect**.
3. When they allow it, their screen appears. **Fit** shows all of it, **Full Size** shows it pixel for pixel with scrolling. With more than one screen, pick which to see.
4. It is **View only** until they allow more. **Ask for Control** asks to use their mouse and keyboard. Then click the picture to start; Shift+Esc gives you your own keyboard back. Nothing is sent while the picture does not have the focus.
5. **Ask to Send Files**, then choose a file and press **Send File**. They are asked before it is saved.

## Limits

- In 0.19.0 there is no release of `formremote` to install yet, and the page says so. It needs a later FormTools that knows the program's hashes.
- Sharing a screen works only from Linux with X11. On Wayland, macOS and Windows `formremote` says that it cannot share.
- It works between computers on the same private network, not across the internet, and only while a person is at the shared computer.
- A screen larger than 8K (8192 x 4320 pixels) is shown smaller. If the other computer announces a larger picture anyway, Remote Help stops and says so.
- Agents and the Assistant cannot start it, answer its questions or stop it.
- Not available on Android; the app says so.
