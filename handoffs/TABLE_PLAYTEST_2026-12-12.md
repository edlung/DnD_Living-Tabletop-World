# Checkpoint handoff · table playtest corrections

| Field          | Value                                                                                                                                                                                                                                            |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Gate           | Owner's local playtest follow-up of 12 December 2026                                                                                                                                                                                             |
| Type           | RETEST 1 after the 11 December playtest, outside the numbered roadmap                                                                                                                                                                            |
| Completed work | `work-orders/TABLE_PLAYTEST_2026-12-12.md`, findings 01–20                                                                                                                                                                                       |
| Revision       | `594533c8b789cddeadaf3f224912bf13e270b849` with local changes, branch `claude/lighthouse-fixes-main`                                                                                                                                             |
| Prior report   | `output/playtest-2026-12-11/REPORT.md` in the enclosing project, kept unchanged                                                                                                                                                                  |
| Report         | `reports/TABLE_PLAYTEST_2026-12-12.md`                                                                                                                                                                                                           |
| Session        | GPT-6, one session. No independent review or human acceptance.                                                                                                                                                                                   |
| Authorization  | Owner's «приступай» following the playtest recommendations. No separate architecture design, new stage or deployment requested.                                                                                                                  |
| Manifest       | `reports/TABLE_PLAYTEST_2026-12-12.sha256`, SHA-256 `759c6274082aff42789ae620c6501bf5d2ddd1a2611a0a5557596e3c1bf2b1d9`. Covers 82 changed implementation, test, scope and workflow files. Excludes this handoff, the report and manifest itself. |
| Status         | AWAITING_OWNER_DISPOSITION                                                                                                                                                                                                                       |

## Objective

The DM's book, sheet and shared screen should agree about the action taken and the result accepted. The DM retains the private check context. The player keeps authority over accepted damage. One group can be transferred without another group's journal or the connection codes.

## Authoritative documents

- `ARCHITECTURE_INVARIANTS.md`, `AGENT_WORKFLOW.md` and `docs/PROJECT_WORKFLOW.md`
- `apps/table/AGENTS.md`, `apps/relay/AGENTS.md`, `tests/AGENTS.md`
- `work-orders/TABLE_PLAYTEST_2026-12-12.md` and the 11 December playtest

## Surfaces, personas and coverage

The scope is the current table under ADR 0076. The retired online stages in `docs/GATE_COVERAGE.md` add no active routes to this work order. No future stage was tested or introduced.

| Surface       | Access and persona                                    | Evidence                                                                                              |
| ------------- | ----------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| Master's book | `#dm-lighthouse`, party of Finn, Tess and Mika        | Replayed the 12-evening route and 36 scenes with 25 confirmed decisions. Exercised combat separately. |
| Player        | Finn's sheet and simulated Tess and Mika rolls        | Input, health handoff, overlapping requests, rest, incapacitation, delayed and reversed delivery.     |
| TV            | Local state, public roll events, remote serialization | Rehearsal, hidden DC, abstract HP, 3 postcards. Screen hardware and real delivery remain open.        |
| Relay         | Status, roll, tell and condition payloads             | Local parsers and event handling with simulated transport. HTTP and SSE integration remain blocked.   |
| Storage       | In-memory table, export, import and second group      | Journal equality, exclusion of connection keys, separate IDs, merge of unrelated group metadata.      |
| CLI and logs  | Unit tests and repeatable QA packet                   | Sanitized results with fictional fixtures. No working saves or credentials.                           |

## Start and reproduce

Use Node 25.8.1 and pnpm 11.11.0 with the project's dependencies and browsers in a clean checkout of the stated revision plus this patch. Run from the checkout, with `QA` pointing to the extracted packet outside the repository. The UI harness needs `happy-dom@21.0.4` next to it. The scan requires all 54 built packs.

```sh
shasum -a 256 -c reports/TABLE_PLAYTEST_2026-12-12.sha256
pnpm run table:packs
pnpm validate
node "$QA/verify.mjs"
node "$QA/ui.mjs"
node "$QA/ui.mjs" --route
```

## Validation run

| Command                                                                                            | Result                                                                                                                                      |
| -------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm validate`                                                                                    | FAIL at the unit suite. The server could not listen on loopback. Dependent checks run separately below.                                     |
| Formatting, `pnpm run lint`, `pnpm run typecheck`, `pnpm run context-budget`                       | PASS. 552 active files, zero over target.                                                                                                   |
| `pnpm run test` after the last race regression                                                     | 654 passed. 14 tests timed out in `apps/relay/src/server.test.ts` and `apps/relay/src/server-tables.test.ts`. Runner logged `listen EPERM`. |
| Explicit list of all remaining 97 unit files                                                       | PASS, 654 tests.                                                                                                                            |
| `pnpm build`, `pnpm run table:floor`                                                               | PASS, 4 built files checked.                                                                                                                |
| `pnpm run test:table --list`                                                                       | 344 cases discovered in 72 files. Discovery only.                                                                                           |
| `pnpm run test:table --project chromium --project ipad --grep 'playtest\|handoff\|group download'` | BLOCKED before the first test on `127.0.0.1:4620`. Direct browser launches terminated before document rendering.                            |
| `verify.mjs`                                                                                       | PASS, 54 packs, 1,343 threshold pairs and 11 probes.                                                                                        |
| `ui.mjs` with and without `--route`                                                                | PASS in Happy DOM with mocked delivery. No claim of layout or live network coverage.                                                        |

## Adversarial pass

Tested a phone reporting full HP after a fall, wrong or replayed request IDs, multiple DCs for one skill, unrelated free rolls pending an answer, a stale offer after healing, a disabled attacker attempting to publish, cancelled damage while editing, cancellation arriving before the original offer, a missed withdrawal on reconnect and a late acceptance after undo in a frozen summary. Confirmed accepted damage stays accounted for exactly once in the tested case. Tested private notes versus public text, markup in a postcard and a group name, and similarly numbered groups. These checks passed locally.

## Known limitations and disposition

The real network, physical clients, browser hit testing, assistive technology and mixed-version session remain unverified. The local test cannot establish human acceptance. Update the client and relay together if the owner later releases this work. The test fixture for the eleventh evening uses a newly written completion of the truncated line. Output is the report above. No merge or publication. Stop for owner disposition.

FAIL
