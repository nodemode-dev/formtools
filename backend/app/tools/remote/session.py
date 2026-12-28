import asyncio
import ipaddress
import itertools
import json
import logging
import math
import os
import queue
import re
import subprocess
import threading
import time
from pathlib import Path

from app.core import config
from app.core.errors import ApiError
from app.tools.remote import fetch, leftover

RIGHTS = ("view", "control", "files")
LIVE = ("starting", "waiting", "connected", "stopping")
LINE_LIMIT = 1024 * 1024
ASKS_AT_ONCE = 8
TRANSFERS_KEPT = 100
WINDOW_GRACE = 10.0
QUEUE_LIMIT = 1000
CODE = re.compile(r"\d{9}")
PRIVATE = tuple(ipaddress.ip_network(net) for net in ("10.0.0.0/8", "172.16.0.0/12", "192.168.0.0/16", "169.254.0.0/16", "127.0.0.0/8", "fc00::/7", "fe80::/10", "::1/128"))
WINDOW_URL = re.compile(r"ws://127\.0\.0\.1:\d{1,5}/[0-9a-f]{32,128}")

log = logging.getLogger("formtools.remote")


class Hub:
    def __init__(self) -> None:
        self.lock = threading.Lock()
        self.waiters: dict[asyncio.Event, asyncio.AbstractEventLoop] = {}

    def join(self) -> asyncio.Event:
        event = asyncio.Event()
        event.set()
        with self.lock:
            self.waiters[event] = asyncio.get_running_loop()
        return event

    def leave(self, event: asyncio.Event) -> None:
        with self.lock:
            self.waiters.pop(event, None)

    def count(self) -> int:
        with self.lock:
            return len(self.waiters)

    def changed(self) -> None:
        with self.lock:
            waiters = list(self.waiters.items())
        for event, loop in waiters:
            if not loop.is_closed():
                loop.call_soon_threadsafe(event.set)


hub = Hub()
_lock = threading.RLock()
_current: "Session | None" = None
_grace: threading.Timer | None = None
_told = itertools.count(time.time_ns() // 1_000_000)


def words(value, limit: int = 300) -> str:
    text = value if isinstance(value, str) else ""
    return " ".join("".join(c for c in text if c.isprintable()).split())[:limit]


def whole(value) -> int:
    return int(value) if isinstance(value, (int, float)) and not isinstance(value, bool) and math.isfinite(value) and value > 0 else 0


def number(value) -> int | None:
    return value if isinstance(value, int) and not isinstance(value, bool) else None


def downloads() -> Path:
    folder = Path.home() / "Downloads"
    return folder if folder.is_dir() else Path.home()


class Session:
    def __init__(self, role: str, program: Path, address: str = "", code: str = "", origin: str = "") -> None:
        self.role = role
        self.phase = "starting"
        self.addresses = [address] if address else []
        self.code = ""
        self.typed = code
        self.window = ""
        self.peer: dict | None = None
        self.rights: list[str] = []
        self.asks: list[dict] = []
        self.asked: list[str] = []
        self.transfers: list[dict] = []
        self.message = ""
        self.notice = ""
        self.notices = 0
        self.failed = False
        self.lost = False
        self.started = time.time()
        self.outbox: queue.Queue = queue.Queue()
        self.stopping = False
        args = [str(program), "share", "--lines"] if role == "share" else [str(program), "view", address, "--lines", *(("--origin", origin) if origin else ())]
        self.proc = subprocess.Popen(args, stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.PIPE, creationflags=fetch.NO_WINDOW, cwd=str(config.data_dir()))
        for name, work in (("read", self._read), ("write", self._write), ("errors", self._errors)):
            threading.Thread(target=work, name=f"formremote-{name}", daemon=True).start()

    @property
    def live(self) -> bool:
        return self.phase in LIVE

    def describe(self) -> dict:
        with _lock:
            return {
                "role": self.role,
                "phase": self.phase,
                "addresses": list(self.addresses),
                "code": self.code,
                "window": self.window,
                "peer": self.peer,
                "rights": list(self.rights),
                "asks": [{**item, "seconds": max(0, math.ceil(item["seconds"] - time.monotonic()))} for item in self.asks],
                "asked": list(self.asked),
                "transfers": [dict(item) for item in self.transfers],
                "message": self.message,
                "notice": self.notice,
                "notices": self.notices,
                "failed": self.failed,
                "started": self.started,
            }

    def send(self, line: dict) -> None:
        if self.outbox.qsize() < QUEUE_LIMIT:
            self.outbox.put(line)
        else:
            self.stop("The formremote program stopped answering.", failed=True)

    def _write(self) -> None:
        pipe = self.proc.stdin
        try:
            while (line := self.outbox.get()) is not None:
                pipe.write(json.dumps(line, ensure_ascii=False).encode("utf-8") + b"\n")
                pipe.flush()
        except (OSError, ValueError):
            pass
        try:
            pipe.close()
        except OSError:
            pass

    def _errors(self) -> None:
        for raw in self.proc.stderr:
            log.info("formremote: %s", words(raw.decode("utf-8", "replace"), 500))

    def _read(self) -> None:
        pipe = self.proc.stdout
        while True:
            try:
                raw = pipe.readline(LINE_LIMIT)
            except (OSError, ValueError):
                break
            if not raw:
                break
            if len(raw) >= LINE_LIMIT:
                self.stop("The formremote program sent more than it should.", failed=True)
                break
            try:
                event = json.loads(raw)
            except ValueError:
                continue
            if isinstance(event, dict) and isinstance(event.get("event"), str):
                try:
                    self.take(event)
                except Exception:
                    log.exception("a formremote event could not be used")
        self.outbox.put(None)
        try:
            code = self.proc.wait(timeout=5)
        except subprocess.TimeoutExpired:
            self.proc.kill()
            code = self.proc.wait()
        self._over(code)

    def _over(self, code: int) -> None:
        with _lock:
            self._clear()
            if not self.message:
                self.failed = code != 0
                self.message = f"The formremote program stopped by itself (code {code})." if self.failed else "Remote Help has ended."
                self.message += self._unfinished()
            if self.peer is not None and not self.lost:
                leftover.sweep()
            self.phase = "ended"
        log.info("remote help (%s) ended: %s", self.role, self.message)
        hub.changed()

    def _unfinished(self) -> str:
        row = next((item for item in self.transfers if item["state"] == "running" and not item["sending"]), None)
        return f" {row['name']} had not arrived whole, so nothing of it is kept." if row else ""

    def _clear(self) -> None:
        self.asks = []
        self.rights = []
        self.asked = []
        self.code = ""
        self.typed = ""
        self.window = ""

    def _note(self, text: str) -> None:
        if text:
            self.notice = text
            self.notices += 1

    def take(self, event: dict) -> None:
        kind = event["event"]
        with _lock:
            if self.stopping and kind not in ("file-saved", "file-begun"):
                return
            if kind == "code":
                self._code(event)
            elif kind == "tried":
                self._note(f"Somebody at {words(event.get('address'), 60)} tried to connect. {words(event.get('message'))}")
            elif kind == "connected":
                self.peer = {"name": words(event.get("name"), 64), "address": words(event.get("address"), 60)}
                self.phase = "connected"
                self.code = ""
                self.typed = ""
                if self.role == "view":
                    self.asked = ["view"]
            elif kind == "window" and self.role == "view":
                url = event.get("url")
                self.window = url if isinstance(url, str) and WINDOW_URL.fullmatch(url) else ""
            elif kind == "ask" and self.role == "share":
                self._ask(event)
            elif kind == "file-ask":
                self._ask_file(event)
            elif kind == "right" and event.get("right") in RIGHTS:
                self._right(event["right"], event.get("given") is True)
            elif kind == "file-begun":
                leftover.begun(event.get("path"), downloads())
            elif kind.startswith("file-"):
                self._file(kind[5:], event)
            elif kind == "error":
                self._note(words(event.get("message")))
            elif kind == "ended":
                self.message = words(event.get("message"), 900) or "Remote Help has ended."
                self.lost = event.get("reason") == "lost"
                if self.lost and leftover.waiting():
                    self.message += " If it is not sent again, formtools removes that part after the next session, or when it starts again."
                self.failed = event.get("reason") not in ("stopped", "notice", "escape", "other-side", "nobody")
                self._clear()
                self.phase = "stopping"
                self.stopping = True
                self.outbox.put(None)
            else:
                return
        hub.changed()

    def _code(self, event: dict) -> None:
        if self.role == "share":
            addresses = event.get("addresses")
            self.addresses = [words(item, 100) for item in addresses if isinstance(item, str)][:8] if isinstance(addresses, list) else []
            self.code = words(event.get("code"), 40)
            self.phase = "waiting"
        elif self.typed:
            self.send({"answer": "code", "code": self.typed})
            self.typed = ""
        else:
            self.stop(self.notice or "The other computer did not take the code.", failed=True)

    def _ask(self, event: dict) -> None:
        ident, right = number(event.get("id")), event.get("right")
        if ident is None or right not in RIGHTS:
            return
        self.asks = [item for item in self.asks if item["file"]]
        self.asks.insert(0, {
            "id": f"r{ident}",
            "right": right,
            "name": words(event.get("name"), 64),
            "address": words(event.get("address"), 60),
            "file": None,
            "seconds": time.monotonic() + whole(event.get("seconds")),
        })

    def _ask_file(self, event: dict) -> None:
        ident = number(event.get("id"))
        if ident is None:
            return
        if len(self.asks) >= ASKS_AT_ONCE:
            self.send({"answer": "refuse", "id": ident})
            return
        peer = self.peer or {"name": "", "address": ""}
        self.asks = [item for item in self.asks if item["id"] != f"f{ident}"]
        self.asks.append({
            "id": f"f{ident}",
            "right": "files",
            "name": peer["name"],
            "address": peer["address"],
            "file": {"name": words(event.get("name"), 255), "size": words(event.get("size_text"), 40), "program": event.get("can_run") is True, "folder": str(downloads())},
            "seconds": time.monotonic() + whole(event.get("seconds")),
        })

    def _right(self, right: str, given: bool) -> None:
        had = right in self.rights
        self.rights = [item for item in RIGHTS if (given if item == right else item in self.rights)]
        self.asks = [item for item in self.asks if item["right"] != right or (item["file"] and given)]
        self.asked = [item for item in self.asked if item != right]
        if self.role == "view" and not given:
            what = {"view": "see their screen", "control": "use their mouse and keyboard", "files": "send files"}[right]
            self._note(f"You may no longer {what}." if had else f"They did not allow you to {what}.")

    def _transfer(self, ident: int | None, name: str, sending: bool) -> dict:
        key = self.transfers[-1]["key"] + 1 if self.transfers else 1
        row = {"key": key, "id": ident, "name": name, "state": "running", "sending": sending, "done": 0, "total": 0, "path": "", "reason": ""}
        self.transfers = [*self.transfers, row][-TRANSFERS_KEPT:]
        return row

    def _file(self, state: str, event: dict) -> None:
        if state not in ("offered", "progress", "sent", "saved", "stopped"):
            return
        ident = number(event.get("id"))
        name = next((item["file"]["name"] for item in self.asks if item["id"] == f"f{ident}"), "")
        self.asks = [item for item in self.asks if item["id"] != f"f{ident}"]
        row =next((item for item in reversed(self.transfers) if item["id"] == ident and item["state"] == "running"), None)
        if row is None:
            row = self._transfer(ident, name, state in ("offered", "sent"))
        if state in ("sent", "saved", "stopped"):
            row["state"] = state
        row["name"] = words(event.get("name"), 255) or row["name"] or os.path.basename(words(event.get("path"), 4000))
        row["done"] = whole(event.get("done")) or row["done"]
        row["total"] = whole(event.get("size")) or row["total"]
        row["path"] = words(event.get("path"), 4000) or row["path"]
        row["reason"] = words(event.get("message")) if state == "stopped" else ""

    def answer(self, ident: str, allow: bool) -> None:
        with _lock:
            item = next((item for item in self.asks if item["id"] == ident), None)
            if item is None:
                raise ApiError(409, "That question is no longer open.")
            self.asks = [other for other in self.asks if other is not item]
            asked = int(ident[1:])
            if item["file"] is None:
                self.send({"answer": "allow" if allow else "deny", "id": asked})
            elif allow:
                self._transfer(asked, item["file"]["name"], False)
                self.send({"answer": "accept", "id": asked, "folder": item["file"]["folder"]})
            else:
                self.send({"answer": "refuse", "id": asked})
        hub.changed()

    def ask(self, right: str) -> None:
        with _lock:
            if self.role != "view" or self.phase != "connected":
                raise ApiError(409, "You are not connected to another computer.")
            if right in self.rights or right in self.asked:
                return
            if self.asked:
                raise ApiError(409, "They have not answered the last question yet.")
            self.asked.append(right)
            self.send({"answer": "ask", "right": right})
        hub.changed()

    def take_back(self, right: str) -> None:
        with _lock:
            if self.role != "share" or right not in self.rights:
                raise ApiError(409, "That is not allowed now, so there is nothing to take back.")
            self.send({"answer": "take", "right": right})

    def send_file(self, path: str) -> None:
        target = Path(path).expanduser()
        if not target.is_absolute() or not target.is_file():
            raise ApiError(400, "Give the full path of a file on this computer.")
        with _lock:
            if self.phase != "connected" or "files" not in self.rights:
                raise ApiError(409, "Sending files has not been allowed.")
            self.send({"answer": "send", "path": str(target)})

    def finish(self) -> None:
        for step in (None, self.proc.terminate, self.proc.kill):
            if step is not None:
                try:
                    step()
                except OSError:
                    pass
            try:
                self.proc.wait(timeout=2)
                return
            except subprocess.TimeoutExpired:
                continue

    def stop(self, reason: str, failed: bool = False) -> None:
        with _lock:
            if self.stopping or not self.live:
                return
            self.message = reason + self._unfinished()
            self.failed = failed
            self._clear()
            self.phase = "stopping"
            self.stopping = True
            self.outbox.put({"answer": "stop"})
            self.outbox.put(None)
        threading.Thread(target=self.finish, name="formremote-finish", daemon=True).start()
        hub.changed()


def clean_address(raw: str) -> str:
    text = raw.strip()
    host, port = text, ""
    if text.startswith("["):
        host, _, rest = text[1:].partition("]")
        port = rest[1:] if rest.startswith(":") else ("" if not rest else "x")
    elif text.count(":") == 1:
        host, _, port = text.partition(":")
    try:
        address = ipaddress.ip_address(host)
    except ValueError:
        raise ApiError(400, "Type the address exactly as the other computer shows it, such as 192.168.1.20:47821.")
    if not any(address in net for net in PRIVATE):
        raise ApiError(400, "That address is not on your own network. Remote Help works only between computers on the same network.")
    if port and not (port.isdigit() and 0 < int(port) < 65536):
        raise ApiError(400, "The number after the colon is not a port. Type the address exactly as the other computer shows it.")
    return text


def current() -> Session | None:
    return _current


def live() -> Session:
    session = _current
    if session is None or not session.live:
        raise ApiError(409, "Remote Help is not running.")
    return session


def begin(role: str, address: str = "", code: str = "", origin: str = "") -> None:
    global _current
    if role == "view":
        address = clean_address(address)
        code = re.sub(r"[\s-]", "", code)
        if not CODE.fullmatch(code):
            raise ApiError(400, "The code has nine digits. Type it as the other computer shows it.")
    with _lock:
        if _current is not None and _current.live:
            raise ApiError(409, "Remote Help is already running. Stop it first.")
        if fetch.STATE["fetching"]:
            raise ApiError(409, "The formremote program is still being installed.")
        program = fetch.checked()
        try:
            _current = Session(role, program, address, code, origin)
        except OSError as exc:
            raise ApiError(500, f"The formremote program could not start: {exc.strerror or exc}")
    log.info("remote help started as %s, process %s", role, _current.proc.pid)
    hub.changed()
    window_left()


def window_left() -> None:
    global _grace
    with _lock:
        if _grace is not None:
            _grace.cancel()
            _grace = None
        if hub.count() == 0 and _current is not None and _current.live:
            _grace = threading.Timer(WINDOW_GRACE, unattended)
            _grace.daemon = True
            _grace.start()


def unattended() -> None:
    if hub.count() == 0 and _current is not None:
        _current.stop("Remote Help ended because the formtools window was closed.")


def state() -> dict:
    program = fetch.status()
    with _lock:
        return {"at": next(_told), "program": program, "session": _current.describe() if _current else None}


def shutdown() -> None:
    session = _current
    if session is None or session.proc.poll() is not None:
        return
    session.stop("Remote Help ended because formtools closed.")
    session.finish()
