import hashlib
import hmac
import json
import logging
import os
import platform
import shutil
import subprocess
import sys
import tarfile
import tempfile
import threading
import urllib.request
from pathlib import Path

from app.core import config, jobs
from app.core.errors import ApiError
from app.tools.remote import record

SOURCE = "https://github.com/nodemode-dev/formai-binaries/releases/download"
DOCUMENTS = ("LICENSE", "NOTICE.md", "THIRD-PARTY-NOTICES.txt")
LIMIT_DOWNLOAD = 120 * 1024 * 1024
LIMIT_FILE = 200 * 1024 * 1024
NO_BUILD = "There is no build of the formremote program for this kind of computer yet, so Remote Help cannot be installed here."

NO_WINDOW = getattr(subprocess, "CREATE_NO_WINDOW", 0) if os.name == "nt" else 0

log = logging.getLogger("formtools.remote.fetch")

_abilities: dict[tuple, dict] = {}

STATE: dict = {"fetching": False, "error": None, "job": None}
_state_lock = threading.Lock()


def triple() -> str:
    arch = "aarch64" if platform.machine().lower() in ("arm64", "aarch64") else "x86_64"
    if sys.platform == "darwin":
        return f"{arch}-apple-darwin"
    if os.name == "nt":
        return f"{arch}-pc-windows-msvc"
    return f"{arch}-unknown-linux-gnu"


def recorded() -> bool:
    return bool(record.ARCHIVES.get(triple()) and record.FILES.get(triple()))


def folder() -> Path:
    return config.data_dir() / "formtools-binaries" / f"formremote-{record.RELEASE}"


def archive_name() -> str:
    return f"formremote-{record.RELEASE}-{triple()}"


def url() -> str:
    base = os.environ.get("FORMTOOLS_FORMREMOTE_RELEASE", "").strip() or f"{SOURCE}/formremote-{record.RELEASE}"
    return f"{base.rstrip('/')}/{archive_name()}.tar.gz"


def digest_of(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for block in iter(lambda: handle.read(1 << 20), b""):
            digest.update(block)
    return digest.hexdigest()


def same(one: str, other: str) -> bool:
    return hmac.compare_digest(one.lower().encode("ascii"), other.lower().encode("ascii"))


def installed() -> Path | None:
    files = record.FILES.get(triple())
    if not files:
        return None
    program = folder() / files[0][0]
    return program if program.is_file() else None


def find() -> tuple[Path | None, str | None]:
    override = os.environ.get("FORMTOOLS_FORMREMOTE", "").strip()
    if override:
        path = Path(override).expanduser()
        return (path, "env") if path.is_absolute() and path.is_file() else (None, None)
    path = installed()
    return (path, "fetched") if path else (None, None)


def checked() -> Path:
    path, source = find()
    if path is None:
        raise ApiError(503, "The formremote program is not installed. Install it on the Remote Help page first.")
    if source == "fetched":
        for name, digest in record.FILES[triple()]:
            target = folder() / name
            if not target.is_file() or not same(digest_of(target), digest):
                raise ApiError(503, "The formremote program does not match its record any more, so formtools will not start it. Install it again.")
    return path


def download(target: Path, job: jobs.Job) -> str:
    request = urllib.request.Request(url(), headers={"User-Agent": "formtools"})
    digest = hashlib.sha256()
    got = 0
    with urllib.request.urlopen(request, timeout=60) as response, target.open("wb") as out:
        length = response.headers.get("Content-Length") or ""
        size = int(length) if length.isdigit() else 0
        job.step(done=0, total=size)
        while block := response.read(1 << 18):
            job.check()
            got += len(block)
            if got > LIMIT_DOWNLOAD:
                raise ValueError("the download is larger than it should be, so nothing was installed")
            digest.update(block)
            out.write(block)
            job.step(done=min(got, size) if size else got)
    return digest.hexdigest()


def take(bundle: tarfile.TarFile, name: str, target: Path) -> bool:
    try:
        member = bundle.getmember(f"{archive_name()}/{name}")
    except KeyError:
        return False
    if not member.isreg() or member.size > LIMIT_FILE:
        raise ValueError(f"{name} in the download is not a plain file of the right size, so nothing was installed")
    source = bundle.extractfile(member)
    if source is None:
        return False
    target.parent.mkdir(parents=True, exist_ok=True)
    with source, target.open("wb") as out:
        shutil.copyfileobj(source, out, 1 << 20)
    return True


def install(archive: Path, got: str) -> Path:
    if not same(got, record.ARCHIVES[triple()]):
        raise ValueError("the download does not match its pinned hash, so nothing was installed")
    where = folder()
    where.parent.mkdir(parents=True, exist_ok=True)
    scratch = Path(tempfile.mkdtemp(prefix=".formremote-", dir=where.parent))
    try:
        staged = scratch / "staged"
        with tarfile.open(archive, "r:gz") as bundle:
            for name, digest in record.FILES[triple()]:
                if not take(bundle, name, staged / name) or not same(digest_of(staged / name), digest):
                    raise ValueError(f"{name} does not match the record, so nothing was installed")
                (staged / name).chmod(0o755)
            for name in DOCUMENTS:
                take(bundle, name, staged / name)
        if where.exists():
            os.replace(where, scratch / "old")
        os.replace(staged, where)
    finally:
        shutil.rmtree(scratch, ignore_errors=True)
    return checked()


def work(job: jobs.Job) -> dict:
    try:
        with tempfile.TemporaryDirectory(prefix="formtools-formremote-") as scratch:
            archive = Path(scratch) / "formremote.tar.gz"
            job.step(done=0, current=f"Downloading formremote {record.RELEASE}")
            got = download(archive, job)
            job.check()
            job.step(done=job.done, current="Checking the download")
            path = install(archive, got)
        log.info("formremote %s placed in %s", record.RELEASE, path.parent)
        return {"path": str(path), "version": record.RELEASE}
    except jobs.Cancelled:
        raise
    except Exception as exc:
        said = exc.message if isinstance(exc, ApiError) else str(exc)
        STATE["error"] = f"formremote {record.RELEASE} could not be installed: {said}"
        log.warning("%s", STATE["error"])
        raise ApiError(502, said)
    finally:
        STATE["fetching"] = False


def start() -> dict:
    if not recorded():
        raise ApiError(503, NO_BUILD)
    with _state_lock:
        if STATE["fetching"] and STATE["job"] is not None:
            try:
                return jobs.get(STATE["job"]).to_dict()
            except ApiError:
                pass
        STATE["fetching"] = True
        STATE["error"] = None
        job = jobs.start("formremote-fetch", f"Installing formremote {record.RELEASE}", 0, work)
        STATE["job"] = job.id
    return job.to_dict()


def abilities(path: Path) -> dict:
    try:
        stamp = (str(path), path.stat().st_mtime_ns)
        if stamp not in _abilities:
            said = subprocess.run([str(checked()), "check"], capture_output=True, timeout=10, stdin=subprocess.DEVNULL, creationflags=NO_WINDOW)
            _abilities[stamp] = json.loads(said.stdout)
        found = _abilities[stamp]
        parts = {name: found[name] for name in ("share", "control", "files", "view")}
        return {name: "" if part["can"] else str(part.get("message") or "This computer cannot do this.")[:300] for name, part in parts.items()}
    except (ApiError, OSError, ValueError, KeyError, TypeError, subprocess.TimeoutExpired):
        return {}


def status() -> dict:
    path, source = find()
    return {
        "installed": path is not None,
        "path": str(path) if path else None,
        "source": source,
        "version": record.RELEASE,
        "available": recorded(),
        "fetching": bool(STATE["fetching"]),
        "error": STATE["error"] or (None if path or recorded() else NO_BUILD),
        "from": url(),
        "cannot": abilities(path) if path and not STATE["fetching"] else {},
    }
