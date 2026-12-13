# Motion-first design study

The design was adopted for the offline table on 2026-12-12. Edit the shared sources
in `apps/web/offline/` and `apps/web/index.html`. Build the isolated study with
`node docs/design/lighthouse-shelf/motion-first.mjs`. The disposable dist/ and portable archive use the existing edition's
allowlist. Preserve the separate storage prefix. Never load the book, master notes, cast, or
unreleased scene cues in player.html or tv.html. Motion describes a view, never a game decision.
The canvas and the native controls share one layout. Check every scene at narrow and wide sizes.
