# Lighthouse website release, 2026-12-13

The owner requested merging the pushed work into main and publishing it on the server.
Integrate `976a0b31` with `d68f22fe` including the corrections already running on the VPS
(`65fad203`, PR 242). Keep the active offline client, relay, existing packs and save formats.
Port the three-hero book, player, TV, portable downloads and illustrated DM references as
optional files. The retired online application stays in the merge history.

Check formatting, lint, types, context budget, unit tests, campaigns, the table build and
browser journeys. Check the standalone archives without a network. Compare the assembled
files against the staged server tree, switch the static service only, and recheck the public
site. Keep the previous release for rollback.
