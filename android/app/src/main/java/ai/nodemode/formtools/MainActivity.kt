package ai.nodemode.formtools

import android.annotation.SuppressLint
import android.content.ActivityNotFoundException
import android.content.ContentResolver
import android.content.Intent
import android.content.res.Configuration
import android.graphics.Color
import android.hardware.input.InputManager
import android.media.MediaScannerConnection
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.storage.StorageManager
import android.os.storage.StorageVolume
import android.provider.Settings
import android.util.Base64
import android.view.InputDevice
import android.view.View
import android.view.ViewGroup
import android.webkit.CookieManager
import android.webkit.JavascriptInterface
import android.webkit.RenderProcessGoneDetail
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.FrameLayout
import android.widget.TextView
import android.widget.Toast
import androidx.activity.OnBackPressedCallback
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat
import androidx.webkit.ScriptHandler
import androidx.webkit.WebViewCompat
import androidx.webkit.WebViewFeature
import org.json.JSONArray
import org.json.JSONObject
import java.io.ByteArrayInputStream
import java.io.File
import java.io.InputStream
import java.util.concurrent.Executors

class MainActivity : AppCompatActivity() {
    private lateinit var root: FrameLayout
    private var web: WebView? = null
    private var origin: String? = null
    private var shown = false
    private var loaded = false
    private val incoming = mutableListOf<String>()
    private val io = Executors.newSingleThreadExecutor()
    private var choosing: ValueCallback<Array<Uri>>? = null
    private var form = ""
    private var platform: ScriptHandler? = null
    private var asking: String? = null
    private var saving: Pair<String, () -> InputStream?>? = null
    private var picking: String? = null
    private var granting: String? = null
    @Volatile private var windowKey: String? = null
    private var storeFailed = false

    companion object {
        private const val BRIDGE = "FormtoolsAndroid"
        private const val SAVE_DATA_MAX = 256 shl 20
        private const val SCAN_MAX = 500
    }

    private val allow = registerForActivityResult(ActivityResultContracts.RequestPermission()) { granted ->
        asking?.let { done(it, if (granted) "yes" else "") }
        asking = null
    }

    private val filesAccess = registerForActivityResult(ActivityResultContracts.StartActivityForResult()) {
        val token = granting ?: return@registerForActivityResult
        granting = null
        lookAtStorage { done(token, if (Files.allFiles()) "yes" else "") }
    }

    private val volumes = object : StorageManager.StorageVolumeCallback() {
        override fun onStateChanged(volume: StorageVolume) = lookAtStorage()
    }

    private val devices = object : InputManager.InputDeviceListener {
        override fun onInputDeviceAdded(deviceId: Int) = reform()
        override fun onInputDeviceRemoved(deviceId: Int) = reform()
        override fun onInputDeviceChanged(deviceId: Int) = reform()
    }

    private val chooser = registerForActivityResult(ActivityResultContracts.StartActivityForResult()) { result ->
        val callback = choosing ?: return@registerForActivityResult
        choosing = null
        callback.onReceiveValue(if (result.resultCode == RESULT_OK) picked(result.data).toTypedArray() else null)
    }

    private val saver = registerForActivityResult(ActivityResultContracts.StartActivityForResult()) { result ->
        val (token, source) = saving ?: return@registerForActivityResult
        saving = null
        val target = result.data?.data
        if (result.resultCode != RESULT_OK || target == null) {
            done(token, "")
            return@registerForActivityResult
        }
        io.execute {
            val ok = runCatching {
                source()?.use { input -> contentResolver.openOutputStream(target, "wt")?.use { out -> input.copyTo(out); true } } == true
            }.getOrDefault(false)
            val name = if (ok) Files.displayName(this, target).orEmpty() else ""
            runOnUiThread {
                Toast.makeText(this, if (ok) getString(R.string.saved, name) else getString(R.string.save_failed), Toast.LENGTH_LONG).show()
                done(token, name)
            }
        }
    }

    private val opener = registerForActivityResult(ActivityResultContracts.StartActivityForResult()) { result ->
        val token = picking ?: return@registerForActivityResult
        picking = null
        val uris = if (result.resultCode == RESULT_OK) picked(result.data) else emptyList()
        if (uris.isEmpty()) {
            done(token, "[]")
            return@registerForActivityResult
        }
        io.execute {
            val files = uris.map { Files.bringIn(this, it) }
            runOnUiThread {
                if (files.any { it == null }) Toast.makeText(this, R.string.open_failed, Toast.LENGTH_LONG).show()
                done(token, JSONArray(files.filterNotNull().map { it.path }).toString())
            }
        }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        root = FrameLayout(this).apply { setBackgroundColor(Color.BLACK) }
        setContentView(root)
        ViewCompat.setOnApplyWindowInsetsListener(root) { view, insets ->
            val bars = insets.getInsets(WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout() or WindowInsetsCompat.Type.ime())
            view.setPadding(bars.left, bars.top, bars.right, bars.bottom)
            WindowInsetsCompat.CONSUMED
        }
        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                val view = web
                if (view != null && view.canGoBack()) view.goBack() else moveTaskToBack(true)
            }
        })
        take(intent)
        if (!WebViewFeature.isFeatureSupported(WebViewFeature.DOCUMENT_START_SCRIPT)) {
            say(getString(R.string.webview_old))
            return
        }
        (application as FormtoolsApp).engine.whenReady { result ->
            result.onSuccess { open(it) }.onFailure {
                if (it is SecretKeyError) say(it.message.orEmpty())
                else say(getString(R.string.engine_failed, it.message ?: it.javaClass.simpleName))
            }
        }
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        take(intent)
    }

    override fun onConfigurationChanged(newConfig: Configuration) {
        super.onConfigurationChanged(newConfig)
        reform()
    }

    override fun onStart() {
        super.onStart()
        (getSystemService(INPUT_SERVICE) as InputManager).registerInputDeviceListener(devices, null)
        reform()
        getSystemService(StorageManager::class.java).registerStorageVolumeCallback(mainExecutor, volumes)
        lookAtStorage()
    }

    override fun onResume() {
        super.onResume()
        lookAtStorage()
    }

    override fun onStop() {
        (getSystemService(INPUT_SERVICE) as InputManager).unregisterInputDeviceListener(devices)
        getSystemService(StorageManager::class.java).unregisterStorageVolumeCallback(volumes)
        super.onStop()
    }

    private fun lookAtStorage(then: () -> Unit = {}) {
        (application as FormtoolsApp).engine.storage(Files.storage(this)) { changed ->
            if (changed) web?.evaluateJavascript("window.dispatchEvent(new CustomEvent('form-files'))", null)
            then()
        }
    }

    private fun pointer(): Boolean = InputDevice.getDeviceIds().any { id ->
        InputDevice.getDevice(id)?.let { !it.isVirtual && (it.supportsSource(InputDevice.SOURCE_MOUSE) || it.supportsSource(InputDevice.SOURCE_TOUCHPAD)) } == true
    }

    private fun keyboard(): Boolean = resources.configuration.keyboard == Configuration.KEYBOARD_QWERTY &&
        resources.configuration.hardKeyboardHidden != Configuration.HARDKEYBOARDHIDDEN_YES

    private fun formFactor(): String {
        val wide = resources.configuration.screenWidthDp
        return when {
            wide >= 1024 && pointer() -> "desktop"
            wide >= 600 -> "tablet"
            else -> "phone"
        }
    }

    private fun platformScript(): String =
        "window.__FORM_PLATFORM__ = Object.freeze({os: \"android\", form: \"$form\", keyboard: ${keyboard()}});"

    private fun reform() {
        val now = formFactor()
        if (now == form) return
        form = now
        val view = web ?: return
        val here = origin ?: return
        platform?.remove()
        platform = WebViewCompat.addDocumentStartJavaScript(view, platformScript(), setOf(here))
        view.evaluateJavascript("${platformScript()}window.dispatchEvent(new CustomEvent('form-platform'));", null)
    }

    override fun onDestroy() {
        web?.let {
            root.removeView(it)
            it.destroy()
        }
        web = null
        if (isFinishing && !isChangingConfigurations) (application as FormtoolsApp).engine.stop()
        super.onDestroy()
    }

    private fun say(text: String) {
        root.removeAllViews()
        root.addView(TextView(this).apply {
            setTextColor(Color.rgb(237, 237, 237))
            textSize = 16f
            setPadding(48, 48, 48, 48)
            this.text = text
        })
    }

    private fun picked(data: Intent?): List<Uri> {
        val clips = data?.clipData
        return when {
            clips != null -> List(clips.itemCount) { clips.getItemAt(it).uri }
            data?.data != null -> listOf(data.data!!)
            else -> emptyList()
        }
    }

    private fun shared(intent: Intent): List<Uri> = when (intent.action) {
        Intent.ACTION_VIEW -> listOfNotNull(intent.data)
        Intent.ACTION_SEND -> listOfNotNull(
            if (Build.VERSION.SDK_INT >= 33) intent.getParcelableExtra(Intent.EXTRA_STREAM, Uri::class.java)
            else @Suppress("DEPRECATION") intent.getParcelableExtra(Intent.EXTRA_STREAM),
        )
        Intent.ACTION_SEND_MULTIPLE -> (
            if (Build.VERSION.SDK_INT >= 33) intent.getParcelableArrayListExtra(Intent.EXTRA_STREAM, Uri::class.java)
            else @Suppress("DEPRECATION") intent.getParcelableArrayListExtra(Intent.EXTRA_STREAM)
        ).orEmpty().filterNotNull()
        else -> emptyList()
    }

    private fun take(intent: Intent?) {
        if (intent == null) return
        val uris = shared(intent)
        if (uris.isEmpty()) return
        intent.action = Intent.ACTION_MAIN
        val usable = uris.filter { it.scheme == ContentResolver.SCHEME_CONTENT }
        if (usable.size < uris.size) Toast.makeText(this, R.string.open_failed, Toast.LENGTH_LONG).show()
        if (usable.isEmpty()) return
        io.execute {
            val files = usable.map { Files.bringIn(this, it) }
            runOnUiThread {
                if (files.any { it == null }) Toast.makeText(this, R.string.open_failed, Toast.LENGTH_LONG).show()
                val paths = files.filterNotNull().map { it.path }
                when {
                    paths.isEmpty() -> Unit
                    loaded -> hand(paths)
                    else -> incoming.addAll(paths)
                }
            }
        }
    }

    private fun hand(paths: List<String>) {
        val list = JSONArray(paths).toString()
        web?.evaluateJavascript("(function f(n){if(window.__formtoolsOpen)window.__formtoolsOpen($list);else if(n<120)setTimeout(function(){f(n+1)},250)})(0)", null)
    }

    @SuppressLint("SetJavaScriptEnabled")
    private fun open(address: Engine.Address) {
        origin = address.origin
        val view = WebView(this)
        web = view
        view.setBackgroundColor(Color.BLACK)
        view.visibility = View.INVISIBLE
        view.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            allowFileAccess = false
            allowContentAccess = true
            setSupportMultipleWindows(false)
            setSupportZoom(false)
            builtInZoomControls = false
            displayZoomControls = false
            textZoom = 100
            mediaPlaybackRequiresUserGesture = true
            userAgentString = "$userAgentString FormTools-Android/${BuildConfig.VERSION_NAME}"
        }
        WebViewCompat.addDocumentStartJavaScript(view, "window.__FORMTOOLS_WINDOW_KEY = ${JSONObject.quote(address.key)};", setOf(address.origin))
        form = formFactor()
        platform = WebViewCompat.addDocumentStartJavaScript(view, platformScript(), setOf(address.origin))
        windowKey = address.key
        WebViewCompat.addDocumentStartJavaScript(view, (application as FormtoolsApp).store.script(address.origin, address.key, BRIDGE), setOf(address.origin))
        view.addJavascriptInterface(Bridge(), BRIDGE)
        view.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
                if (ours(request.url)) return false
                runCatching { startActivity(Intent(Intent.ACTION_VIEW, request.url).addCategory(Intent.CATEGORY_BROWSABLE)) }
                return true
            }

            override fun onPageFinished(view: WebView, url: String?) {
                if (!ours(Uri.parse(url ?: ""))) return
                loaded = true
                if (!shown) {
                    shown = true
                    view.visibility = View.VISIBLE
                }
                if (incoming.isNotEmpty()) {
                    hand(incoming.toList())
                    incoming.clear()
                }
            }

            override fun onRenderProcessGone(view: WebView, detail: RenderProcessGoneDetail): Boolean {
                root.removeView(view)
                view.destroy()
                web = null
                loaded = false
                shown = false
                recreate()
                return true
            }
        }
        view.webChromeClient = object : WebChromeClient() {
            override fun onShowFileChooser(view: WebView, callback: ValueCallback<Array<Uri>>, params: FileChooserParams): Boolean {
                choosing?.onReceiveValue(null)
                choosing = callback
                val pick = Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).apply {
                    type = "*/*"
                    putExtra(Intent.EXTRA_ALLOW_MULTIPLE, params.mode == FileChooserParams.MODE_OPEN_MULTIPLE)
                }
                return try {
                    chooser.launch(pick)
                    true
                } catch (_: ActivityNotFoundException) {
                    choosing = null
                    false
                }
            }
        }
        root.addView(view, FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT))
        CookieManager.getInstance().setCookie(address.origin, "formtools-window=${address.key}; HttpOnly; SameSite=Strict; Path=/") {
            if (web === view) view.loadUrl(Uri.parse(address.origin).buildUpon().path("/").build().toString())
        }
    }

    private fun ours(uri: Uri): Boolean {
        val here = origin?.let { Uri.parse(it) } ?: return false
        return uri.scheme == "http" && uri.host == here.host && uri.port == here.port
    }

    private fun done(token: String, text: String) {
        web?.evaluateJavascript("window.__formtoolsAndroidDone && window.__formtoolsAndroidDone(${JSONObject.quote(token)}, ${JSONObject.quote(text)})", null)
    }

    private fun onOurs(token: String, action: () -> Unit) {
        runOnUiThread {
            val view = web
            if (view == null || !ours(Uri.parse(view.url ?: ""))) {
                done(token, "")
                return@runOnUiThread
            }
            action()
        }
    }

    /** A shared file is read from a copy: the person may choose that same file in the save sheet, which empties it first. */
    private fun aside(file: File): InputStream {
        if (file.path.startsWith(Files.home(this).path + File.separator)) return file.inputStream()
        val copy = File.createTempFile("save", null, cacheDir)
        try {
            file.copyTo(copy, overwrite = true)
            return copy.inputStream()
        } finally {
            copy.delete()
        }
    }

    /** Android's save sheet (ACTION_CREATE_DOCUMENT) for every save and export: the person picks the place and the name. */
    private fun saveSheet(token: String, name: String, mime: String, source: () -> InputStream?) {
        saving?.let { done(it.first, "") }
        saving = token to source
        val ask = Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).apply {
            type = mime.ifBlank { Files.mime(name) }
            putExtra(Intent.EXTRA_TITLE, Files.safeName(name, "formtools file"))
        }
        try {
            saver.launch(ask)
        } catch (_: ActivityNotFoundException) {
            saving = null
            done(token, "")
        }
    }

    private fun storeKept(ok: Boolean) {
        if (!ok && !storeFailed) Toast.makeText(this, R.string.settings_failed, Toast.LENGTH_LONG).show()
        storeFailed = !ok
    }

    inner class Bridge {
        @JavascriptInterface
        fun keepStore(key: String, entries: String) {
            if (key != windowKey) return
            val ok = (application as FormtoolsApp).store.keep(entries)
            runOnUiThread { storeKept(ok) }
        }

        @JavascriptInterface
        fun save(token: String, path: String, name: String, mime: String) = onOurs(token) {
            val file = Files.ours(this@MainActivity, path)
            if (file == null) done(token, "") else saveSheet(token, name.ifBlank { file.name }, mime) { aside(file) }
        }

        @JavascriptInterface
        fun saveData(token: String, name: String, mime: String, base64: String) = onOurs(token) {
            if (base64.length > SAVE_DATA_MAX) {
                done(token, "")
                return@onOurs
            }
            val bytes = runCatching { Base64.decode(base64, Base64.DEFAULT) }.getOrNull()
            if (bytes == null) done(token, "") else saveSheet(token, name, mime) { ByteArrayInputStream(bytes) }
        }

        @JavascriptInterface
        fun pick(token: String, multiple: Boolean) = onOurs(token) {
            picking?.let { done(it, "[]") }
            picking = token
            val ask = Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).apply {
                type = "*/*"
                putExtra(Intent.EXTRA_ALLOW_MULTIPLE, multiple)
            }
            try {
                opener.launch(ask)
            } catch (_: ActivityNotFoundException) {
                picking = null
                done(token, "[]")
            }
        }

        @JavascriptInterface
        fun inbox(token: String) = onOurs(token) { done(token, Files.inbox(this@MainActivity).path) }

        @JavascriptInterface
        fun filesAccess(token: String) = onOurs(token) { done(token, if (Files.allFiles()) "yes" else "no") }

        @JavascriptInterface
        fun filesAllow(token: String) = onOurs(token) {
            if (Files.allFiles()) {
                lookAtStorage { done(token, "yes") }
                return@onOurs
            }
            granting?.let { done(it, "") }
            granting = token
            try {
                filesAccess.launch(Intent(Settings.ACTION_MANAGE_APP_ALL_FILES_ACCESS_PERMISSION, Uri.fromParts("package", packageName, null)))
            } catch (_: ActivityNotFoundException) {
                try {
                    filesAccess.launch(Intent(Settings.ACTION_MANAGE_ALL_FILES_ACCESS_PERMISSION))
                } catch (_: ActivityNotFoundException) {
                    granting = null
                    done(token, "")
                }
            }
        }

        @JavascriptInterface
        fun scan(paths: String) = runOnUiThread {
            if (!ours(Uri.parse(web?.url ?: ""))) return@runOnUiThread
            io.execute {
                val list = runCatching { JSONArray(paths) }.getOrNull() ?: return@execute
                val found = (0 until minOf(list.length(), SCAN_MAX)).mapNotNull { Files.inShared(this@MainActivity, list.optString(it)) }
                if (found.isNotEmpty()) MediaScannerConnection.scanFile(applicationContext, found.toTypedArray(), null, null)
            }
        }

        @JavascriptInterface
        fun termuxProbe(token: String) = onOurs(token) {
            Termux.probe(this@MainActivity) { state -> done(token, state.json()) }
        }

        @JavascriptInterface
        fun termuxAllow(token: String) = onOurs(token) {
            asking?.let { done(it, "") }
            asking = token
            allow.launch(Termux.PERMISSION)
        }

        @JavascriptInterface
        fun termuxStart(token: String, id: String) = onOurs(token) {
            done(token, if (Termux.start(this@MainActivity, id)) "ok" else "")
        }
    }
}
