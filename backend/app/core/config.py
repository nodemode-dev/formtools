import os
import sys
from pathlib import Path

from app import __version__

APP_NAME = "formtools"
VERSION = __version__
FRONTEND_PORT = 5360
BACKEND_PORT = 8360
BACKEND_DIR = Path(__file__).resolve().parents[2]
REPO_DIR = BACKEND_DIR.parent


def os_name() -> str:
    if sys.platform == "darwin":
        return "macos"
    if sys.platform.startswith("win"):
        return "windows"
    return "linux"


def frozen() -> bool:
    return bool(getattr(sys, "frozen", False))


def is_android() -> bool:
    return os.environ.get("FORMTOOLS_PLATFORM") == "android" or hasattr(sys, "getandroidapilevel")


def not_on_android(what: str) -> str:
    return f"Not available in formtools for Android: {what}. Use formtools on a computer for it."


def resource_dir() -> Path:
    return Path(getattr(sys, "_MEIPASS", BACKEND_DIR))


NOTICES_NAME = "THIRD-PARTY-NOTICES.txt"


def notices_path() -> Path:
    raw = os.environ.get("FORMTOOLS_NOTICES", "").strip()
    if raw:
        return Path(raw)
    return (resource_dir() if frozen() else REPO_DIR) / NOTICES_NAME


def engine_port() -> int:
    raw = os.environ.get("FORMTOOLS_PORT", "").strip()
    if not raw:
        return BACKEND_PORT
    try:
        port = int(raw)
    except ValueError:
        return BACKEND_PORT
    return port if 0 <= port <= 65535 else BACKEND_PORT


def platform_data_dir() -> Path:
    home = Path.home()
    if sys.platform == "darwin":
        return home / "Library" / "Application Support" / APP_NAME
    if sys.platform.startswith("win"):
        return Path(os.environ.get("APPDATA") or home / "AppData" / "Roaming") / APP_NAME
    base = Path(os.environ.get("XDG_DATA_HOME") or ".")
    return (base if base.is_absolute() else home / ".local" / "share") / APP_NAME


def data_dir() -> Path:
    raw = os.environ.get("FORMTOOLS_DATA_DIR", "").strip()
    folder = Path(raw).expanduser() if raw else platform_data_dir()
    folder.mkdir(parents=True, exist_ok=True)
    return folder


def cache_dir(*parts: str) -> Path:
    folder = data_dir().joinpath("cache", *parts)
    folder.mkdir(parents=True, exist_ok=True)
    return folder


def dist_dir() -> Path | None:
    raw = os.environ.get("FORMTOOLS_DIST", "").strip()
    if raw:
        candidates = [Path(raw).expanduser()]
    elif frozen():
        candidates = [resource_dir() / "ui"]
    else:
        candidates = [REPO_DIR / "frontend" / "dist"]
    for folder in candidates:
        if (folder / "index.html").is_file():
            return folder
    return None
