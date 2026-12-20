package tech.vardahei.ltw.player

import java.util.Locale

/**
 * Where the game's view may go and which codes it opens (docs/adr/0070-native-apps.md §1, §4, as
 * amended by offline Stage 1280): the table client is bundled in the app's assets and served at
 * [TABLE] by [TableAssets]; nothing is fetched from a server. The cases are
 * `apps/native-shim/cases.json`, read by the Swift tests too (their `ltw://table` is this app's
 * [TABLE]). The reading of an address is the Swift shell's, line for line.
 */
object Origins {
    /** The bundled table client's origin: WebView's own address for files the app answers. */
    const val TABLE = "https://appassets.androidplatform.net"
    private const val TABLE_HOST = "appassets.androidplatform.net"

    /** The scheme LTW Player opens from a phone's camera: a hero's code from LTW DM. */
    const val PLAYER_SCHEME = "ltwplayer"

    private val HOST = Regex("^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?(\\.[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?)*$")
    private val SCHEME = Regex("^[a-z][a-z0-9+.-]*$")
    private val HERO = Regex("^hero-[A-Za-z0-9_-]{1,4000}(\\.[0-9]{1,2})?$")
    private const val FORBIDDEN = "<>\"{}|\\^`"

    /** Where a navigation of the game's view may go. */
    enum class Navigation { INSIDE, OUTSIDE, REFUSE }

    /** The bundled client stays in the game's view; web addresses open outside; nothing else. */
    fun navigation(url: String): Navigation {
        val parts = split(url) ?: return Navigation.REFUSE
        return when (parts.scheme) {
            "https", "http" -> when {
                parts.host != TABLE_HOST -> Navigation.OUTSIDE
                parts.scheme == "https" && parts.port == null && !parts.hasUserInfo -> Navigation.INSIDE
                else -> Navigation.REFUSE
            }
            else -> Navigation.REFUSE
        }
    }

    /**
     * A scanned or opened text as the bundled client's address of the hero's card it carries
     * (offline Stage 1260: the whole sheet rides in the fragment), or null when it carries none.
     */
    fun hero(text: String): String? {
        val parts = split(text.trim()) ?: return null
        if (parts.scheme !in setOf("https", "http", "ltw", PLAYER_SCHEME)) return null
        if (parts.hasUserInfo || parts.query != null) return null
        val fragment = parts.fragment ?: return null
        return if (HERO.matches(fragment)) "$TABLE/#$fragment" else null
    }

    private data class Parts(
        val scheme: String,
        val hasUserInfo: Boolean,
        val host: String,
        val port: Int?,
        val query: String?,
        val fragment: String?,
    )

    /** `scheme://authority/path?query#fragment`, read strictly; `about:` and `javascript:` are none. */
    private fun split(text: String): Parts? {
        if (text.any { it.code < 0x21 || it.code == 0x7F || it in FORBIDDEN }) return null
        val marker = text.indexOf("://")
        if (marker < 0) return null
        val scheme = text.substring(0, marker).lowercase(Locale.ROOT)
        if (!SCHEME.matches(scheme)) return null
        var rest = text.substring(marker + 3)
        var fragment: String? = null
        rest.indexOf('#').takeIf { it >= 0 }?.let {
            fragment = rest.substring(it + 1)
            rest = rest.substring(0, it)
        }
        var query: String? = null
        rest.indexOf('?').takeIf { it >= 0 }?.let {
            query = rest.substring(it + 1)
            rest = rest.substring(0, it)
        }
        var authority = rest.substringBefore('/')
        val hasUserInfo = '@' in authority
        authority = authority.substringAfterLast('@')
        var host = authority
        var port: Int? = null
        val colon = authority.lastIndexOf(':')
        if (colon >= 0) {
            host = authority.substring(0, colon)
            val digits = authority.substring(colon + 1)
            if (digits.isEmpty() || !digits.all { it in '0'..'9' }) return null
            port = digits.toIntOrNull()?.takeIf { it in 1..65535 } ?: return null
        }
        val name = host.lowercase(Locale.ROOT)
        if (!HOST.matches(name)) return null
        return Parts(scheme, hasUserInfo, name, port, query, fragment)
    }
}
