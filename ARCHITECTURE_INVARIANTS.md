# Living Tabletop World — Architecture Invariants v1.0 (the offline table)

These are product contracts. Agents MUST NOT weaken them without an explicit ADR approved by the project owner.
Since offline Stage 1270 (2026-11-29, `docs/adr/0076-offline-table.md` §3) the product is the table
client alone: the DM's book, the TV, the dice and the player's screen, with no server and no AI.

1. **NO KNOWLEDGE LEAKAGE.** The TV shows only what the DM sends to it, never the DM's text, a difficulty, a secret or a creature's hit points; a player's phone holds only its own hero.
2. **DETERMINISTIC RULES STAY DETERMINISTIC.** A die's value comes from the device's cryptographic random source, fairly (no modulo bias); the 3D throw lands on that value and never decides it.
3. **VISUAL STATE IS NOT GAME STATE.** What a screen draws (a token's place, a throw's animation) never changes a number the table keeps.
4. **FULL DATA REMAINS REACHABLE.** The book holds every word of its campaign; nothing the DM needs is hidden behind a summary.
5. **PLAYER AGENCY IS PRESERVED.** Legal suboptimal choices remain legal.
6. **NOTHING AT THE TABLE NEEDS THE INTERNET.** After the first open the app, its books and its state work with the network off; the book and the TV talk inside the device, never over a network — unless the DM turns on a TV on another device (ADR 0092), which gets over the relay only what the table sees, without a number of hit points. One extra uses it when it is there (ADR 0077, 0078, 0084, 0088, 0091, 0095–0097): a player's roll, the hero's hit points and the hero's kept state reach the DM's book over a stateless relay, the book throws the roll on the TV and tells the cards the DM's conditions, the table's level, the heroes' names, whose turn it is in the fight, what the DM hands a player and asks of a phone; without a network the roll stays on the phone, and the DM keeps a hero's hit points by hand when no phone tells them.
7. **THE DEVICE KEEPS ITS OWN STATE.** No account, no analytics, no upload; the table's state leaves the device only as a file the DM saves. One copy goes further (ADR 0088): a hero's kept state from the player's phone to the DM's book at the same table, which gives it back to a phone that lost it; the relay passes it and keeps nothing.
8. **A BOOK PACK IS UNTRUSTED INPUT.** Every path, type, size and id in a `.ltwbook` is checked before a byte is used; a book's words reach markup only escaped.

Retired with the server and the AI (v0.1, kept in git history and in ADRs 0001–0075): the World
Engine as the only writer, AI as proposer and its pipeline and provenance, the knowledge model of
the server, reactions and history as domain events, quests as projections, providers behind
interfaces, clients never calling AI, and the modular monolith.
