import os
import struct
from pathlib import Path

from PIL import Image

HEAD = 14
EXIF_IFD = 0x8769
GPS_IFD = 0x8825
INTEROP_IFD = 0xA005


def blocks(exif: Image.Exif) -> bytes | None:
    kept = Image.Exif()
    for tag in (EXIF_IFD, GPS_IFD):
        if tag in exif:
            kept[tag] = dict(exif.get_ifd(tag))
    if INTEROP_IFD in kept.get(EXIF_IFD, {}):
        kept[EXIF_IFD][INTEROP_IFD] = exif.get_ifd(INTEROP_IFD)
    return kept.tobytes() if len(kept) else None


def directory(file, order: str, start: int) -> dict[int, bytes]:
    file.seek(start)
    count = struct.unpack(order + "H", file.read(2))[0]
    rows = [file.read(12) for _ in range(count)]
    return {struct.unpack(order + "H", row[:2])[0]: row for row in rows}


def attach(path: Path, data: bytes) -> None:
    exif = Image.Exif()
    exif.load(data)
    with open(path, "r+b") as file:
        head = file.read(8)
        order = "<" if head[:2] == b"II" else ">"
        own = directory(file, order, struct.unpack(order + "L", head[4:])[0])
        file.seek(0, os.SEEK_END)
        file.write(b"\x00" * (file.tell() % 2))
        start = file.tell()
        exif.endian = order
        file.write(exif.tobytes(start)[HEAD:])
        merged = {**directory(file, order, start), **own}
        start = file.seek(0, os.SEEK_END)
        file.write(struct.pack(order + "H", len(merged)) + b"".join(merged[tag] for tag in sorted(merged)) + bytes(4))
        file.seek(4)
        file.write(struct.pack(order + "L", start))
