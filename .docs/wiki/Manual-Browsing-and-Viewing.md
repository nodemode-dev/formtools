# Browsing and viewing

How to find files, open them and look at them. Part of the [[User-Manual]].

## Home

Home (View, Home, or Mod+Shift+H) lists every tool by group: **View**, **Form family**, **Batch images**, **Media**, **3D**, **Files** and **Desktop**. Click a tool to open it. On the desktop you can drop files or folders onto Home to start with them. A tool that this computer cannot run (for example a screen tool on a Wayland session) is marked as not available. Preferences, General, Start on chooses whether FormTools opens on Home or on the last folder.

## The browser

Open it with View, Browser (Mod+B) or File, Open Folder... (Mod+Shift+O).

- The path field at the top takes a typed folder path; press Enter to go there, Escape to put the current path back.
- The filter field narrows the list as you type; Enter or Down moves into the list.
- Thumbnails show star ratings and colour labels. Preferences, Browser sets the thumbnail size, Grid or List layout, sort order (Name, Date, Size, Type, Reverse order) and Show hidden files.

| Key | In the browser |
| --- | --- |
| Arrow keys, Home, End, Page Up, Page Down | move the focus |
| Enter, or Alt or Cmd+Down | open the file or folder |
| Backspace, or Alt or Cmd+Up | go up one folder |
| Space | quick look at the file; Space again closes it |
| Mod+A | select every item (also Tools, Select All Files) |
| 0 to 5 | set the star rating (0 clears it) |
| 6, 7, 8, 9 | colour label red, yellow, green, blue (press again to clear) |

Click selects one item; Ctrl or Cmd click and Shift click select several. Ratings, labels and tags are written beside your files as XMP sidecars, so other programs can read them.

## The viewer

Double-click a file or press Enter. The toolbar buttons, with their keys:

| Button | Key | What it does |
| --- | --- | --- |
| Back to the browser | Escape | close the viewer (leaves full screen first) |
| Previous, Next | Left, Right, Page Up, Page Down | step through the folder; Home and End jump to the first and last |
| Fit | F | fit to the window, or fill it |
| Actual pixels | A | 100 percent |
| Zoom out, Zoom in | -, + | zoom |
| Keep zoom between images | L | keep the zoom when you step |
| Rotate left, Rotate right | | turn the picture; saved losslessly where possible (Preferences, Viewer can ask first) |
| Flip horizontally, Flip vertically | | mirror the picture |
| Crop | R | draw a crop box, then confirm |
| Resize | Shift+R | resize and save |
| Save as another format | | save a copy as JPEG, PNG, WebP, AVIF, TIFF, BMP or GIF |
| Pixel inspector | P | show the pixel under the pointer; a click copies its colour |
| Compare with the next image | C | side by side |
| Slideshow | S | step on a timer (Preferences, Viewer, Slideshow interval) |
| Full screen | F11 | full screen |
| Information | I | the information panel: rating, label, histogram, file details, metadata |
| Open in its app | Mod+E | hand the file to the Form app that makes it (through FormPortal when installed), or the system's default app |
| Show in folder | Mod+Shift+R | show the file in Finder, Explorer or the file manager |

The rating and label keys (0 to 9) work in the viewer too.

Crop, Resize and Save as write one 8-bit picture. A file that holds an animation, several pages, Photoshop layers or more than 8 bits for each colour can be saved to a new file, but **Replace the original** is refused, so nothing in it is lost.

## What opens

| Kind | Formats and notes |
| --- | --- |
| Pictures | JPEG, PNG, WebP, AVIF, TIFF, GIF, SVG, JXL, HEIC, camera RAW, PSD (flattened), EXR and HDR (tone mapped) |
| Video and audio | MP4 and the formats FFmpeg reads; FFmpeg downloads the first time it is needed. The media bar: Play or pause (K), Previous frame (,), Next frame (.), Playback speed, Subtitles, A-B loop (B: set A, set B, clear), Save A-B as a clip without re-encoding, Save the audio track without re-encoding, and Snapshot (a PNG of the frame beside the video) |
| 3D models | glTF and GLB, OBJ, STL, PLY, OFF and others the engine reads |
| Text, code and data | text with highlighting, Markdown, CSV, JSON, SQLite databases, hex view for other files |
| Documents | PDF |
| Fonts | a preview of the font and its details |
| Archives | zip, tar and single compressed files; 7z, RAR and ISO on the desktop. List the contents, then extract the whole archive or Extract selected |
| Checksum files | open a sums file to verify it (see [[Manual-File-Utilities]]) |
| Form project files | Form family projects are shown, and Open in its app hands them to the app that made them |

## The 3D viewer

The 3D viewer needs WebGL. Controls, with keys:

| Control | Key | What it does |
| --- | --- | --- |
| Fit to view | F | frame the model |
| Camera view | 1, 3, 7, 9 | front, right, top, isometric |
| Display mode | M | shaded, wireframe and other modes |
| Grid | G | show the grid |
| Axes | X | show the axes |
| Treat Z as up | U | for models made Z-up |
| Measure distance | D | click two points |
| Scene panel | H | nodes, meshes, materials, textures, animations, triangle and vertex counts |
| Play or pause | Space | play animation; Playback speed beside it |
| Save a PNG of this view | P | a snapshot |
| Convert to another format | | GLB, OBJ, STL, PLY or OFF |

## Demos

Help, Demos opens the Photo Shoot Demo, the Form Files Demo or the 3D and Media Demo. Each makes a small folder on your computer and opens it, so you can try every tool safely.
