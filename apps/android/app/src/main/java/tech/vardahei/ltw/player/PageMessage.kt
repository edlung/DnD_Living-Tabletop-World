package tech.vardahei.ltw.player

import org.json.JSONException
import org.json.JSONObject
import org.json.JSONTokener

/**
 * What the page asks of the shell, protocol version 1 (docs/adr/0070-native-apps.md §2). A message
 * is parsed strictly: an unknown type or a field of the wrong kind is ignored, nothing the page
 * wrote reaches anything that acts on it except these values.
 */
sealed interface PageMessage {
    data object Ready : PageMessage
    data class Haptic(val kind: Kind) : PageMessage {
        enum class Kind { ALERT, DICE }
    }
    data class Awake(val on: Boolean) : PageMessage
    data class Waiting(val count: Int) : PageMessage
    data object Scan : PageMessage
    data object Server : PageMessage
    data class BackResult(val handled: Boolean, val id: Long?) : PageMessage
    data class TvCode(val code: String) : PageMessage
    data class TvPaired(val campaign: String?) : PageMessage
    data object TvUnpaired : PageMessage
    data object TvForget : PageMessage

    /** LTW DM's page sets its TV's sound (0–100); read here as on iOS, and nothing follows. */
    data class TvSound(val on: Boolean, val volume: Int) : PageMessage

    /** The local table client (offline Stage 1230): its book on the TV; read as on iOS, LTW DM's. */
    data class TableTv(val book: String) : PageMessage

    /** A table client's message between the DM's book and its TV, passed on unread. */
    data class TableState(val data: String) : PageMessage

    companion object {
        private const val MAX_LENGTH = 1024
        private const val TABLE_LIMIT = 65_536
        private val BOOK_ID = Regex("^[a-z0-9][a-z0-9-]{0,63}$")
        private val PAIRING_CODE = Regex("^[A-HJKMNP-Z2-9]{8}$")
        private val CAMPAIGN_ID = Regex("^[A-Za-z0-9._:-]{1,128}$")

        fun parse(text: String): PageMessage? {
            if (text.isEmpty() || text.length > TABLE_LIMIT) return null
            val tokener = JSONTokener(text)
            val json = try {
                tokener.nextValue().also { if (tokener.nextClean() != 0.toChar()) return null }
            } catch (_: JSONException) {
                return null
            }
            if (json !is JSONObject) return null
            if (json.opt("type") != "table-state" && text.length > MAX_LENGTH) return null
            return when (json.opt("type")) {
                "ready" -> Ready
                "haptic" -> when (json.opt("kind")) {
                    "alert" -> Haptic(Haptic.Kind.ALERT)
                    "dice" -> Haptic(Haptic.Kind.DICE)
                    else -> null
                }
                "awake" -> (json.opt("on") as? Boolean)?.let(::Awake)
                "waiting" -> whole(json.opt("count"), 0..99)?.let(::Waiting)
                "scan" -> Scan
                "server" -> Server
                "back-result" -> backResult(json)
                "tv-code" -> (json.opt("code") as? String)?.takeIf(PAIRING_CODE::matches)?.let(::TvCode)
                "tv-paired" -> when (val campaign = json.opt("campaign")) {
                    null -> TvPaired(null)
                    is String -> campaign.takeIf(CAMPAIGN_ID::matches)?.let(::TvPaired)
                    else -> null
                }
                "tv-unpaired" -> TvUnpaired
                "tv-forget" -> TvForget
                "tv-sound" -> {
                    val on = json.opt("on") as? Boolean
                    val volume = whole(json.opt("volume"), 0..100)
                    if (on != null && volume != null) TvSound(on, volume) else null
                }
                "table-tv" -> (json.opt("book") as? String)?.takeIf(BOOK_ID::matches)?.let(::TableTv)
                "table-state" -> (json.opt("data") as? String)?.takeIf { it.isNotEmpty() }?.let(::TableState)
                else -> null
            }
        }

        private fun backResult(json: JSONObject): BackResult? {
            val handled = json.opt("handled") as? Boolean ?: return null
            return when (val id = json.opt("id")) {
                null -> BackResult(handled, null)
                is Int -> id.takeIf { it >= 0 }?.let { BackResult(handled, it.toLong()) }
                is Long -> id.takeIf { it >= 0 }?.let { BackResult(handled, it) }
                else -> null
            }
        }

        /** A whole number within a range, written as one: no fraction, no text, no boolean. */
        private fun whole(value: Any?, range: IntRange): Int? = when (value) {
            is Int -> value.takeIf { it in range }
            is Long -> value.takeIf { it in range }?.toInt()
            else -> null
        }
    }
}
