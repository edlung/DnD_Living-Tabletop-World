# 0083. The night page, the large type, the table's sound

- Status: **Accepted** 2026-12-01 by the owner's choice (`reviews/OWNER_TABLE_NEXT_STAGES_2026-12-01.json`);
  every detail below is the session's (S) and stays the owner's to overrule.
- Amends: docs/OFFLINE_TABLE_PLAN.md §2.4 (large type and a night page) and §3.3 (sound at the TV
  was «a later question»); brings back ADR 0059 §1 (the synthesized soundscapes) for the offline
  table.

## Decision

1. **The night page** is a second set of the book's colours (dark paper, light ink, dimmed
   pictures), switched by «Ночь» among the bookmarks and kept on the device for every book. The
   campaign's own colours sit inline on the book's root, so the night ones are set one level down.
2. **The large type** zooms the pages, the cards and the slips by 1.15 so they are laid out again,
   not scaled as a picture; «Шрифт» among the bookmarks, kept on the device.
3. **The table's sound** is one of five synthesized soundscapes (rain, wind, hearth, crowd, night)
   or silence, chosen in the TV's menu. It plays from the DM's device, the one that feeds the TV:
   one player, so a TV window and the book never double it. It starts after the first press (the
   browsers' rule), follows the book's sound switch, is kept per book and written in the log.
4. Nothing recorded is added: the sound is computed, as ADR 0059 had it.

## Consequences

- A TV on another device's speakers (an Apple TV over AirPlay screen mirroring) hears what the
  device sends; a laptop with HDMI sends it where the system's output is set.
