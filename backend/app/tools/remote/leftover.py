import json
import logging
import re
import threading
from pathlib import Path

from app.core import config

PART = re.compile(r"formremote-[0-9a-f]{16}\.part")
MOST = 100

log = logging.getLogger("formtools.remote.leftover")
_lock = threading.Lock()


def _list() -> Path:
    return config.data_dir() / "remote-unfinished.json"


def _read() -> list[Path]:
    try:
        found = json.loads(_list().read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return []
    paths = [Path(item) for item in found if isinstance(item, str)] if isinstance(found, list) else []
    return [path for path in paths if path.is_absolute() and PART.fullmatch(path.name)]


def _write(paths: list[Path]) -> None:
    if paths:
        _list().write_text(json.dumps([str(path) for path in paths]), encoding="utf-8")
    else:
        _list().unlink(missing_ok=True)


def begun(part, folder: Path) -> None:
    path = Path(part) if isinstance(part, str) else None
    if path is None or not PART.fullmatch(path.name) or path.parent != folder.resolve():
        log.warning("formremote named an unfinished file outside the chosen folder")
        return
    with _lock:
        _write([*(item for item in _read() if item != path), path][-MOST:])


def waiting() -> bool:
    with _lock:
        return any(path.is_file() for path in _read())


def sweep() -> None:
    with _lock:
        stuck = []
        for path in _read():
            try:
                path.unlink()
                log.info("removed an unfinished file of Remote Help")
            except FileNotFoundError:
                pass
            except OSError as exc:
                log.warning("an unfinished file of Remote Help could not be removed: %s", exc.strerror)
                stuck.append(path)
        _write(stuck)
