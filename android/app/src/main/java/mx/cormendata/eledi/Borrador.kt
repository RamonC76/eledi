package mx.cormendata.eledi

import ai.onnxruntime.OnnxTensor
import ai.onnxruntime.OrtEnvironment
import ai.onnxruntime.OrtSession
import android.app.ActivityManager
import android.content.Context
import android.util.Log
import java.io.FileInputStream
import java.nio.ByteBuffer
import java.nio.ByteOrder
import java.nio.FloatBuffer
import java.nio.channels.FileChannel

/** Borrador mágico: rellena una zona con la red LaMa, dentro del teléfono. Se usa desde un solo hilo. */
class Borrador(private val contexto: Context) {
    private var sesion: OrtSession? = null

    /**
     * Recibe LADO×LADO píxeles RGBA, con A = 255 en lo que hay que borrar, y devuelve los RGB ya rellenados.
     * Devuelve null si el teléfono no puede con el modelo; la página usa entonces el relleno básico.
     */
    fun borrar(rgba: ByteArray): ByteArray? {
        if (rgba.size != PIXELES * 4 || !hayMemoria()) return null
        return try {
            rellenar(rgba)
        } catch (e: Exception) {
            Log.w("Eledi", "Borrador mágico no disponible", e)
            null
        } catch (e: LinkageError) {
            Log.w("Eledi", "Borrador mágico no disponible", e)
            null
        } catch (e: OutOfMemoryError) {
            soltar()
            null
        }
    }

    /** Libera la memoria del modelo, que es mucha, cuando deja de usarse. */
    fun soltar() {
        sesion?.close()
        sesion = null
    }

    private fun rellenar(rgba: ByteArray): ByteArray {
        val entorno = OrtEnvironment.getEnvironment()
        val s = sesion ?: abrir(entorno).also { sesion = it }
        val imagen = flotantes(PIXELES * 3)
        for (c in 0 until 3) for (i in 0 until PIXELES) imagen.put((rgba[i * 4 + c].toInt() and 255) / 255f)
        val mascara = flotantes(PIXELES)
        for (i in 0 until PIXELES) mascara.put(if (rgba[i * 4 + 3].toInt() and 255 > 127) 1f else 0f)
        imagen.rewind()
        mascara.rewind()
        val n = LADO.toLong()
        OnnxTensor.createTensor(entorno, imagen, longArrayOf(1, 3, n, n)).use { ti ->
            OnnxTensor.createTensor(entorno, mascara, longArrayOf(1, 1, n, n)).use { tm ->
                s.run(mapOf("image" to ti, "mask" to tm)).use { r ->
                    val f = (r[0] as OnnxTensor).floatBuffer
                    return ByteArray(PIXELES * 3) { (f.get(it % 3 * PIXELES + it / 3) * 255f + .5f).toInt().coerceIn(0, 255).toByte() }
                }
            }
        }
    }

    private fun abrir(entorno: OrtEnvironment): OrtSession {
        // El modelo va sin comprimir en el APK, así que se lee directamente de él.
        val modelo = contexto.assets.openFd("borrador.onnx").use { a ->
            FileInputStream(a.fileDescriptor).channel.use { it.map(FileChannel.MapMode.READ_ONLY, a.startOffset, a.declaredLength) }
        }
        return OrtSession.SessionOptions().use { o ->
            o.setIntraOpNumThreads(Runtime.getRuntime().availableProcessors().coerceIn(1, 4))
            o.setCPUArenaAllocator(false)
            o.setMemoryPatternOptimization(false)
            entorno.createSession(modelo, o)
        }
    }

    private fun hayMemoria(): Boolean {
        val m = ActivityManager.MemoryInfo()
        val gestor = contexto.getSystemService(ActivityManager::class.java)
        gestor.getMemoryInfo(m)
        return !gestor.isLowRamDevice && !m.lowMemory && (sesion != null || m.availMem > MEMORIA_MINIMA)
    }

    private fun flotantes(n: Int): FloatBuffer = ByteBuffer.allocateDirect(n * 4).order(ByteOrder.nativeOrder()).asFloatBuffer()

    companion object {
        const val LADO = 512
        private const val PIXELES = LADO * LADO
        private const val MEMORIA_MINIMA = 900L * 1024 * 1024
    }
}
