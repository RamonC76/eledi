package mx.cormendata.eledi

import android.content.ContentValues
import android.content.Context
import android.graphics.Bitmap
import android.graphics.ImageDecoder
import android.net.Uri
import android.provider.MediaStore
import android.util.Log
import java.io.File
import java.io.OutputStream
import java.util.concurrent.ConcurrentHashMap
import java.util.concurrent.atomic.AtomicInteger
import kotlin.math.max

/** Entrada desde otras apps y salida hacia la galería. */
class Archivos(private val ctx: Context) {
    val entrada = File(ctx.cacheDir, "entrada").apply { mkdirs() }

    private class Salida(val uri: Uri, val tipo: String, val flujo: OutputStream)
    private val abiertas = ConcurrentHashMap<Int, Salida>()
    private val cuenta = AtomicInteger()

    /** WebView no sabe leer HEIC, el formato de foto de muchos teléfonos. */
    fun necesitaConversion(uri: Uri) = tipo(uri).let { it.contains("heic") || it.contains("heif") }

    private fun tipo(uri: Uri) = ctx.contentResolver.getType(uri).orEmpty().lowercase()

    /** Copia el archivo a la caché y devuelve su ruta y tipo, o null si no se puede leer. */
    fun importar(uri: Uri): Pair<File, String>? = try {
        val tipo = tipo(uri)
        entrada.listFiles()?.forEach { it.delete() }
        when {
            necesitaConversion(uri) -> {
                val f = nuevo("jpg")
                val foto = ImageDecoder.decodeBitmap(ImageDecoder.createSource(ctx.contentResolver, uri)) { d, info, _ ->
                    d.allocator = ImageDecoder.ALLOCATOR_SOFTWARE
                    val lado = max(info.size.width, info.size.height)
                    if (lado > LADO_MAX) d.setTargetSize(
                        max(1, info.size.width * LADO_MAX / lado), max(1, info.size.height * LADO_MAX / lado),
                    )
                }
                f.outputStream().use { foto.compress(Bitmap.CompressFormat.JPEG, 95, it) }
                foto.recycle()
                f to "image/jpeg"
            }
            tipo.startsWith("image/") || tipo.startsWith("video/") -> {
                val f = nuevo("bin")
                ctx.contentResolver.openInputStream(uri)!!.use { e -> f.outputStream().use { e.copyTo(it) } }
                f to tipo
            }
            else -> null
        }
    } catch (e: Exception) {
        Log.w("Eledi", "No se pudo importar", e)
        null
    }

    private fun nuevo(ext: String) = File(entrada, "${System.currentTimeMillis()}.$ext")

    fun iniciar(nombre: String, tipoCompleto: String): Int {
        val tipo = tipoCompleto.substringBefore(';')
        val video = tipo.startsWith("video/")
        if (!video && !tipo.startsWith("image/")) return 0
        val coleccion = if (video) MediaStore.Video.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY)
        else MediaStore.Images.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY)
        return try {
            val uri = ctx.contentResolver.insert(coleccion, ContentValues().apply {
                put(MediaStore.MediaColumns.DISPLAY_NAME, File(nombre).name)
                put(MediaStore.MediaColumns.MIME_TYPE, tipo)
                put(MediaStore.MediaColumns.RELATIVE_PATH, if (video) "Movies/Eledi" else "Pictures/Eledi")
                put(MediaStore.MediaColumns.IS_PENDING, 1)
            })!!
            val id = cuenta.incrementAndGet()
            abiertas[id] = Salida(uri, tipo, ctx.contentResolver.openOutputStream(uri)!!)
            id
        } catch (e: Exception) {
            Log.w("Eledi", "No se pudo crear el archivo", e)
            0
        }
    }

    fun escribir(id: Int, datos: ByteArray) = try {
        abiertas.getValue(id).flujo.write(datos)
        true
    } catch (e: Exception) {
        Log.w("Eledi", "No se pudo escribir", e)
        false
    }

    /** Publica el archivo en la galería. Devuelve su dirección y tipo, o null si falla. */
    fun terminar(id: Int): Pair<Uri, String>? = try {
        val s = abiertas.getValue(id)
        s.flujo.close()
        ctx.contentResolver.update(s.uri, ContentValues().apply { put(MediaStore.MediaColumns.IS_PENDING, 0) }, null, null)
        abiertas.remove(id)
        s.uri to s.tipo
    } catch (e: Exception) {
        Log.w("Eledi", "No se pudo terminar", e)
        null
    }

    fun cancelar(id: Int) {
        val s = abiertas.remove(id) ?: return
        runCatching { s.flujo.close() }
        runCatching { ctx.contentResolver.delete(s.uri, null, null) }
    }

    private companion object { const val LADO_MAX = 4096 }
}
