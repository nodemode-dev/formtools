import glob
import json
import os
import subprocess
import tomllib
from typing import Dict, List, Optional, Tuple

LICENCE_PREFIXES = ("LICENSE", "LICENCE", "COPYING", "NOTICE", "COPYRIGHT", "UNLICENSE", "AUTHORS")
Crate = Tuple[str, str]
VENDORED = os.path.join(os.path.dirname(os.path.abspath(__file__)), "licence_texts", "crate")
SOURCE_FILE = "SOURCE.txt"


def root_crate(tauri_dir: str) -> str:
    with open(os.path.join(tauri_dir, "Cargo.toml"), "rb") as handle:
        return tomllib.load(handle)["package"]["name"]


def locked_crates(tauri_dir: str) -> List[Crate]:
    with open(os.path.join(tauri_dir, "Cargo.lock"), "rb") as handle:
        packages = tomllib.load(handle)["package"]
    versions: Dict[str, List[str]] = {}
    for package in packages:
        versions.setdefault(package["name"], []).append(package["version"])
    by_key = {(p["name"], p["version"]): p for p in packages}
    name = root_crate(tauri_dir)
    root = next(p for p in packages if p["name"] == name and "source" not in p)
    seen, queue = set(), [(root["name"], root["version"])]
    while queue:
        key = queue.pop()
        for spec in by_key[key].get("dependencies", []):
            dep = _dependency(spec, versions)
            if dep not in seen:
                seen.add(dep)
                queue.append(dep)
    return sorted(crate for crate in seen if "source" in by_key[crate])


def _dependency(spec: str, versions: Dict[str, List[str]]) -> Crate:
    parts = spec.split(" ")
    if len(parts) >= 2:
        return parts[0], parts[1]
    return parts[0], versions[parts[0]][0]


def cargo_metadata(tauri_dir: str, offline: bool) -> Dict[Crate, dict]:
    cargo = os.environ.get("CARGO", "cargo")
    command = [cargo, "metadata", "--format-version", "1", "--locked"] + (["--offline"] if offline else [])
    try:
        done = subprocess.run(command, cwd=tauri_dir, capture_output=True, text=True, check=True, timeout=900)
    except (OSError, subprocess.SubprocessError):
        return {}
    return {(p["name"], p["version"]): p for p in json.loads(done.stdout)["packages"]}


def _registry_manifest(crate: Crate) -> Optional[str]:
    home = os.environ.get("CARGO_HOME", os.path.join(os.path.expanduser("~"), ".cargo"))
    found = sorted(glob.glob(os.path.join(home, "registry", "src", "*", f"{crate[0]}-{crate[1]}", "Cargo.toml")))
    return found[0] if found else None


def _from_manifest(path: str) -> dict:
    with open(path, "rb") as handle:
        package = tomllib.load(handle).get("package", {})
    return {"license": package.get("license"), "license_file": package.get("license-file"),
            "repository": package.get("repository"), "manifest_path": path}


def describe(crate: Crate, metadata: Dict[Crate, dict]) -> dict:
    meta = metadata.get(crate)
    if meta is None:
        manifest = _registry_manifest(crate)
        meta = _from_manifest(manifest) if manifest else {}
    folder = os.path.dirname(meta["manifest_path"]) if meta.get("manifest_path") else None
    files = _licence_files(folder, meta.get("license_file")) if folder and os.path.isdir(folder) else []
    state = "files" if files else ("no-files" if folder and os.path.isdir(folder) else "missing")
    vendored = vendored_texts(crate) if state == "no-files" else None
    return {
        "licence": meta.get("license") or ("see licence file" if meta.get("license_file") else "unknown here"),
        "source": meta.get("repository") or f"https://crates.io/crates/{crate[0]}/{crate[1]}",
        "files": vendored["files"] if vendored else files,
        "state": "vendored" if vendored else state,
        "origin": vendored["origin"] if vendored else "",
    }


def vendored_folder(crate: Crate) -> str:
    return os.path.join(VENDORED, f"{crate[0]}-{crate[1]}")


def vendored_texts(crate: Crate) -> Optional[dict]:
    """Licence texts kept in setup/licence_texts for a crate whose published copy carries none.

    Each folder holds the upstream files (or a text reconstructed from the SPDX licence list) and a
    SOURCE.txt saying where they came from; the files are returned without SOURCE.txt, with a one
    line summary of it as the origin.
    """
    folder = vendored_folder(crate)
    source = os.path.join(folder, SOURCE_FILE)
    if not os.path.isfile(source):
        return None
    files = _read_files(folder, sorted(name for name in os.listdir(folder) if name != SOURCE_FILE
                                       and os.path.isfile(os.path.join(folder, name))))
    if not files:
        return None
    with open(source, encoding="utf-8") as handle:
        origin = describe_origin(handle.read(), [name for name, _body in files])
    return {"files": files, "origin": origin}


def _field(text: str, key: str) -> str:
    for line in text.splitlines():
        if line.startswith(f"{key}: "):
            return line.split(": ", 1)[1].strip()
    return ""


def describe_origin(source: str, names: List[str]) -> str:
    listed = ", ".join(names)
    if source.lower().startswith("reconstructed"):
        spdx = _field(source, "Declared licence") or "declared"
        standard = _field(source, "Standard text") or "the SPDX licence list"
        holders = _field(source, "Copyright holders named in the metadata")
        held = f", with the copyright holders from its Cargo.toml ({holders})" if holders else ""
        return (f"No licence file exists upstream either, so the {listed} text below is reconstructed from the SPDX "
                f"{spdx} text in {standard}{held}.")
    repository = _field(source, "Repository")
    refs = " and ".join(line.split(": ", 1)[1].strip() for line in source.splitlines() if line.startswith("Ref: "))
    folder = _field(source, "Package folder in the repository")
    where = f" (package folder {folder})" if folder else ""
    noun = "texts" if len(names) > 1 else "text"
    return f"The {listed} {noun} below {'are' if len(names) > 1 else 'is'} upstream, from {repository} at {refs}{where}."


def _licence_files(folder: str, named: Optional[str]) -> List[Tuple[str, str]]:
    names = sorted(name for name in os.listdir(folder) if name.upper().startswith(LICENCE_PREFIXES)
                   and os.path.isfile(os.path.join(folder, name)))
    if named and named not in names and os.path.isfile(os.path.join(folder, named)):
        names.append(named)
    return _read_files(folder, names)


def _read_files(folder: str, names: List[str]) -> List[Tuple[str, str]]:
    files = []
    for name in names:
        with open(os.path.join(folder, name), "r", encoding="utf-8", errors="replace") as handle:
            files.append((name, handle.read()))
    return files
