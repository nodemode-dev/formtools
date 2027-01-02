package ai.nodemode.formtools

import android.app.Application

class FormtoolsApp : Application() {
    val engine: Engine by lazy { Engine(this) }
    val store: WindowStore by lazy { WindowStore(this) }
}
