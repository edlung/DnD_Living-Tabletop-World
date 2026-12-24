# ADR 0125 — The light of the table

Status: Accepted (the owner's answer of 2026-12-24: «Поработай над эффектами, тенями, геометрией, мягким светом, атмосферой»; the
details are the session's). Work order `work-orders/GRIMOIRE_11_2026-12-24.md`.

## Context

The TV shows the Master's Book as a table: flat painted pictures set into a space of WebGL 2 (`apps/table/src/grimoire/world`). Until
step 11 a lamp lit every picture evenly, a shadow was one black silhouette, the altarpiece was a flat sheet, a fight's blow could be
read and not seen. Every picture is made by the image model; none may be drawn by code.

## Decision

1. **The light is worked out from the pictures there are.** `facts.ts` reads a small copy of each picture once: where its flames are,
   what its base stands on, what light it would throw. Lamps shine from their own flames; the painting in the altarpiece lights the wood
   and the figures' backs in its own colour; the eye gets used to every material (`used` in `stage.ts`), so a white table does not burn
   out and a black one is not lost. No campaign has light settings of its own beyond its dress.
2. **Relief is the slope of the paint** (`PIECE_FRAG`): lighter stands higher, a figure is round towards its edge.
3. **A shadow takes away its own lamp's light only** (`shade.ts`). The first three lamps have a colour each on one sheet of half the
   glass's size; a figure turns its shape to every lamp; the shadow is sharp at the foot, soft far away, and climbs the altarpiece. The
   fourth colour is the dark under a foot. The dark along the altarpiece and round a board is worked out in the wood itself.
4. **Geometry.** The altarpiece is bent where its wings are hinged (`tv/altar.ts`); the paintings lie behind the carving; a figure's base
   stands on the middle of its square, with the ring of the turn under it; the eye leans a little and shows the depth.
5. **The air** is the campaign's (`tv/air.ts`): its dusk by the kind of its letters, its mist by what hangs in the air.
6. **Deeds are light** (`tv/deeds.ts`, `bursts.ts`): a blow, a fall, a healing, a spell, a turn. They are found by comparing two states
   of the fight. For that the state sent to a TV carries `struck`: on whom the last blows of the round fell and from whom, up to eight,
   with a counter. **It says that a blow landed, never how hard, and nothing of what is left** (`remote/struck.ts`, read field by field on
   a far TV). The master says it aloud at the same moment; before, a second blow on a wounded foe left no trace on the TV.
7. **The glass** (`after.ts`): bright places bleed a soft light; one place burns out highlights, darkens the edge, adds a grain.
8. **A slow device shows less** (`pace.ts`, unchanged): from the second step down no relief, glow, mist or mirror, a smaller sheet of shadows
   with fewer points. Where a device cannot keep light brighter than white, the sheets are of eight bits. Calm motion: no flicker, lean,
   shake, mist drift or bursts; what happened is seen by how it ended.
9. **The book and the phone** have one lamp beyond the left shoulder (`styles/light.css`), in the colour of the campaign's lamps. The light lies
   on the paper under the words, never over them.

## Consequences

- A new picture needs nothing: its flames, base and light are read from it. A figure whose foot is cut off stands a little wrong.
- A frame costs about one and a half times what it did (1920 × 1080 on the development Mac: 290 frames a second without the screen's limit
  instead of 455 in a scene, 211 instead of 309 in a fight).
- An older TV page that hears `struck` ignores it; an older book sends none, and the table then shows only what changes a figure's mark.

## Rejected

Ready light maps and normal maps drawn by the image model for some 3,000 pictures (weight, and one more thing to keep in step); a 3D
engine with models of the figures (the painted figures are the look he chose); telling the TV the size of a blow to make a stronger flash
(hit points stay in the book).
