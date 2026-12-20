# 0076. The offline table: a local product with no server

- Status: **Accepted** 2026-11-29. The direction is the owner's (`reviews/OWNER_OFFLINE_TABLE_2026-11-29.json`:
  «Цель проекта меняется. Убираем все элементы, которые относятся онлайн режиму. Оставляем только
  оффлайн возможность игры.»); accepted with the owner's answers to `docs/OFFLINE_TABLE_PLAN.md` §11, the
  stages 1210–1260 and the word «Делай слияние. Удаляй онлайн части.» with the answer "Remove
  everything" (the studio's scripts go with the server; Stage 1270). Points marked (S) are the
  session's and stay the owner's to overrule.
- Supersedes: ADR 0044 (online play) and decision 1 of `docs/FULL_GAME_PLAN.md`
  ("offline" as one room on the VPS); ADR 0061 (local mode, the server on the DM's laptop); the
  server-bound parts of ADRs 0033 (live session), 0036 and 0041 (sign-in and accounts), 0037 (the
  deployment), 0042 (the paired table display), 0060 (voice), 0073 §1–2 (error reports, pause asks)
  and 0075 §10–§13 (the shelf of accounts and the manuscript workshop). Amends
  `ARCHITECTURE_INVARIANTS.md` as §3 says.
- Context: the product is an online virtual table: a server with accounts, live sessions, a
  paired table display, chat and voice, AI for authoring and for the table, deployed on a VPS. The
  owner now wants only play at one table in one room: the DM's book, the TV, dice for the DM and for
  everyone, and a player's card with dice (`docs/OFFLINE_TABLE_PLAN.md`).

## Decision

### 1. What the product is

1. **Four parts, no server**: the DM's book (the whole campaign as a book; the interface is the
   book), the TV (a second screen of the DM's device showing what the DM sends), the dice (for the
   DM alone or for everyone on the TV, falling over its dimmed picture) and the player's screen (the
   hero's card in the campaign's style, with dice).
2. **Nothing at the table needs the internet** or another device: the TV is drawn by the DM's
   device; a player's phone holds its hero alone. (S) Players' rolls stay on their phones (plan
   §11.2).
3. **The book's anatomy** is the plan's §2: front matter, the evenings (opening, scenes, ending),
   then World, People, Heroes, Fights, Clues and handouts, Reference; the left page is read, the
   right page is the table; bookmarks, the ribbon, the dice tray at the foot, the TV's miniature.
4. **Every book in its own campaign's style** (ADR 0075 §1, kept): binding, paper, icons, ribbon,
   tray, accent and lettering from that campaign's materials; the player's card too.

### 2. What goes and what stays

1. Goes (Stage 1270, after the local product covers the four parts): the server, the database and
   its migrations, the deployment and local mode, sign-in and accounts, live sessions, invitations,
   chat, voice, cheers, pause asks, error reports to a server, the paired display, the workshop and
   its AI co-author, AI at runtime, image spending, and the tests that need them.
2. Stays: every book's content and pictures, the dice engine and its sound, the deterministic rules
   and the combat package where a fight needs them, the catalogues and their art, the themes and
   fonts, the native shells (fed locally). Amended 2026-11-29 (Stage 1270, the owner's "Remove
   everything"): the studio's pipeline goes too, with the rules, combat, contracts and domain
   packages it needed; the 53 books stay as finished data (`fixtures/campaign-library/`,
   `campaigns/`) and keep turning into packs (`scripts/table-packs/`). A new book later needs a
   small tool of its own.
3. (S) Built beside, then removed (plan §10), so the product is never half broken.

### 3. Invariants for a product with no server and no AI

1. **Kept and restated for the table** (today's numbers in brackets).
   - No knowledge leakage [5]: the TV shows only what the DM sends and never the DM's text, a
     difficulty, a secret or a number of hit points; a player's phone holds only its hero.
   - Deterministic rules stay deterministic [8]; a die's value comes from the device's
     cryptographic random source and the 3D throw lands on it — the animation never decides a
     number.
   - Visual state is not world state [14]; full data remains reachable [19]: the book holds every
     word of its campaign; player agency is preserved [20].
2. **Retired with the server and the AI**: 1–4, 6, 7, 9–13 and 15–18 (the World Engine as the only
   writer, the knowledge model, AI as proposer and its pipeline and provenance, reactions and history
   as domain events, quests as projections) and 21–23 (providers behind interfaces, clients never
   calling AI, the modular monolith). The history of ADRs 0001–0075 keeps them as written.
3. `ARCHITECTURE_INVARIANTS.md` is rewritten in Stage 1270 (done 2026-11-29): until the online
   product was removed, its invariants held for it.

### 4. Devices and the TV

1. The DM's device is an iPad with LTW DM or a laptop's browser (plan §11.1). The TV is its second
   screen: HDMI, AirPlay, a cast. The book and the TV talk inside the device (window messages, a
   broadcast channel, the iPad shell's bridge), never over a network.
2. Books are packs (a book's JSON and its pictures) installed with the app or added once; state
   lives on the device with export and import as a file. No account, no analytics.

## Consequences

- The product becomes much smaller and plays where there is no internet; nothing at the table can
  fail because a server or a provider is down.
- Remote play, the AI at the table and the online Chronicle are gone; a table that wants them has
  no way back except an older build.
- Players' rolls do not reach the TV in this design; the table says them aloud.
- The deployment, its backups and its runbook are retired; the VPS is the owner's to switch off.
