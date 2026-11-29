import email.parser
import hashlib
import importlib.metadata as md
import os
import re
import zipfile
from typing import Dict, FrozenSet, List, Optional, Set, Tuple

REQUIREMENTS = ("backend/requirements.txt", "backend/requirements_macos.txt")
BUILD_REQUIREMENTS = "backend/requirements_desktop.txt"
TARGETS = (
    {"sys_platform": "darwin", "platform_system": "Darwin", "os_name": "posix", "platform_machine": "arm64"},
    {"sys_platform": "darwin", "platform_system": "Darwin", "os_name": "posix", "platform_machine": "x86_64"},
    {"sys_platform": "linux", "platform_system": "Linux", "os_name": "posix", "platform_machine": "x86_64"},
    {"sys_platform": "win32", "platform_system": "Windows", "os_name": "nt", "platform_machine": "AMD64"},
)
PYTHON_TARGET = {"python_version": "3.12", "python_full_version": "3.12.0", "implementation_name": "cpython",
                 "platform_python_implementation": "CPython"}
LICENCE_NAME = re.compile(r"^(licen[cs]e|copying|notice|authors|copyright)", re.IGNORECASE)
LICENCE_DIR = re.compile(r"(^|/)licen[cs]es?/", re.IGNORECASE)
CODE_SUFFIXES = (".py", ".pyc", ".pyi", ".so", ".dylib", ".pyd", ".dll")
SOURCE_LABELS = ("homepage", "home", "source", "source code", "repository", "code")
NAME = re.compile(r"\s*([A-Za-z0-9._-]+)\s*(\[[^\]]*\])?\s*(==\s*([^\s;#,]+))?")

try:
    from packaging.requirements import InvalidRequirement, Requirement
except ImportError:
    Requirement = None


class Root:
    def __init__(self, pin: Optional[str], extras: FrozenSet[str]) -> None:
        self.pin, self.extras = pin, extras


class WheelDist:
    def __init__(self, path: str) -> None:
        with zipfile.ZipFile(path) as wheel:
            names = sorted(wheel.namelist())
            info = next(n for n in names if n.count("/") == 1 and n.endswith(".dist-info/METADATA"))
            self.metadata = email.parser.Parser().parsestr(wheel.read(info).decode("utf-8", "replace"))
            self.licence_files = _unique([(n, wheel.read(n).decode("utf-8", "replace")) for n in names if is_licence(n)])
        self.version = self.metadata["Version"]
        self.requires = self.metadata.get_all("Requires-Dist") or []


def norm(name: str) -> str:
    return re.sub(r"[-_.]+", "-", name).lower()


def is_licence(path: str) -> bool:
    text = path.replace("\\", "/")
    base = text.rsplit("/", 1)[-1]
    return not text.endswith(CODE_SUFFIXES) and not text.endswith("/") and bool(LICENCE_NAME.match(base) or LICENCE_DIR.search(text))


def _unique(files: List[Tuple[str, str]]) -> List[Tuple[str, str]]:
    seen: Set[str] = set()
    picked = []
    for name, body in files:
        digest = hashlib.sha256(body.encode()).hexdigest()
        if digest not in seen:
            seen.add(digest)
            picked.append((name, body))
    return picked


def _parse_line(line: str) -> Optional[Tuple[str, Root]]:
    text = line.split("#", 1)[0].strip()
    if not text or text.startswith("-"):
        return None
    match = NAME.match(text)
    if not match:
        return None
    extras = frozenset(e.strip().lower() for e in (match.group(2) or "").strip("[]").split(",") if e.strip())
    return norm(match.group(1)), Root(match.group(4), extras)


def read_roots(repo: str, files: Tuple[str, ...] = REQUIREMENTS) -> Dict[str, Root]:
    roots: Dict[str, Root] = {}
    for rel in files:
        with open(os.path.join(repo, rel), encoding="utf-8") as handle:
            for line in handle:
                parsed = _parse_line(line)
                if parsed:
                    roots[parsed[0]] = parsed[1]
    return roots


def _marker_holds(marker, extras: FrozenSet[str]) -> bool:
    return any(marker.evaluate({**PYTHON_TARGET, **target, "extra": extra}) for target in TARGETS for extra in (extras or {""}))


def wanted(requirement: str, extras: FrozenSet[str]) -> Optional[Tuple[str, FrozenSet[str]]]:
    if Requirement is not None:
        try:
            req = Requirement(requirement)
        except InvalidRequirement:
            return None
        if req.marker is not None and not _marker_holds(req.marker, extras):
            return None
        return norm(req.name), frozenset(e.lower() for e in req.extras)
    spec, _, marker = requirement.partition(";")
    named = re.findall(r"extra\s*==\s*['\"]([^'\"]+)['\"]", marker)
    if named and not extras.intersection(e.lower() for e in named):
        return None
    parsed = _parse_line(spec)
    return (parsed[0], parsed[1].extras) if parsed else None


def load(name: str, wheels: Dict[str, WheelDist]):
    try:
        return md.distribution(name)
    except md.PackageNotFoundError:
        return wheels.get(name)


def closure(roots: Dict[str, Root], wheels: Dict[str, WheelDist], missing: Optional[Set[str]] = None) -> Dict[str, object]:
    found: Dict[str, object] = {}
    asked: Dict[str, FrozenSet[str]] = {}
    queue = [(name, root.extras) for name, root in roots.items()]
    while queue:
        name, extras = queue.pop()
        if name in found and extras <= asked[name]:
            continue
        dist = load(name, wheels)
        if dist is None:
            if missing is not None:
                missing.add(name)
            continue
        asked[name] = asked.get(name, frozenset()) | extras
        found[name] = dist
        for requirement in dist.requires or []:
            dep = wanted(requirement, asked[name])
            if dep:
                queue.append(dep)
    return found


def read_wheels(folder: Optional[str]) -> Dict[str, WheelDist]:
    if not folder:
        return {}
    wheels = {}
    for base in sorted(os.listdir(folder)):
        if base.endswith(".whl"):
            dist = WheelDist(os.path.join(folder, base))
            wheels[norm(dist.metadata["Name"])] = dist
    return wheels


def licence_files(dist) -> List[Tuple[str, str]]:
    if isinstance(dist, WheelDist):
        return dist.licence_files
    picked = []
    for path in sorted(dist.files or [], key=str):
        if not is_licence(str(path)):
            continue
        try:
            picked.append((str(path).replace("\\", "/"), dist.locate_file(path).read_text(encoding="utf-8", errors="replace")))
        except OSError:
            continue
    return _unique(picked)


def licence_of(dist) -> str:
    meta = dist.metadata
    for value in (meta.get("License-Expression"), meta.get("License")):
        if value and len(value) < 120 and "\n" not in value.strip():
            return value.strip()
    classifiers = [c.rsplit("::", 1)[-1].strip() for c in meta.get_all("Classifier") or [] if c.startswith("License ::")]
    return ", ".join(classifiers) or "see the licence text"


def source_of(dist) -> str:
    meta = dist.metadata
    pairs = [(label.strip().lower(), url.strip()) for label, _, url in (u.partition(",") for u in meta.get_all("Project-URL") or [])]
    named = [url for label, url in pairs if label in SOURCE_LABELS]
    urls = named or [url for _label, url in pairs]
    return meta.get("Home-page") or (urls[0] if urls else f"https://pypi.org/project/{meta['Name']}/")
