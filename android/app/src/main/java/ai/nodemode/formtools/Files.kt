package ai.nodemode.formtools

import android.content.ContentResolver
import android.content.ContentUris
import android.content.Context
import android.net.Uri
import android.os.Environment
import android.os.storage.StorageManager
import android.provider.DocumentsContract
import android.provider.MediaStore
import android.provider.OpenableColumns
import android.system.Os
import android.webkit.MimeTypeMap
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.io.FileOutputStream
import java.io.InputStream
import java.io.OutputStream

object Files {
    private const val NAME_MAX = 120
    private const val SIZE_MAX = 1L shl 30
    private val unsafe = Regex("[^A-Za-z0-9 ._()-]")

    fun home(context: Context): File = context.filesDir.canonicalFile

    fun data(context: Context): File = File(home(context), "formtools").canonicalFile

    fun inbox(context: Context): File = File(data(context), "Inbox").apply { mkdirs() }

    fun safeName(given: String, fallback: String): String =
        unsafe.replace(given, "_").trim('.', ' ').take(NAME_MAX).ifEmpty { fallback }

    fun displayName(context: Context, uri: Uri): String? = runCatching {
        context.contentResolver.query(uri, arrayOf(OpenableColumns.DISPLAY_NAME), null, null, null)?.use { cursor ->
            if (cursor.moveToFirst()) cursor.getString(0) else null
        }
    }.getOrNull() ?: uri.lastPathSegment?.substringAfterLast('/')

    fun copyCapped(input: InputStream, out: OutputStream): Boolean {
        val buffer = ByteArray(64 * 1024)
        var total = 0L
        while (true) {
            val n = input.read(buffer)
            if (n < 0) return true
            total += n
            if (total > SIZE_MAX) return false
            out.write(buffer, 0, n)
        }
    }

    /** A file handed over by another app or picked in Android's file picker, copied into the app's Inbox for the engine
     * to open: content: addresses only, never file:, at most 1 GiB. */
    fun bringIn(context: Context, uri: Uri): File? = runCatching {
        if (uri.scheme != ContentResolver.SCHEME_CONTENT) return null
        realPath(context, uri)?.let { return it }
        val type = context.contentResolver.getType(uri)?.lowercase()
        val given = displayName(context, uri)?.let { safeName(it, "") }.orEmpty()
        val guessed = type?.let { MimeTypeMap.getSingleton().getExtensionFromMimeType(it) }
        val name = when {
            given.contains('.') -> given
            guessed != null -> given.ifEmpty { "File" } + "." + guessed
            else -> given.ifEmpty { "File" }
        }
        val stem = name.substringBeforeLast('.', name)
        val ext = if (name.contains('.')) "." + name.substringAfterLast('.') else ""
        var target = File(inbox(context), name)
        var n = 2
        while (target.exists()) target = File(inbox(context), "$stem ($n)$ext").also { n++ }
        val kept = try {
            context.contentResolver.openInputStream(uri)?.use { input -> FileOutputStream(target).use { copyCapped(input, it) } } == true
        } catch (e: Exception) {
            false
        }
        if (!kept) {
            target.delete()
            return null
        }
        target
    }.getOrNull()

    fun allFiles(): Boolean = Environment.isExternalStorageManager()

    private data class Volume(val folder: File, val name: String, val primary: Boolean, val uuid: String?)

    private fun volumes(context: Context): List<Volume> =
        context.getSystemService(StorageManager::class.java).storageVolumes.mapNotNull { volume ->
            val mounted = volume.state == Environment.MEDIA_MOUNTED || volume.state == Environment.MEDIA_MOUNTED_READ_ONLY
            val folder = volume.directory
            if (!mounted || folder == null) null
            else Volume(folder.canonicalFile, volume.getDescription(context), volume.isPrimary, volume.uuid)
        }

    /** What the engine is told: whether All files access is held, and the mounted volumes. */
    fun storage(context: Context): String = JSONObject()
        .put("access", allFiles())
        .put("volumes", JSONArray(volumes(context).map { JSONObject().put("path", it.folder.path).put("name", it.name).put("primary", it.primary) }))
        .toString()

    private fun within(file: File, root: File): Boolean = file.path.startsWith(root.path + File.separator)

    private fun shared(context: Context, file: File): Boolean =
        allFiles() && !within(file, home(context)) && volumes(context).any { within(file, it.folder) }

    fun inShared(context: Context, path: String): String? = runCatching {
        val file = File(path).canonicalFile
        if (file.isFile && shared(context, file)) file.path else null
    }.getOrNull()

    private fun column(context: Context, uri: Uri, name: String): String? = runCatching {
        context.contentResolver.query(uri, arrayOf(name), null, null, null)?.use { cursor ->
            if (cursor.moveToFirst()) cursor.getString(0) else null
        }
    }.getOrNull()

    private fun mediaPath(context: Context, id: String): String? = id.toLongOrNull()?.let {
        column(context, ContentUris.withAppendedId(MediaStore.Files.getContentUri(MediaStore.VOLUME_EXTERNAL), it), MediaStore.MediaColumns.DATA)
    }

    private fun documentPath(context: Context, uri: Uri): String? {
        if (uri.authority == MediaStore.AUTHORITY) return column(context, uri, MediaStore.MediaColumns.DATA)
        if (!DocumentsContract.isDocumentUri(context, uri)) return null
        val id = DocumentsContract.getDocumentId(uri)
        return when (uri.authority) {
            "com.android.externalstorage.documents" -> {
                val root = id.substringBefore(':')
                val rest = id.substringAfter(':', "")
                val mounted = volumes(context)
                when {
                    root == "primary" -> mounted.firstOrNull { it.primary }?.let { File(it.folder, rest).path }
                    root == "home" -> mounted.firstOrNull { it.primary }?.let { File(File(it.folder, Environment.DIRECTORY_DOCUMENTS), rest).path }
                    else -> mounted.firstOrNull { it.uuid == root }?.let { File(it.folder, rest).path }
                }
            }
            "com.android.providers.downloads.documents" -> when {
                id.startsWith("raw:") -> id.removePrefix("raw:")
                id.startsWith("msf:") -> mediaPath(context, id.removePrefix("msf:"))
                else -> mediaPath(context, id)?.takeIf { File(it).name == displayName(context, uri) }
            }
            "com.android.providers.media.documents" -> mediaPath(context, id.substringAfter(':'))
            else -> null
        }
    }

    private fun opens(context: Context, uri: Uri, file: File): Boolean = context.contentResolver.openFileDescriptor(uri, "r")?.use { given ->
        val held = Os.fstat(given.fileDescriptor)
        val there = Os.stat(file.path)
        if (held.st_dev == there.st_dev) held.st_ino == there.st_ino
        else (given.statSize.takeIf { it != -1L } ?: column(context, uri, OpenableColumns.SIZE)?.toLongOrNull()) == file.length()
    } == true

    /** The picked file where it really is, so its neighbours can be browsed. The path may come from the address alone, so
     * the address itself must open, and what it opens must be that file; inside a shared volume only. */
    private fun realPath(context: Context, uri: Uri): File? = runCatching {
        if (!allFiles()) return null
        val file = documentPath(context, uri)?.let { File(it).canonicalFile } ?: return null
        if (file.isFile && file.canRead() && shared(context, file) && opens(context, uri, file)) file else null
    }.getOrNull()

    /** A file in the app's own storage, or in a shared volume while All files access is held; never anything else. */
    fun ours(context: Context, path: String): File? = runCatching {
        val file = File(path).canonicalFile
        if (file.isFile && (within(file, home(context)) || shared(context, file))) file else null
    }.getOrNull()

    fun mime(name: String): String =
        MimeTypeMap.getSingleton().getMimeTypeFromExtension(name.substringAfterLast('.', "").lowercase()) ?: "application/octet-stream"
}
