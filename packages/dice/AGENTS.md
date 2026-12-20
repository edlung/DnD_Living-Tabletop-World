# The dice (`@ltw/dice`)

Used by `apps/table`, the table client (moved out of the online client in offline Stage 1210; the
online client left in Stage 1270). Read `src/index.ts`, then only the file the task needs: `solids.ts` (geometry and label
slots), `landing.ts` (which slot ends on top, relabelling so the value shows), `mesh.ts` (bevelled
three.js geometry with face UVs), `simulate.ts` (cannon-es throw recorded as frames and hits). The
knocks are `@ltw/sound`.

Values are never decided here: a throw is simulated first and the die's labels are set so the
face that lands on top shows the value the caller already rolled (fair by construction, plan §4.3).
Keep this package free of React, campaign data and network access.
