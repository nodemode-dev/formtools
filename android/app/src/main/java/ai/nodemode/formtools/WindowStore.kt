package ai.nodemode.formtools

import android.content.Context
import android.util.AtomicFile
import org.json.JSONObject
import java.io.File

class WindowStore(context: Context) {
    companion object {
        private const val FILE = "window-store.json"
        private const val MAX_CHARS = 8 shl 20
        private const val SCRIPT = """(function () {
  if (window.location.origin !== __ORIGIN__) return;
  var s, once;
  try { s = window.localStorage; once = window.sessionStorage; } catch (e) { return; }
  var bridge = window.__BRIDGE__;
  if (!s || !once || !bridge) return;
  var saved = __SAVED__;
  try {
    if (!once.getItem('formtools.restored')) {
      if (saved) {
        s.clear();
        for (var k in saved) if (Object.prototype.hasOwnProperty.call(saved, k)) s.setItem(k, saved[k]);
      }
      once.setItem('formtools.restored', '1');
    }
  } catch (e) { console.error('formtools: the saved settings could not be put back', e); }
  var P = Storage.prototype, set = P.setItem, del = P.removeItem, clr = P.clear, t = 0;
  function save() {
    t = 0;
    var all = {};
    for (var i = 0; i < s.length; i++) { var k = s.key(i); if (k !== null) all[k] = s.getItem(k); }
    bridge.keepStore(__KEY__, JSON.stringify(all));
  }
  function later(o) { if (o === s && !t) t = setTimeout(save, 250); }
  function now() { if (t) { clearTimeout(t); save(); } }
  P.setItem = function (k, v) { set.call(this, k, v); later(this); };
  P.removeItem = function (k) { del.call(this, k); later(this); };
  P.clear = function () { clr.call(this); later(this); };
  window.addEventListener('pagehide', now);
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') now(); });
})();"""
    }

    private val file = AtomicFile(File(context.noBackupFilesDir, FILE))

    @Synchronized
    private fun saved(): JSONObject? = runCatching { strings(String(file.readFully(), Charsets.UTF_8)) }.getOrNull()

    private fun strings(text: String): JSONObject {
        val given = JSONObject(text)
        val kept = JSONObject()
        for (name in given.keys()) (given.get(name) as? String)?.let { kept.put(name, it) }
        return kept
    }

    fun script(origin: String, key: String, bridge: String): String = SCRIPT
        .replace("__ORIGIN__", JSONObject.quote(origin))
        .replace("__KEY__", JSONObject.quote(key))
        .replace("__BRIDGE__", bridge)
        .replace("__SAVED__", saved()?.toString() ?: "null")

    @Synchronized
    fun keep(text: String): Boolean {
        if (text.length > MAX_CHARS) return false
        return runCatching {
            val bytes = strings(text).toString().toByteArray(Charsets.UTF_8)
            val out = file.startWrite()
            try {
                out.write(bytes)
                file.finishWrite(out)
            } catch (err: Throwable) {
                file.failWrite(out)
                throw err
            }
        }.isSuccess
    }
}
