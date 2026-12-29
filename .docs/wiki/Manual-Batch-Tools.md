# Batch tools

Batch Convert, Resize Pictures and Rename work on many files at once, show what will happen before it happens, and run in the background so you can keep working. Part of the [[User-Manual]].

Open them from the Tools menu, from Home (Batch images), or with Mod+Shift+C, Mod+Shift+E and Mod+Shift+N. Selecting files in the browser first brings them into the tool. Each tool has a **Files** list: add files or a folder, and tick **Include sub-folders** to take a whole tree.

## Batch Convert

1. **Actions.** Use **Add an action...** to build an ordered list. Each action runs on every picture in order:
   Resize, Crop, Canvas size, Rotate, Flip, Auto-orient, Adjust, Auto levels, Grayscale, Sepia, Invert, Convert to sRGB, Sharpen, Blur, Border, Text watermark, Picture watermark, Strip metadata, Set resolution.
2. **Output.**
   - **Format:** Same as each file, JPEG, PNG, WebP, AVIF, TIFF, BMP or GIF, with **Quality** where the format has it.
   - **Folder** and **Sub-folder:** where the results go; **Keep the folder structure** mirrors the source tree. With **Include sub-folders**, the folders the results go to are not read as sources, so running the same folder again does not convert earlier results. To convert pictures in such a folder, add that folder itself.
   - **File name:** a pattern with tokens (below).
   - When a file with that name exists: **Add a number**, **Replace it** or **Skip it**. **Replace it** leaves an original alone when it holds an animation, several pages, Photoshop layers or more than 8 bits for each colour, because a batch writes one 8-bit picture; the job lists those files with the reason.
   - **Keep metadata and colour profile** and **Keep the original dates**.
3. **Preview.** The preview shows one picture **Before** and **After** the actions.
4. **Check names** (Plan) lists every new name, and why a file would be skipped, so you can catch a clash before anything is written.
5. **Convert** runs the job. The job list shows progress; a job can be stopped.

**Presets.** **Save as preset** keeps the actions and output under a name; **Choose a preset...** loads one; **Delete** removes it.

### Name tokens

| Token | Becomes |
| --- | --- |
| `{name}` | the original name without its extension |
| `{ext}` | the original extension |
| `{n}`, `{n:3}` | a counter, optionally padded to 3 digits |
| `{date}` | the date |
| `{width}`, `{height}` | the picture's size after the actions |
| `{folder}` | the source folder's name |
| `{exif:Model}` | any EXIF field by name, here the camera model |

Characters that are not allowed in file names are replaced with an underscore.

## Resize Pictures

A shorter way to the Resize action.

- **Resize by:** Longest side, Shortest side, Width, Height, Percent, Megapixels, Fit inside a box, Fill a box (crops the rest), or Exact size (stretches). Size presets fill the numbers in: Small (854 by 480), Medium (1366 by 768), Large (1920 by 1080), 4K (3840 by 2160), Phone (1170 by 2532) and Square post (1080 by 1080).
- **Make small pictures larger:** off by default, so small pictures are left as they are.
- **Resampling:** Lanczos (sharpest), Bicubic, Bilinear, or Nearest (pixel art).
- **Output:** the same choices as Batch Convert.

## Rename

Rename files and folders with rules and a live preview of the **New names**.

1. **Add a rule...** and stack as many as you need:
   - **Find and replace** (Match case, Regular expression, Every match)
   - **Insert text** (At the start, At the end, From position)
   - **Remove characters** (From, Count)
   - **Add a number** (Start at, Step, Digits, Separator, Where)
   - **Date** (Date taken (EXIF) or Date modified)
   - **Change case** (UPPER CASE, lower case, Title Case, Sentence case)
   - **Extension** (New extension)
   - **Tidy spaces and separators**
2. **Apply to** chooses Name, Extension, or Name and extension.
3. Check the preview. A clash or a rule error is shown and nothing is renamed.
4. Rename. **Undo the last rename** puts the old names back; "The rename was undone." confirms it.

A picture's XMP sidecar, which holds its rating, label and tags, is renamed with it, and undo brings it back too. When another sidecar already has the new name, the row is marked as a clash; point at it to read why.

## Tips

- Everything runs on your computer; large batches use several processor cores.
- On Android, results written to shared storage stay there; results made in the app's own storage go out through Android's save sheet, where you choose the place (see [[Manual-Android]]). Names that differ only in case count as the same file there.
- From the command line, `./formtools cli convert`, `resize` and `rename` do the same jobs (they ask in the window first; see [[Manual-Agents-and-Assistant]]).
