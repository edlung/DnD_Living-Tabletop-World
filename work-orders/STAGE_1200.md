# Work Order — Stage 1200: the offline table, the plan and the demo

Authority: the owner's words of 2026-11-29 (`reviews/OWNER_OFFLINE_TABLE_2026-11-29.json`): «Цель
проекта меняется. Убираем все элементы, которые относятся онлайн режиму. Оставляем только оффлайн
возможность игры. … Сделай демо для мастера и игрока.» Program `docs/OFFLINE_TABLE_PLAN.md`; ADR
0076 (proposed). Branch `claude/brave-lovelace-m57zme`.

**Ends with a hard stop.** The owner looks at the demo, answers the plan's questions (§11) and opens
the next stages. Nothing of the online product is removed in this stage.

## Deliver

1. **The plan** `docs/OFFLINE_TABLE_PLAN.md`: what the product is after the change; the DM's book
   designed part by part (the owner asked for it); the TV; the dice; the player's screen; what goes
   and what stays, measured in code; the architecture; the invariants; Stages 1200–1290; the
   owner's questions.
2. **ADR 0076**, proposed: the decision, what it supersedes, how the invariants read without a
   server and AI.
3. **The demo** in `docs/design/offline-table/`, a private page of the owner's account, one page for
   three screens:
   - **the DM's book** of two campaigns in their own styles (`marrow-crown`, dark fantasy;
     `lighthouse`, family): every part of the plan's §2 with the campaign's real text, bookmarks,
     the ribbon, the dice tray, the TV's miniature;
   - **the TV**: a second window of the same device (or the TV in the DM's tab, or a corner
     preview), every view of the plan's §3, the DM's public dice over the dimmed picture;
   - **the player's screen**: the hero's card in the campaign's style with dice over the dimmed
     card, the hero chosen or opened from the DM's QR code.
   Data and pictures cut from the repository by the demo's tool; the dice are the product's own
   engine and sound, imported unchanged.
4. `docs/design/offline-table/README.md`; `reports/STAGE_1200_COMPLETION.md`; the record of the
   owner's words; the workflow, context map and AGENTS entries.

## Checks

A browser walk of every screen at 1440×900, 1024×768 and 390×844 with screenshots looked at; the
TV in a second window following the book; dice private, public and on the phone; no request to
any other host; no horizontal scroll on the phone; the demo's own type check and lint; the
repository's format, lint, type and context-budget checks.

## Boundaries

No product code, contract, package or migration changes. No paid provider calls; no text or picture
generated. Nothing is merged, deployed or switched off.
