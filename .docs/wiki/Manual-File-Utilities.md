# File utilities

Tools for checking, finding and tidying files. Open them from the Tools menu, from Home (Files), or from File, New from Template.... Part of the [[User-Manual]].

## Checksums

Tools, Checksums... computes checksums for many files at once.

1. Add files or a folder (or **Use the selection** from the browser).
2. Tick the **Algorithms** you want: MD5, SHA-1, SHA-256, SHA-512, SHA3-256, BLAKE3, XXH64 and CRC32.
3. **Compute.** Click a value to copy it ("Checksum copied.").
4. **Compare with:** paste a published value; FormTools says which file matches, or "No file matches this checksum."
5. **Verify a checksum file:** give the path of a sums file (SHA256SUMS, MD5SUMS, B2SUMS, B3SUMS and the like, or what `openssl dgst` prints). Each line is marked Good, Changed or Missing; a line with a kind of checksum FormTools does not know is marked Unknown. The heading says which algorithm was used.

**Save as a sums file** writes the results in the standard sums format (named SHA256SUMS, B3SUMS and so on by algorithm).

## Find Duplicates

Tools, Find Duplicates... looks for copies.

- **Match:** **Identical content** (byte for byte) or **Similar pictures** (with a **Closeness** slider).
- Choose a minimum size (**Any size** by default) and whether to **Include hidden files**.
- **Find** lists the groups.
- **Select copies...** picks the extra copies for you: **Keep the newest in each group**, **Keep the oldest in each group** or **Keep the shortest path**. **Clear the selection** starts over. After a **Similar pictures** scan you tick the files yourself, because pictures that look alike can still be different photos.
- **Similar pictures** leaves out pictures with nothing to compare, such as a blank page or a single colour, and says how many there were.
- **Move to trash** moves the selected copies to the system trash. Nothing is deleted outright.

## Disk Usage

Tools, Disk Usage... measures a folder.

- **Measure** walks the folder and draws a treemap of what takes the space.
- The results also show a **Heatmap**, the **Largest items**, the space by **Types** and by **Folders**.

## Clean Up

Tools, Clean Up... finds **Empty folders** and **Broken files** (pictures and media files that do not open). Select what to remove and **Move to trash**. "Every picture and media file here opened." means nothing is broken.

## New from Template

File, New from Template... creates a file or folder from a template in the current folder. Pick a template, check **Create in** (the **Current folder** by default), give a **Name**, and create it.

## Who Has This Open

Tools, Who Has This Open... lists the programs holding a file open, for when a file will not delete, move or rename. "No program has it open right now." means it is free. Not available on Android.

## On Android

Checksums (BLAKE3 included, XXH64 not), Find Duplicates, Disk Usage, Clean Up and templates work. The system trash and Who Has This Open are not available there, and the app says so where you would use them. Find Duplicates and Clean Up say before you start that files cannot be removed, and their trash buttons are off. See [[Manual-Android]].
