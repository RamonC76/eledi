package mx.cormendata.eledi

import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import kotlin.math.abs

@RunWith(AndroidJUnit4::class)
class BorradorTest {
    /** Un cuadrado rojo sobre un degradado gris debe desaparecer y dejar el degradado. */
    @Test fun borraUnObjeto() {
        val n = Borrador.LADO
        fun fondo(x: Int) = 90 + x * 80 / n
        val rgba = ByteArray(n * n * 4)
        for (y in 0 until n) for (x in 0 until n) {
            val rojo = x in 220 until 290 && y in 220 until 290
            val marcado = x in 210 until 300 && y in 210 until 300
            val i = (y * n + x) * 4
            rgba[i] = (if (rojo) 220 else fondo(x)).toByte()
            rgba[i + 1] = (if (rojo) 20 else fondo(x)).toByte()
            rgba[i + 2] = (if (rojo) 20 else fondo(x)).toByte()
            rgba[i + 3] = (if (marcado) 255 else 0).toByte()
        }
        val b = Borrador(InstrumentationRegistry.getInstrumentation().targetContext)
        val r = b.borrar(rgba)
        b.soltar()
        assertNotNull("el modelo no se pudo ejecutar", r)
        assertEquals(n * n * 3, r!!.size)
        var suma = 0L
        for (y in 220 until 290) for (x in 220 until 290) for (c in 0 until 3)
            suma += abs((r[(y * n + x) * 3 + c].toInt() and 255) - fondo(x))
        val error = suma / (70.0 * 70 * 3)
        android.util.Log.i("EledPrueba", "error medio $error")
        assertTrue("error medio $error", error < 12)
    }
}
