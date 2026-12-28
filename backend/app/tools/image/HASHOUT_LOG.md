# image tool HASHOUT_LOG

Decisions, reasons and anything left out, newest first. Code carries no comments; the context lives here.

## 0.18.2 (2026-12-25): one place writes EXIF, and text keeps its accents (`tiffexif.py` :: `Text`, `packed`, `attach`; `transform.py` :: `carried_exif`)

- Pillow writes every EXIF string as ASCII, so `Jörg` and the copyright sign became question marks in each turned, edited or converted picture, the original included when it was turned. It reads the bytes as Latin-1, so `Text` hands the same bytes back; text that has other characters goes out as UTF-8. `Text` is a `str` whose `encode` ignores Pillow's codec: the tag type is guessed from the value, and bytes would have changed it.
- `packed` replaces `exif.tobytes()` for all formats. It builds a classic block, also from a BigTIFF, with the EXIF, GPS and interoperability parts.
- Turning, editing and batch had two ways to put EXIF into a TIFF. `attach` is the one that is left: it takes the block and, for a turn, the file's own tags with their types. `carried_exif` is what an edited or converted picture keeps, for the editor and the batch tool alike; it leaves out `TIFF_STORAGE` and Photoshop's layers. These replace `STALE_TAGS`, `tiffexif.blocks` and `add_tiff_tags` in the entries below.
- Checked with Pillow 12.3.0 and 11.0.0: a JPEG, three TIFF kinds, a PNG and a WebP tagged by ExifTool, and a BigTIFF tagged by Pillow, turned, edited and converted to four formats: text, date, exposure, place and interoperability index equal to the source's. Fifteen TIFF kinds turned with equal pixels; all but the 16-bit and the layered one, which are refused, cropped, resized and converted over themselves.
- Left out: XMP that sits inside a JPEG, PNG or WebP is kept by a turn but not by the editor or the batch tool, as before.

## 0.18.2 (2026-12-25): one change to a picture at a time (`inplace.py` new; `transform.py` :: `run`, `turn`; `edit.py` :: `run`, `save`)

- Every turn of a file used one temporary name (the process id was all that told them apart) and nothing made the second turn wait for the first, so two quick ones shared a half-written file: a lost turn, an error, or a file that no longer opened. The temporary name now has a random part and no longer repeats the picture's name, which could push a long name over the 255-byte limit.
- `one_at_a_time` holds a lock for each real path, kept only while someone uses it. The whole read and write is inside, for turns and edits alike, so two edits also no longer pick the same "edited" name. Another picture never waits.
- Checked: five turns at once on one 1600 by 1200 PNG or JPEG, sixteen rounds, all kept; the code before failed eight of the sixteen. On Windows (not run) a replace can still be refused while another program has the picture open.

## 0.18.2 (2026-12-25): a turned TIFF keeps its EXIF and GPS blocks (`tiffexif.py` :: `blocks`; `transform.py` :: `still`)

- `TIFF_STRUCTURE` leaves out the two pointers, rightly, since libtiff cannot write them, so every turn dropped the date taken, exposure and place from the only copy. `still` now reads the blocks before the load and puts them back with `tiffexif.attach`.

## 0.18.2 (2026-12-25): a TIFF with an orientation tag is turned once (`decode.py` :: `from_pillow`; `info.py` :: `pillow_info`; batch `service.py` :: `source_size`)

- Pillow turns a TIFF itself while it loads, drops the tag then, and gives the turned size as soon as the file is open. formtools read the tag before loading and turned the picture again, so tag 6 was shown and saved upside down. The tag is now read after `load()`, and the two size readers leave a TIFF's size as it is.
- Checked: all eight tags, raw and LZW TIFF against the same PNG, with Pillow 12.3.0 and 11.0.0. Thumbnails already in the cache stay as they were until the file changes. The duplicates list (`utilities/dupes.py` :: `difference_hash`) gives such a TIFF's size the same way.

## 0.18.2 (2026-12-25): replacing the original never flattens it (`info.py` :: `lost_when_flattened`, `pictures_in`, `avif_depth`; `edit.py` :: `check_destination`)

- `decode.render` gives one 8-bit frame, so writing it over an animation, a multi-page file or a 16-bit picture lost the rest of the only copy. The save is refused with 415 and the reason; a new file may still be flattened, which is what was asked for. Batch uses the same test (its log).
- A JPEG that Pillow calls MPO counts its pictures without the ones marked Large Thumbnail: many cameras add such a preview, and refusing those would stop ordinary photos. Stereo pairs, depth and gain maps count.
- `avif_depth` reads the `av1C` box, since Pillow gives 10 and 12-bit AVIF as 8-bit; the information panel now shows the true depth. A file whose later pages cannot be read counts as holding more.
- A TIFF with Photoshop layers (tag 37724 with a layer block) counts as well. Turning such a file keeps the layers but does not turn them, as before.
- Left out: Ultra HDR JPEGs, which Pillow gives as plain JPEGs, still lose their gain map when replaced.

## 0.18.2 (2026-12-25): TIFF files from the editor open again and keep their camera data (`edit.py` :: `carried_exif`, `source_details`, `write`; `tiffexif.py` new)

- Pillow's `getexif()` on a TIFF is the whole first directory, so the old picture's width, strips and bit depth were written over the new one's. `STALE_TAGS` is `transform.TIFF_STRUCTURE` plus the tags that only fit the old pixels (inks, JPEG tables, sample ranges, Photoshop's layers, 37724). It applies to every source, because some phones write the width into a JPEG's EXIF.
- The EXIF becomes bytes while the source is open: Pillow reads a TIFF's sub-blocks only when asked, which failed once the file was closed. A BigTIFF source is written as a classic block.
- libtiff through Pillow cannot write an EXIF block into a compressed TIFF. `tiffexif.attach` appends the blocks and a new first directory after the save; what libtiff wrote wins over the carried tags. The other way was an uncompressed file. IPTC is taken as raw bytes, since Photoshop stores it under the LONG type and Pillow then keeps one number of it.
- Checked with Pillow 12.3.0 and 11.0.0 (Android's): fourteen TIFF kinds and a camera JPEG, PNG and WebP to TIFF, JPEG, WebP and PNG, read back by Pillow, FFmpeg and ExifTool.
- Left out: files broken by earlier versions cannot be repaired. EXIF over 64 KB does not fit in a JPEG, which is then saved without it.

## 0.18.2 (2026-12-25): cursors are pictures (`decode.py` :: `open_picture`, `cursor_as_icon`, `colour_pfm` new; `info.py` :: `pillow_info`; `libs.py` :: `PILLOW_ENGINE`)

- The desktop app offers to open `.cur` files, but the engine did not decode them, and Find broken files listed the ones that hold a PNG as damaged. A cursor is an icon file with another type number and the hotspot where an icon keeps its colour depth, so it is read by Pillow's icon reader from a copy in memory with those fields put right. Pillow's own cursor reader takes neither PNG entries nor the mask of a colour cursor.
- Two more kinds of sound file were listed as broken: colour PFM (Pillow reads the grey one) and DDS variants Pillow does not know, which also answered 500 in the viewer. Both now say they are not supported by this build. On Android the sentence for a missing library counts as unsupported too (`utilities/tidy.py` :: `UNSUPPORTED`).

## 0.18.2 (2026-12-25): a TIFF's tags are written without libtiff (`transform.py` :: `add_tiff_tags`, `tiff_iptc`, `TIFF_STORAGE` new; `carried_tiff_tags`, `still`, `static_options`)

- Pillow's compressed TIFF writer goes through libtiff, which cannot write the EXIF and GPS blocks and stops the whole process on an IPTC block stored as 32-bit numbers, the way ExifTool and Photoshop store it. A turned TIFF lost its date, exposure and position, or took the engine down.
- `add_tiff_tags` lets Pillow write the picture alone, then appends the tags, with the EXIF and GPS blocks, and a new first directory at the end of the file, and points the header to it last. The compression stays Deflate. The batch tool uses the same function. Removed: `options["tiffinfo"]`.
- `TIFF_STORAGE` adds to `TIFF_STRUCTURE` the tags that describe how the old pixels were packed (fax options, JPEG tables, sample limits, inks), which do not hold for the new file.
- Pillow cuts the IPTC block to its first number, so `tiff_iptc` takes the raw bytes from `tag_v2._tagdata`, as Pillow's own IPTC reader does.

## 0.18.2 (2026-12-25): a turn keeps the picture's XMP (`transform.py` :: `static_options`, `animated`, `quantised_jpeg`, `png_info`, `carried_tiff_tags`; `upright_xmp`, `gif_xmp`, `add_gif_xmp`, `save_turned`, `kept_segments` new)

- WebP lost its XMP because Pillow writes only what the `xmp` option names. An animated WebP or PNG lost its EXIF too, and the WebP its colour profile; `animated` now takes both from `static_options`, applies the EXIF orientation to each frame and writes it back as 1. Pillow strips the `Exif` prefix from a still WebP only, so `animated` does it.
- Pillow neither reads nor writes XMP in a GIF. The application extension is copied byte for byte from the old file into the new one, after the loop extension, which some programs expect right behind the colour table.
- A re-encoded JPEG (no orientation entry in its EXIF, or `lossless: false`) keeps its XMP, extended XMP and Photoshop block, where IPTC lives.
- `png_info` wrote a packet of plain Latin text as `tEXt`; XMP belongs in `iTXt`, where other programs look for it.
- `tiff:Orientation` inside a carried packet is set to 1 (same length), because the pixels are upright by then and Pillow falls back to that value when the EXIF has none.

## v0.3.0 (2026-11-03): image edits and metadata

- New modules: `meta.py` (XMP sidecars, embedded XMP scan, IPTC) and `edit.py` (crop, resize, rotate, flip, save as). Routes sit in `router.py`: `/api/image/edit` on the image router, `/api/meta/read` and `/api/meta/write` on a second router `meta_router`, both registered by the image tool. MCP tools `image_meta_write` and `image_edit` join `image_info`. `GET /api/fs/dirs` is in `routers/fs.py`.
- No new dependency. XML goes through `xml.etree` only; documents containing a DOCTYPE or ENTITY declaration are treated as unreadable.
- Sidecar naming: writes go to `<file name with extension>.xmp` (`photo.jpg.xmp`). Reads check that name first, then the Adobe style `photo.xmp`; the first that exists wins as a whole file. When only the Adobe-style file exists, a write seeds the new `photo.jpg.xmp` from it, so its other properties survive and the Adobe file is left untouched.
- Write preserves everything already in the sidecar: it parses with ElementTree, changes only `xmp:Rating` and `xmp:Label` on the first `rdf:Description` (as attributes; a child-element form is removed first), and re-wraps in an `xpacket` envelope. ElementTree drops comments and padding and may reorder attributes; the XMP content is equivalent.
- Rating 0 is written as `xmp:Rating="0"` and a cleared label as `xmp:Label=""`, not removed, so a sidecar can override a rating or label embedded in the picture. A write that would change nothing and has no sidecar to update creates no file. `rating: null` in the body is ignored; `label: null` clears.
- Effective values (`meta/read`, `info.xmp`): per field, sidecar first, then the embedded packet found by scanning the first 4 MB for an `xmpmeta` element (no decode). Rating -1 (rejected) reads as 0. Label names read case-insensitively: red, orange, yellow, green, blue, purple, violet (as purple), grey, gray, and the Bridge default texts Select (red), Second (yellow), Approved (green), Review (blue), To Do (purple). Unknown text reads as null. Written names are capitalised (`Red`).
- `info.xmp` always carries `rating` and `label` (null when absent); `title`, `description`, `keywords`, `creator`, `rights` only when present. `info.iptc` is always an object, holding present keys only. IPTC is read only for JPEG and TIFF extensions, through `IptcImagePlugin.getiptcinfo`, decoded as UTF-8 with a Latin-1 fallback.
- `meta/read` never fails for one bad path: a missing or unreadable path returns `{rating: 0, label: null}`. More than 2000 paths is a 400.
- Edit: decodes through `decode.render` (orientation applied, display mode), so crop coordinates are in the oriented picture. Rotate degrees are clockwise. A crop outside the picture is refused, not clamped. Resize accepts one of width or height and keeps the aspect for the other. Output formats: jpeg, png, webp, avif, tiff. With no `out.format` the format comes from the `out.path` extension, else from the source extension, else PNG. Default name `<stem> edited.<ext>`; the extension follows the output format.
- Overwrite rules: an existing destination is refused unless `overwrite` is true; replacing the source also needs `out.path` equal to the source. Refusals are 400 (the contract lists no 409). `out.path` whose extension disagrees with `out.format` is a 400.
- Metadata on save: EXIF is carried with orientation reset to 1 where the encoder accepts it (an encoder that rejects it is retried without). ICC is carried only when the source profile is described as sRGB, because `decode.render` already converts other profiles to sRGB pixels, so the old profile would be wrong. Embedded XMP and IPTC are not carried to the new file. JPEG output flattens alpha onto white. Quality defaults: JPEG 92, WebP 90, AVIF 80; PNG and TIFF are lossless (TIFF Deflate). JPEG above 95 uses 4:4:4.
- Writes go to a hidden temporary file beside the destination, then `os.replace`.
- Left out: RAW sidecar formats beyond XMP, label or rating writes into the picture, undo for overwrite.
