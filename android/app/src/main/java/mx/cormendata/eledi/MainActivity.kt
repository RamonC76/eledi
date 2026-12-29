package mx.cormendata.eledi

import android.annotation.SuppressLint
import android.app.AlertDialog
import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.os.SystemClock
import android.util.Base64
import android.view.ViewGroup
import android.view.WindowManager
import android.webkit.RenderProcessGoneDetail
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.FrameLayout
import android.widget.Toast
import androidx.activity.ComponentActivity
import androidx.activity.SystemBarStyle
import androidx.activity.addCallback
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.PickVisualMediaRequest
import androidx.activity.result.contract.ActivityResultContracts
import androidx.activity.result.contract.ActivityResultContracts.PickVisualMedia
import androidx.core.content.FileProvider
import androidx.core.content.IntentCompat
import androidx.core.graphics.Insets
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat
import androidx.webkit.WebViewAssetLoader
import androidx.webkit.WebViewCompat
import org.json.JSONArray
import org.json.JSONObject
import java.util.concurrent.Executors
import kotlin.concurrent.thread

/** Muestra la app web incluida en los assets. No usa la red: todo se sirve desde el propio teléfono. */
class MainActivity : ComponentActivity() {
    private lateinit var web: WebView
    private lateinit var archivos: Archivos
    private val borrador by lazy { Borrador(applicationContext) }
    private val hiloIA = Executors.newSingleThreadExecutor()
    private var respuesta: ValueCallback<Array<Uri>>? = null

    /** Archivo recibido desde otra app, a la espera de que la página esté lista: [nombre, tipo]. */
    private var pendiente: String? = null
    private var paginaLista = false

    private val selector = registerForActivityResult(PickVisualMedia()) { uri ->
        val r = respuesta
        respuesta = null
        if (uri == null) { r?.onReceiveValue(null); return@registerForActivityResult }
        if (!archivos.necesitaConversion(uri)) { r?.onReceiveValue(arrayOf(uri)); return@registerForActivityResult }
        thread {
            val f = archivos.importar(uri)
            runOnUiThread {
                if (f == null) avisar()
                r?.onReceiveValue(f?.let { arrayOf(FileProvider.getUriForFile(this, "$packageName.archivos", it.first)) })
            }
        }
    }

    private val selectorAudio = registerForActivityResult(ActivityResultContracts.GetContent()) { uri ->
        respuesta?.onReceiveValue(uri?.let { arrayOf(it) })
        respuesta = null
    }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        val barra = SystemBarStyle.dark(getColor(R.color.cormen_navy_deep))
        enableEdgeToEdge(barra, barra)
        super.onCreate(savedInstanceState)
        archivos = Archivos(this)

        val version = WebViewCompat.getCurrentWebViewPackage(this)?.versionName?.substringBefore('.')?.toIntOrNull() ?: 0
        if (version < MIN_WEBVIEW) return pedirActualizacion()

        val servidor = WebViewAssetLoader.Builder()
            .addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(this))
            .addPathHandler("/entrada/", WebViewAssetLoader.InternalStoragePathHandler(this, archivos.entrada))
            .build()

        WebView.setWebContentsDebuggingEnabled(BuildConfig.DEBUG)
        web = WebView(this).apply {
            setBackgroundColor(getColor(R.color.fondo))
            settings.javaScriptEnabled = true
            settings.domStorageEnabled = true
            settings.mediaPlaybackRequiresUserGesture = false
            settings.allowFileAccess = false
            settings.textZoom = 100
            addJavascriptInterface(Puente(this@MainActivity, archivos, ::entregarPendiente), "ElediAndroid")
            webViewClient = object : WebViewClient() {
                override fun shouldInterceptRequest(view: WebView, request: WebResourceRequest): WebResourceResponse? =
                    servidor.shouldInterceptRequest(request.url)

                override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest) =
                    request.url.host != WebViewAssetLoader.DEFAULT_DOMAIN

                override fun onRenderProcessGone(view: WebView, detail: RenderProcessGoneDetail): Boolean {
                    (view.parent as? ViewGroup)?.removeView(view)
                    view.destroy()
                    val ahora = SystemClock.elapsedRealtime()
                    val seguida = ultimaCaida != 0L && ahora - ultimaCaida < 60_000
                    ultimaCaida = ahora
                    // Una caída suelta se recupera sola; si se repite, se avisa en vez de reintentar sin fin.
                    if (seguida) pedirActualizacion() else recreate()
                    return true
                }
            }
            webChromeClient = object : WebChromeClient() {
                override fun onShowFileChooser(
                    view: WebView, callback: ValueCallback<Array<Uri>>, params: FileChooserParams,
                ): Boolean {
                    respuesta?.onReceiveValue(null)
                    respuesta = callback
                    val tipos = params.acceptTypes.joinToString()
                    if ("audio" in tipos) { selectorAudio.launch("audio/*"); return true }
                    selector.launch(PickVisualMediaRequest(when {
                        "video" !in tipos -> PickVisualMedia.ImageOnly
                        "image" !in tipos -> PickVisualMedia.VideoOnly
                        else -> PickVisualMedia.ImageAndVideo
                    }))
                    return true
                }
            }
        }
        val raiz = FrameLayout(this).apply {
            setBackgroundColor(getColor(R.color.cormen_navy_deep))
            addView(web)
        }
        ViewCompat.setOnApplyWindowInsetsListener(raiz) { v, w ->
            val b: Insets = w.getInsets(
                WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout() or WindowInsetsCompat.Type.ime(),
            )
            v.setPadding(b.left, b.top, b.right, b.bottom)
            WindowInsetsCompat.CONSUMED
        }
        setContentView(raiz)

        onBackPressedDispatcher.addCallback(this) {
            web.evaluateJavascript("window.eledi ? eledi.atras() : false") { if (it != "true") moveTaskToBack(true) }
        }
        if (savedInstanceState == null) recibir(intent)
        web.loadUrl("https://${WebViewAssetLoader.DEFAULT_DOMAIN}/assets/index.html")
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        if (::web.isInitialized) recibir(intent)
    }

    override fun onDestroy() {
        if (::web.isInitialized) web.destroy()
        soltarBorrador()
        hiloIA.shutdown()
        super.onDestroy()
    }

    private fun recibir(intent: Intent) {
        val uri = when (intent.action) {
            Intent.ACTION_SEND -> IntentCompat.getParcelableExtra(intent, Intent.EXTRA_STREAM, Uri::class.java)
            Intent.ACTION_VIEW, Intent.ACTION_EDIT -> intent.data
            else -> null
        } ?: return
        // Solo contenido de otras apps: nunca rutas de archivos ni nuestro propio proveedor.
        if (uri.scheme != "content" || uri.authority == "$packageName.archivos") return
        thread {
            val f = archivos.importar(uri)
            runOnUiThread {
                if (f == null) return@runOnUiThread avisar()
                pendiente = JSONArray(listOf(f.first.name, f.second)).toString()
                if (paginaLista) entregarPendiente()?.let {
                    val a = JSONArray(it)
                    web.evaluateJavascript("eledi.recibir(${JSONObject.quote(a.getString(0))},${JSONObject.quote(a.getString(1))})", null)
                }
            }
        }
    }

    @Synchronized
    private fun entregarPendiente(): String? {
        paginaLista = true
        return pendiente.also { pendiente = null }
    }

    fun borrar(id: Int, base64: String) = hiloIA.execute {
        val r = borrador.borrar(Base64.decode(base64, Base64.DEFAULT))
        val dato = r?.let { "'" + Base64.encodeToString(it, Base64.NO_WRAP) + "'" } ?: "null"
        runOnUiThread { if (!isDestroyed) web.evaluateJavascript("eledi.borrado($id,$dato)", null) }
    }

    fun soltarBorrador() { if (!hiloIA.isShutdown) hiloIA.execute { borrador.soltar() } }

    fun mantenerPantalla(si: Boolean) = runOnUiThread {
        if (si) window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        else window.clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
    }

    private fun pedirActualizacion() {
        AlertDialog.Builder(this).setTitle(R.string.webview_titulo).setMessage(R.string.webview_texto)
            .setPositiveButton(R.string.cerrar) { _, _ -> finish() }.setCancelable(false).show()
    }

    private fun avisar() = Toast.makeText(this, R.string.sin_archivo, Toast.LENGTH_LONG).show()

    private companion object {
        /** Primera versión con todo lo que usa la app web (Canvas roundRect). */
        const val MIN_WEBVIEW = 99

        /** Momento de la última caída del motor web; sobrevive a recreate(). */
        var ultimaCaida = 0L
    }
}
