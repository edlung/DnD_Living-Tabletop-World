# Checkpoint handoff · table playtest, retest 2

| Field          | Value                                                                                                                                                                                                                                                      |
| -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Gate           | Local owner playtest follow-up, 12 December 2026                                                                                                                                                                                                           |
| Type           | RETEST 2, outside the numbered roadmap                                                                                                                                                                                                                     |
| Revision       | `594533c8b789cddeadaf3f224912bf13e270b849` with local changes on `claude/lighthouse-fixes-main`                                                                                                                                                            |
| Prior evidence | `reports/TABLE_PLAYTEST_2026-12-12.md` and `handoffs/TABLE_PLAYTEST_2026-12-12.md`, preserved at their previous identity                                                                                                                                   |
| Scope          | `work-orders/TABLE_PLAYTEST_2026-12-12_RETEST_2.md`, continuation of the same 01–20 review                                                                                                                                                                 |
| Report         | `reports/TABLE_PLAYTEST_2026-12-12_RETEST_2.md`                                                                                                                                                                                                            |
| Session        | GPT-6, one session. No external reviewer or human sign-off                                                                                                                                                                                                 |
| Authorization  | Owner «Продолжаем». Local work only, no new design approval, publication, merge, rollout or future stage                                                                                                                                                   |
| Manifest       | `reports/TABLE_PLAYTEST_2026-12-12_RETEST_2.sha256`, SHA-256 `ab1e83d2fdf74692216c64ae32cbd7d6a877817dba8a2b1a568b6456b8708266`. 93 files including the prior frozen evidence. The new report, this handoff and the manifest itself are outside its count. |
| Status         | AWAITING_OWNER_DISPOSITION                                                                                                                                                                                                                                 |

## Objective and authoritative documents

A player should be able to finish a turn and a DM should know whom to wait for. A late card, an undo or a level correction must preserve the player's decisions. Protect unpublished DM information from the shared screen. Keep offline play available.

`ARCHITECTURE_INVARIANTS.md`, `AGENT_WORKFLOW.md`, `docs/PROJECT_WORKFLOW.md`, both local playtest orders, `apps/table/AGENTS.md`, `apps/relay/AGENTS.md`, `tests/AGENTS.md` and ADRs 0076, 0077, 0078, 0091, 0092, 0095 and 0096 apply. This is a local follow-up outside the historical gates in `docs/GATE_COVERAGE.md`. It introduces no new product surface or roadmap checkpoint.

## Coverage ledger and personas

| Surface        | Reproduction                                                                                       | Coverage and remaining gap                                                                                                                                                                               |
| -------------- | -------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| DM             | Lighthouse title, heroes, story, fight, tray, closing pages                                        | Six orders of the islands, 29 authored choices, four beacon decisions. Separate fight, restore and level checks. No physical interaction acceptance.                                                     |
| Player         | Independent Finn, Tess and Mika sheets, duplicate Finn and a different room                        | Consent, 0 HP, requested saves, skip, reconnect, slot expenditure, rest, coin and item, pause, private throw, old level code. Real scanning, concurrent physical devices and screen readers remain open. |
| Shared screen  | Remote TV component listening in the test room                                                     | State and public rolls without request identifiers, actual HP, AC or DC. 18 selected cards matched the TV text. Layout, sound and animation unverified.                                                  |
| Relay          | Room HTTP and SSE plus saved-table routes in the two original test suites                          | Node request and response streams in memory. The original test bodies are checked for equality. Real TCP, proxy behavior, browser EventSource reconnect and mixed versions remain open.                  |
| CLI and traces | `verify.mjs`, `ui.mjs`, `voyages.mjs`, `party.mjs`, `advance.mjs`, `extras.mjs`, `relay-tests.mjs` | Synthetic content and isolated storage only. All 54 package IDs match the local build catalogue. No live route, remote storage or external messages.                                                     |

## Start and reproduce

Use a clean checkout at the stated revision with project dependencies, Node 25.8.1, pnpm 11.11.0 and the test browsers. Apply the complete patch once, or apply only the incremental patch to the original retest 1 state. In the existing working tree both are already included. Set `QA` to the unpacked companion folder, with Happy DOM 21.0.4 installed there. Run the harness sequentially from the checkout, separately from validation.

```sh
shasum -a 256 -c reports/TABLE_PLAYTEST_2026-12-12_RETEST_2.sha256
pnpm run table:packs
pnpm build
pnpm run table:floor
node "$QA/verify.mjs"
node "$QA/ui.mjs"
node "$QA/ui.mjs" --route
node "$QA/party.mjs"
node "$QA/advance.mjs"
node "$QA/extras.mjs"
node "$QA/voyages.mjs"
node "$QA/relay-tests.mjs"
pnpm validate
```

## Validation run

| Check                                                                               | Result                                                                                                                                                                                                                                        |
| ----------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm validate`                                                                     | FAIL at unit stage. Format, ESLint, both TypeScript checks and the context budget passed. 552 active files within budget. 663 tests passed and 14 failed on the socket-based path. Vitest reported 13 listen errors, all `EPERM` on loopback. |
| Unit suites excluding the two socket files                                          | PASS, 663 in 97 files                                                                                                                                                                                                                         |
| Separate `relay-tests.mjs`                                                          | PASS, 14 in two temporary suites on in-memory HTTP. Original files unchanged.                                                                                                                                                                 |
| `pnpm build` and `pnpm run table:floor`                                             | PASS, client `index-BUdwVgcJ.js`, Lighthouse `bdf4f486cc82`, four files checked                                                                                                                                                               |
| `pnpm run test:table --list`                                                        | 348 cases across 72 files discovered. No browser PASS. Chromium denied Mach port registration. WebKit exited with abort trap 6.                                                                                                               |
| Independent calls to package, UI, route, party, advance, extras and voyages scripts | PASS for local assertions. Separate privacy finding below.                                                                                                                                                                                    |
| `git diff --check` and manifest verification                                        | PASS                                                                                                                                                                                                                                          |

## Adversarial pass and limitations

- Reproduced both contradictory phone guidance and disabled numeric input after an in-progress edit was withdrawn. Retested keyboard dismissal, rejection and acceptance of HP, healing, accepted damage, missed withdrawal on an unmounted card and recovery with the same stored queue.
- Tested auto-failed saves, group and individual requests, stale replies, invalid result types, replay, private rolls and switching away from the originating page. A skip does not invent a die roll. Manual results and a user who disables sharing still require verbal coordination.
- Returned the table from level five to three with a wounded hero and a spent slot. A level-five code followed the book back to three. The offline code still sets the starting minimum. Two sheets of the same character were warned. Tested group preview and application against a fixture with one relevant and three irrelevant keys.
- Confirmed that two other card clients in the same room received the synthetic letter at the transport layer. Neither rendered it. The TV did not receive it. Do not promise recipient-only confidentiality. This needs its own scope and explicit acceptance criteria before a confidential use case.
- No live game, real network, browser geometry or human authorization was inferred from these tests. Do not merge or deploy under this handoff. Wait for owner disposition.

**FAIL**
