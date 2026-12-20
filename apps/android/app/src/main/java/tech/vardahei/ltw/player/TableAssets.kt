package tech.vardahei.ltw.player

import android.content.Context
import android.webkit.WebResourceResponse
import java.io.FileNotFoundException
import java.io.IOException

/**
 * The bundled table client (offline Stage 1280): `https://appassets.androidplatform.net/<path>`
 * answered from the app's `table/` assets (`apps/table/dist`, copied in at build time). Paths
 * without a file of their own (`/`, `/display`) get `index.html`; a path that leaves the folder or
 * names no file is a 404. Nothing is fetched from a network.
 */
class TableAssets(private val context: Context) {
    /** The answer for a request of [Origins.TABLE], or null for any other address. */
    fun answer(url: String, path: String?): WebResourceResponse? {
        if (Origins.navigation(url) != Origins.Navigation.INSIDE) return null
        val clean = path.orEmpty().trimStart('/')
        val file = if (clean.isEmpty() || clean == "display") "index.html" else clean
        if (file.split('/').any { it == ".." || it == "." || it.isEmpty() }) return missing()
        return try {
            WebResourceResponse(type(file), if (text(file)) "utf-8" else null, context.assets.open("table/$file")).apply {
                responseHeaders = mapOf("Cache-Control" to "no-cache")
            }
        } catch (_: FileNotFoundException) {
            missing()
        } catch (_: IOException) {
            missing()
        }
    }

    /** Whether the app carries the client at all (a build made without `pnpm run table:build`). */
    fun bundled(): Boolean = try {
        context.assets.open("table/index.html").close()
        true
    } catch (_: IOException) {
        false
    }

    private fun missing() = WebResourceResponse("text/plain", "utf-8", 404, "Not Found", emptyMap(), "".byteInputStream())

    private fun text(file: String) = type(file).let { it.startsWith("text/") || it.endsWith("json") }

    private fun type(file: String): String = when (file.substringAfterLast('.', "").lowercase()) {
        "html" -> "text/html"
        "js", "mjs" -> "text/javascript"
        "css" -> "text/css"
        "json" -> "application/json"
        "webmanifest" -> "application/manifest+json"
        "svg" -> "image/svg+xml"
        "webp" -> "image/webp"
        "png" -> "image/png"
        "jpg", "jpeg" -> "image/jpeg"
        "ico" -> "image/x-icon"
        "woff2" -> "font/woff2"
        "woff" -> "font/woff"
        "ttf" -> "font/ttf"
        "txt" -> "text/plain"
        else -> "application/octet-stream"
    }
}
