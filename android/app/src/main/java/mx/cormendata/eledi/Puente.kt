package mx.cormendata.eledi

import android.content.Intent
import android.util.Base64
import android.webkit.JavascriptInterface

/** Funciones que la página puede llamar como window.ElediAndroid. */
class Puente(
    private val actividad: MainActivity,
    private val archivos: Archivos,
    private val pendiente: () -> String?,
) {
    /** La página ya cargó. Devuelve el archivo recibido de otra app, si lo hay. */
    @JavascriptInterface fun listo(): String? = pendiente()

    @JavascriptInterface fun iniciar(nombre: String, tipo: String): Int = archivos.iniciar(nombre, tipo)

    @JavascriptInterface fun parte(id: Int, base64: String): Boolean =
        archivos.escribir(id, Base64.decode(base64, Base64.DEFAULT))

    @JavascriptInterface fun terminar(id: Int, compartir: Boolean): Boolean {
        val (uri, tipo) = archivos.terminar(id) ?: return false
        if (compartir) actividad.runOnUiThread {
            val envio = Intent(Intent.ACTION_SEND).setType(tipo).putExtra(Intent.EXTRA_STREAM, uri)
                .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
            actividad.startActivity(Intent.createChooser(envio, actividad.getString(R.string.compartir)))
        }
        return true
    }

    @JavascriptInterface fun cancelar(id: Int) = archivos.cancelar(id)

    /** Borra una zona con IA. La respuesta llega a eledi.borrado(id, base64), o null si no se pudo. */
    @JavascriptInterface fun borrar(id: Int, base64: String) = actividad.borrar(id, base64)

    @JavascriptInterface fun soltar() = actividad.soltarBorrador()

    /** Evita que la pantalla se apague mientras se exporta un video. */
    @JavascriptInterface fun pantalla(encendida: Boolean) { actividad.mantenerPantalla(encendida) }
}
