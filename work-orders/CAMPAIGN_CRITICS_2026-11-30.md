# Campaign critics (analysis only)

Authority: owner request of 2026-11-30 (`reviews/OWNER_CAMPAIGN_CRITICS_2026-11-30.json`):
«задача - запустить критиков для анализа сюжетов, сюжетный поворотов, описаний, диалогов,
развилок всех кампаний проекта». No numbered product stage begins; nothing in the product changes.

## Goal

For every campaign of the project, know where its plot, twists, branches, descriptions and dialogue
fail the DM who runs it or the players who hear it, precisely enough (the address of the text) for a
later rewrite to act on.

## Scope

- 55 campaigns: the 53 library books of `fixtures/campaign-library/index.json`, read from their
  sources `campaigns/**/<id>/source/*.json`, and the two built-in adventures `fixtures/ravenford-ru`
  and `fixtures/hollowmere-ru` (their books, then their seeds).
- Critics are agents the session launches, of the session's model, with no model or effort
  pinned, as in the campaign reworks of 2026-11-14 and 2026-11-16. The brief is
  `reviews/campaign-critics-2026-11-30/BRIEF.md`.
- Pilot (`glass-republic`, `root-city`): two independent critics a campaign, «Сюжет» (plot, twists,
  branches) and «Проза» (descriptions, dialogue and their Russian). The four used the owner's
  five-hour limit in about 25 minutes; the owner then chose (record `afterThePilot`) one critic a
  campaign for the other 53 — lens «Кампания целиком», the whole campaign read once, one report —
  and an automatic continuation after every reset of the limit, a few critics at a time.
- One library critic reads every report's plot passport and table of repeats and names what
  repeats from campaign to campaign.
- The session checks every report and writes the summary.

## Boundaries

- Read only. No campaign source, book, pack, picture, test or code changes. Each finding says
  whether it is a wording fix or a change of plot or mechanics, which is the owner's decision; the
  fixes are a separate request.
- A campaign's critics do not read other campaigns or each other's reports; only the library
  critic reads across.
- No paid provider calls, no merge, no deployment.

## Method and files

| File                                                       | What                                                                                                |
| ---------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| `reviews/campaign-critics-2026-11-30/BRIEF.md`             | the critics' brief: what to read, what to judge, severity, scores, the report's format              |
| `reviews/campaign-critics-2026-11-30/prepare.py`           | splits each campaign into reading chunks of `scripts/campaign-text/dump.py` lines (24,000 characters at most) |
| `reviews/campaign-critics-2026-11-30/collect.py`           | checks every report (header, counts, addresses, quotes) and gathers scores, passports and repeats  |
| `reviews/campaign-critics-2026-11-30/<id>/review.md`       | one campaign's critic report (`story.md` and `prose.md` for the two pilot campaigns)               |
| `reviews/campaign-critics-2026-11-30/LIBRARY.md`           | the library critic's report                                                                        |
| `reports/CAMPAIGN_CRITICS_2026-11-30.md`                   | the summary: scores, the worst problems, what repeats, what to fix first                           |

## Verification

1. Every campaign has both reports; every header parses and its counts match the findings.
2. Every cited address exists in the campaign's text; every quote is found in it (`collect.py`).
   A report that fails is returned to its critic or redone.
3. Prettier on the new Markdown and JSON; the context budget (no code changes).

## Status

2026-11-30: pilot done (four reports, every address and quote found); the other 53 campaigns
run one critic each, a few at a time, continuing after each reset of the owner's limit.
