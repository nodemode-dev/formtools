package ai.nodemode.formtools

import android.content.ContentResolver
import android.content.Context
import android.net.Uri
import android.provider.OpenableColumns
import android.webkit.MimeTypeMap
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

    /** A file the engine wrote, as long as it is inside the app's own storage; never anything outside it. */
    fun ours(context: Context, path: String): File? = runCatching {
        val file = File(path).canonicalFile
        val root = home(context)
        if (file.isFile && file.path.startsWith(root.path + File.separator)) file else null
    }.getOrNull()

    fun mime(name: String): String =
        MimeTypeMap.getSingleton().getMimeTypeFromExtension(name.substringAfterLast('.', "").lowercase()) ?: "application/octet-stream"
}
