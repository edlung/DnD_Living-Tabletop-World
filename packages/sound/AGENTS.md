# The table's sound (`@ltw/sound`)

Real hits since 2026-11-30 (owner): `audio.ts` plays one recorded impact per bounce a throw reports
(time, loudness from speed, pan from position; pitch and weight from the die's size on screen, `voiceOf`:
one big die low and heavy, the small dice of a handful higher and lighter). The hits are cut from
CC0 recordings (Kenney, Casino Audio 1.1) by `scripts/dice-sound/cut-hits.ts` into `hits-data.ts`
(generated, a separate lazy chunk). The Stage 510 synthesized impacts remain the fallback until the hits
are decoded. It also plays the chime, and owns the one `AudioContext`, created
or resumed on the first press (`unlockAudio`, `listenForUnlock`) with the switch's events
(`soundOut`, `onSoundChange`). Used by `apps/table`; no React, no network.
