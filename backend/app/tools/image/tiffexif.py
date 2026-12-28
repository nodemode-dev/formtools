import os
import struct
from pathlib import Path

from PIL import Image, TiffImagePlugin

EXIF_IFD = 0x8769
GPS_IFD = 0x8825
INTEROP_IFD = 0xA005
BLOCKS = (EXIF_IFD, GPS_IFD)


class Text(str):
    def encode(self, *_) -> bytes:
        try:
            return str.encode(self, "latin-1")
        except UnicodeEncodeError:
            return str.encode(self, "utf-8")


def as_written(value):
    if isinstance(value, str):
        return Text(value)
    if isinstance(value, tuple):
        return tuple(as_written(item) for item in value)
    return value


def block(exif: Image.Exif, tag: int) -> dict:
    found = {key: as_written(value) for key, value in exif.get_ifd(tag).items()}
    if tag == EXIF_IFD and found.pop(INTEROP_IFD, None) is not None:
        inner = block(exif, INTEROP_IFD)
        if inner:
            found[INTEROP_IFD] = inner
    return found


def packed(exif: Image.Exif, only=None) -> bytes:
    kept = Image.Exif()
    kept.endian = exif.endian
    for tag, value in exif.items():
        if only is not None and tag not in only:
            continue
        if tag in BLOCKS:
            value = block(exif, tag)
            if not value:
                continue
        kept[tag] = as_written(value)
    return kept.tobytes() if len(kept) else b""


def attach(path: Path, data: bytes, tags=None) -> None:
    exif = Image.Exif()
    exif.load(data)
    wanted = {tag: block(exif, tag) if tag in BLOCKS else as_written(value) for tag, value in exif.items()}
    wanted.update({tag: as_written(value) for tag, value in (tags or {}).items()})
    with open(path, "r+b") as file:
        head = file.read(8)
        order = "<" if head[:2] == b"II" else ">"
        file.seek(struct.unpack(order + "L", head[4:])[0])
        rows = [file.read(12) for _ in range(struct.unpack(order + "H", file.read(2))[0])]
        following = file.read(4)
        own = {struct.unpack(order + "H", row[:2])[0] for row in rows}
        added = TiffImagePlugin.ImageFileDirectory_v2(head)
        for tag, value in wanted.items():
            if tag not in own:
                if tags and tag in tags:
                    added.tagtype[tag] = tags.tagtype[tag]
                added[tag] = value
        if not len(added):
            return
        start = file.seek(0, os.SEEK_END)
        start += start % 2
        written = added.tobytes(start)
        rows += [written[at : at + 12] for at in range(2, 2 + 12 * len(added), 12)]
        rows.sort(key=lambda row: struct.unpack(order + "H", row[:2])[0])
        written += b"\x00" * (len(written) % 2)
        file.seek(start)
        file.write(written + struct.pack(order + "H", len(rows)) + b"".join(rows) + following)
        file.seek(4)
        file.write(struct.pack(order + "L", start + len(written)))
