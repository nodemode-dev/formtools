import os
import threading
import uuid
from contextlib import contextmanager
from pathlib import Path

_table = threading.Lock()
_held: dict[str, list] = {}


@contextmanager
def one_at_a_time(path: Path):
    key = os.path.realpath(path).casefold()
    with _table:
        entry = _held.setdefault(key, [threading.Lock(), 0])
        entry[1] += 1
    try:
        with entry[0]:
            yield
    finally:
        with _table:
            entry[1] -= 1
            if not entry[1]:
                del _held[key]


def temporary_beside(target: Path) -> Path:
    return target.with_name(f".formtools-{os.getpid()}-{uuid.uuid4().hex[:8]}.tmp")
