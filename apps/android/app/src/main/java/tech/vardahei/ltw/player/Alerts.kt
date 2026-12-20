package tech.vardahei.ltw.player

import android.content.Context
import android.os.Build
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager

/**
 * The alert the page cannot give alone (docs/adr/0070-native-apps.md §5): a vibration. The
 * offline table sends no `waiting`, so the app shows no notifications (offline Stage 1280).
 */
class Alerts(private val context: Context) {
    fun haptic(kind: PageMessage.Haptic.Kind) {
        val vibrator = vibrator() ?: return
        if (!vibrator.hasVibrator()) return
        val effect = when (kind) {
            PageMessage.Haptic.Kind.ALERT ->
                VibrationEffect.createWaveform(longArrayOf(0, 160, 80, 160), -1)
            PageMessage.Haptic.Kind.DICE ->
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                    VibrationEffect.createPredefined(VibrationEffect.EFFECT_TICK)
                } else {
                    VibrationEffect.createOneShot(18, VibrationEffect.DEFAULT_AMPLITUDE)
                }
        }
        vibrator.vibrate(effect)
    }

    private fun vibrator(): Vibrator? = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
        context.getSystemService(VibratorManager::class.java)?.defaultVibrator
    } else {
        @Suppress("DEPRECATION")
        context.getSystemService(Vibrator::class.java)
    }
}
