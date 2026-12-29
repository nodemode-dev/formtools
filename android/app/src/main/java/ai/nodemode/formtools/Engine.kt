package ai.nodemode.formtools

import android.content.Context
import android.os.Handler
import android.os.Looper
import com.chaquo.python.Python
import com.chaquo.python.android.AndroidPlatform
import java.util.concurrent.Executors

class Engine(private val context: Context) {
    data class Address(val origin: String, val key: String)

    companion object {
        const val SECRET_ALIAS = "formtools-secrets"
        private const val MODULE = "formtools_android"
    }

    private val worker = Executors.newSingleThreadExecutor { task -> Thread(task, "formtools-python").apply { isDaemon = true } }
    private val waiter = Executors.newSingleThreadExecutor { task -> Thread(task, "formtools-engine-watch").apply { isDaemon = true } }
    private val main = Handler(Looper.getMainLooper())
    private val waiting = mutableListOf<(Result<Address>) -> Unit>()
    private var outcome: Result<Address>? = null
    private var starting = false
    private var told: String? = null

    fun whenReady(done: (Result<Address>) -> Unit) {
        outcome?.let { done(it); return }
        waiting.add(done)
        if (starting) return
        starting = true
        val storage = Files.storage(context)
        told = storage
        worker.execute {
            val result = runCatching {
                val key = FormSecretKey.load(context, SECRET_ALIAS)
                val said = try {
                    if (!Python.isStarted()) Python.start(AndroidPlatform(context))
                    Python.getInstance().getModule(MODULE).callAttr("storage", storage)
                    Python.getInstance().getModule(MODULE)
                        .callAttr("start", Files.home(context).absolutePath, key, context.applicationInfo.nativeLibraryDir)
                        .toString()
                } finally {
                    key.fill(0)
                }
                val parts = said.split("\n", limit = 2)
                require(parts.size == 2 && parts[0].startsWith("http://127.0.0.1:")) { "the engine gave no address" }
                Address(parts[0], parts[1])
            }
            result.onSuccess { EngineProvider.publish(it.origin, it.key, "/mcp") }.onFailure { EngineProvider.clear() }
            if (result.isSuccess) waiter.execute {
                runCatching { Python.getInstance().getModule(MODULE).callAttr("wait") }
                EngineProvider.clear()
                main.post { outcome = null }
            }
            main.post {
                outcome = result
                starting = false
                val calls = waiting.toList()
                waiting.clear()
                calls.forEach { it(result) }
            }
        }
    }

    /** Tells the engine when access or the volumes changed; then runs on the main thread, after any earlier telling. */
    fun storage(state: String, then: (Boolean) -> Unit) {
        val changed = state != told
        told = state
        worker.execute {
            if (changed && Python.isStarted()) runCatching { Python.getInstance().getModule(MODULE).callAttr("storage", state) }
            main.post { then(changed) }
        }
    }

    fun stop() {
        EngineProvider.clear()
        worker.execute { runCatching { Python.getInstance().getModule(MODULE).callAttr("stop") } }
    }
}
