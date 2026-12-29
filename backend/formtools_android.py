"""The engine inside formtools for Android: Chaquopy imports this module and Engine.kt calls start().

The same FastAPI service as the desktop, served on a free port of 127.0.0.1 for the app's WebView. start() answers the
address and the window key on two lines; nothing is printed. The only programs it runs are FFmpeg and ffprobe, which ship
inside the APK and are started from the app's native library folder.
"""

import logging
import os
import socket
import threading
import time
from pathlib import Path

START_LIMIT = 120.0
_HELD: dict = {}


def _free_port() -> int:
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as probe:
        probe.bind(("127.0.0.1", 0))
        return probe.getsockname()[1]


def _environment(home: str, native: str, here: Path) -> Path:
    data = Path(home) / "formtools"
    os.environ["HOME"] = home
    os.environ["FORMTOOLS_DATA_DIR"] = str(data)
    os.environ["FORMTOOLS_PLATFORM"] = "android"
    os.environ["FORMTOOLS_WINDOW_KEY_STDOUT"] = "1"
    os.environ["FORMTOOLS_AGENT_DIR"] = str(data / "Agent")
    os.environ.setdefault("TMPDIR", str(Path(home) / "tmp"))
    Path(os.environ["TMPDIR"]).mkdir(parents=True, exist_ok=True)
    if native and os.path.isdir(native):
        os.environ["FORMTOOLS_NATIVE_DIR"] = native
    dist = here / "formtools_dist"
    if (dist / "index.html").is_file():
        os.environ["FORMTOOLS_DIST"] = str(dist)
    notices = here / "formtools_res" / "THIRD-PARTY-NOTICES.txt"
    if notices.is_file():
        os.environ["FORMTOOLS_NOTICES"] = str(notices)
    return data


def start(home: str, secret_key=None, native: str = "") -> str:
    """secret_key: the data key FormSecretKey.load unwrapped with the Android Keystore. It stays in this process; it is
    never put in os.environ or handed to another program."""
    if _HELD.get("address"):
        return _HELD["address"]
    if secret_key is None:
        raise RuntimeError("the app gave the engine no data key from the Android Keystore, so saved keys cannot be opened")
    here = Path(__file__).resolve().parent
    port = _free_port()
    data = _environment(home, native, here)
    data.mkdir(parents=True, exist_ok=True)
    (data / "Inbox").mkdir(exist_ok=True)

    import uvicorn

    from app.core import android, runtime, window_key
    from app.services import keys

    if _HELD.get("storage"):
        android.set_storage(_HELD["storage"])
    keys.start(android_key=bytes(secret_key))
    runtime.start_logging(data)
    log = logging.getLogger("formtools")
    from app.main import app

    server = uvicorn.Server(uvicorn.Config(app, host="127.0.0.1", port=port, loop="asyncio", http="h11", ws="wsproto",
                                           lifespan="on", log_level="info", access_log=False))
    failure: list[BaseException] = []

    def serve() -> None:
        try:
            server.run()
        except BaseException as err:
            failure.append(err)
            log.exception("the engine stopped on an error")

    thread = threading.Thread(target=serve, name="formtools-engine", daemon=True)
    thread.start()
    deadline = time.monotonic() + START_LIMIT
    while not server.started:
        if failure or not thread.is_alive():
            raise RuntimeError(f"the engine stopped before it served: {failure[0] if failure else 'no reason given'}")
        if time.monotonic() > deadline:
            server.should_exit = True
            raise RuntimeError(f"the engine did not start within {int(START_LIMIT)} seconds")
        time.sleep(0.05)
    log.info("android engine serving on 127.0.0.1:%s with data in %s", port, data)
    _HELD.update(server=server, thread=thread, address=f"http://127.0.0.1:{port}\n{window_key.KEY}")
    return _HELD["address"]


def storage(state: str) -> None:
    """state: JSON with "access" and the mounted "volumes" (path, name, primary), which Python cannot list on Android.
    Engine.kt calls this before start() and again on each change."""
    _HELD["storage"] = state
    if _HELD.get("address"):
        from app.core import android

        android.set_storage(state)


def stop() -> None:
    server = _HELD.get("server")
    if server is not None:
        server.should_exit = True


def wait() -> None:
    thread = _HELD.get("thread")
    if thread is not None:
        thread.join()
    _HELD.pop("address", None)
