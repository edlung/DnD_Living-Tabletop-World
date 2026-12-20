package tech.vardahei.ltw.player

import java.io.File
import org.json.JSONArray
import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

/**
 * The bridge's contract as the shared case table (`apps/native-shim/cases.json`, ADR 0070 §9):
 * the same cases the Swift package's tests read. Their `ltw://table` (iOS's bundled client) is this
 * app's [Origins.TABLE].
 */
class ContractTest {
    private val cases = JSONObject(File(System.getProperty("ltw.cases")!!).readText())
    private val code = cases.getString("code")
    private val table = Regex("(?i)^ltw://table(?=[/#]|$)")

    private fun JSONArray.objects(): List<JSONObject> = (0 until length()).map(::getJSONObject)

    private fun withCode(text: String) = text.replace("CODE", code)

    private fun here(url: String) = table.replace(withCode(url), Origins.TABLE)

    @Test
    fun scannedTextsOpenAHeroOrNothing() {
        for (case in cases.getJSONArray("heroes").objects()) {
            val text = withCode(case.getString("text"))
            val want = if (case.isNull("url")) null else here(case.getString("url"))
            assertEquals(text, want, Origins.hero(text))
        }
    }

    @Test
    fun theGameViewStaysInTheBundledClient() {
        for (case in cases.getJSONArray("navigations").objects()) {
            val url = here(case.getString("url"))
            val want = when (case.getString("where")) {
                "inside" -> Origins.Navigation.INSIDE
                "outside" -> Origins.Navigation.OUTSIDE
                else -> Origins.Navigation.REFUSE
            }
            assertEquals(url, want, Origins.navigation(url))
        }
        assertEquals(Origins.Navigation.REFUSE, Origins.navigation("intent://scan/#Intent;scheme=zxing;end"))
        assertEquals(Origins.Navigation.REFUSE, Origins.navigation("http://appassets.androidplatform.net/"))
    }

    @Test
    fun pageMessagesAreParsedStrictly() {
        for (case in cases.getJSONArray("pageMessages").objects()) {
            val json = case.getString("json")
            val parsed = PageMessage.parse(json)
            if (case.getBoolean("valid")) {
                assert(parsed != null) { "should be read: $json" }
            } else {
                assertNull("should be ignored: $json", parsed)
            }
        }
    }

    @Test
    fun theDmPageSetsTheTvSound() {
        assertEquals(PageMessage.TvSound(true, 60), PageMessage.parse("""{"type":"tv-sound","on":true,"volume":60}"""))
        assertEquals(PageMessage.TvSound(false, 0), PageMessage.parse("""{"type":"tv-sound","on":false,"volume":0}"""))
    }
}
