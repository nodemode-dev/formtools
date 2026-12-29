"""What formtools for Android leaves out (contract C5), in one place: the libraries no Android build carries and the
features that need the desktop itself. available() answers for a library or feature; the guard answers every route of a
feature that cannot run there with 501 and one plain sentence, so the window says it instead of failing."""
import importlib.util
import json
import os
from pathlib import Path

from starlette.requests import cookie_parser

from app.core import config, window_key

COOKIE = "formtools-window"
NO_ACCESS = "Android has not given formtools access to this device's files yet. Allow it with Browse, Allow Access."
SHARED_FOLDERS = ("Download", "DCIM", "Pictures", "Documents", "Movies", "Music")
_storage: tuple[bool, tuple[tuple[str, str, bool], ...]] = (False, ())


def set_storage(state: str) -> None:
    global _storage
    said = json.loads(state)
    volumes = tuple((str(one["path"]), str(one["name"]), bool(one["primary"])) for one in said["volumes"])
    _storage = (bool(said["access"]), volumes)


def access() -> bool:
    return _storage[0]


def app_files() -> Path:
    return Path.home() / "formtools"


def roots() -> list[dict]:
    held, volumes = _storage
    found = []
    if held:
        for path, name, primary in sorted(volumes, key=lambda one: not one[2]):
            found.append({"name": "Internal storage" if primary else name, "path": path})
            if primary:
                found.extend({"name": folder, "path": os.path.join(path, folder)} for folder in SHARED_FOLDERS if os.path.isdir(os.path.join(path, folder)))
    found.append({"name": "App files", "path": str(app_files())})
    return found


def is_root(path: Path) -> bool:
    real = os.path.realpath(path)
    return any(real == os.path.realpath(root) for root in [app_files(), *(one[0] for one in _storage[1])])


def locked(path: Path) -> bool:
    if access():
        return False
    tops = ["/storage", "/sdcard", *(one[0] for one in _storage[1])]
    return any(one == top or one.startswith(top + "/") for one in (os.path.normpath(path), os.path.realpath(path)) for top in tops)

FEATURES = {
    "terminal": "terminal tabs",
    "agents": "installing agent programs (the dock's Termux Agents tab starts the ones Termux has)",
    "claude": "Claude Code inside the window (the dock's Termux Agents tab starts it in Termux)",
    "desktop": "the hosts file and environment variables",
    "locks": "Who Has This Open",
    "exiftool": "ExifTool",
    "trash": "the system trash",
    "remote": "Remote Help",
}
LIBRARIES = {
    "xxhash": "XXH64 checksums",
    "blake3": "BLAKE3 checksums",
    "rawpy": "camera RAW pictures",
    "OpenEXR": "OpenEXR pictures",
    "psd_tools": "Photoshop layers",
    "libarchive": "7z, RAR and ISO archives",
}
ROUTES = (
    ("POST", "/api/terminal", "terminal"),
    ("POST", "/api/agents/install", "agents"),
    ("POST", "/api/agent/claude", "claude"),
    ("", "/api/hosts", "desktop"),
    ("", "/api/env", "desktop"),
    ("", "/api/files/locks", "locks"),
    ("POST", "/api/exif/fetch", "exiftool"),
    ("POST", "/api/files/trash", "trash"),
    ("", "/api/remote", "remote"),
)


def available(name: str) -> bool:
    if name in FEATURES:
        return not config.is_android()
    if name in LIBRARIES:
        try:
            return importlib.util.find_spec(name) is not None
        except (ImportError, ValueError):
            return False
    return True


def sentence(name: str) -> str:
    return config.not_on_android(FEATURES.get(name) or LIBRARIES.get(name) or name)


def refused(method: str, path: str) -> str | None:
    for want, prefix, name in ROUTES:
        if (not want or method == want) and (path == prefix or path.startswith(prefix + "/")):
            return sentence(name)
    return None


def keyed(scope) -> bool:
    path = str(scope.get("path", ""))
    if not path.startswith("/api/") or path == "/api/window/key":
        return True
    headers = {name.decode("latin-1").lower(): value.decode("latin-1") for name, value in scope.get("headers", [])}
    if window_key.valid(headers.get(window_key.HEADER)):
        return True
    return scope.get("method") in ("GET", "HEAD") and window_key.valid(cookie_parser(headers.get("cookie", "")).get(COOKIE))


class AndroidGuard:
    def __init__(self, app) -> None:
        self.app = app

    async def __call__(self, scope, receive, send) -> None:
        if scope["type"] == "http" and not keyed(scope):
            body = json.dumps({"ok": False, "error": window_key.REFUSED}).encode("utf-8")
            await send({"type": "http.response.start", "status": 403, "headers": [(b"content-type", b"application/json"), (b"content-length", str(len(body)).encode())]})
            await send({"type": "http.response.body", "body": body})
            return
        said = refused(str(scope.get("method", "")), str(scope.get("path", ""))) if scope["type"] == "http" else None
        if said is None:
            await self.app(scope, receive, send)
            return
        body = json.dumps({"ok": False, "error": said, "android": True}).encode("utf-8")
        await send({"type": "http.response.start", "status": 501, "headers": [(b"content-type", b"application/json"), (b"content-length", str(len(body)).encode())]})
        await send({"type": "http.response.body", "body": body})
