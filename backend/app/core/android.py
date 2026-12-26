"""What formtools for Android leaves out (contract C5), in one place: the libraries no Android build carries and the
features that need the desktop itself. available() answers for a library or feature; the guard answers every route of a
feature that cannot run there with 501 and one plain sentence, so the window says it instead of failing."""
import importlib.util
import json

from app.core import config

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


class AndroidGuard:
    def __init__(self, app) -> None:
        self.app = app

    async def __call__(self, scope, receive, send) -> None:
        said = refused(str(scope.get("method", "")), str(scope.get("path", ""))) if scope["type"] == "http" else None
        if said is None:
            await self.app(scope, receive, send)
            return
        body = json.dumps({"ok": False, "error": said, "android": True}).encode("utf-8")
        await send({"type": "http.response.start", "status": 501, "headers": [(b"content-type", b"application/json"), (b"content-length", str(len(body)).encode())]})
        await send({"type": "http.response.body", "body": body})
