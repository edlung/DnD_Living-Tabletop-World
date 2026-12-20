# Offline edition assembly

The default web build and local preview use the same file list in `edition.mjs`. Read the canonical Lighthouse book from the fixture at build time. The printed edition, its original art, fonts and the offline 3D runtime have separate sources. Keep the player and display entries independent of the DM data. Browser verification runs on the built files with networking disabled. Keep files.json (player files and master additions) and checks.json (standalone checks) in sync. `verify-server.mjs` is the separate network build guard and runs in the proxy build context as well.

Run `pnpm run offline:check` locally. Deliver each new game version to the existing VPS under the current release instructions in `docs/PROJECT_WORKFLOW.md`. Only the separate `pnpm run offline:check:vps` release check reads the live site. Keep it out of local tests and CI. Run `pnpm run offline:check:archives` and `package.py` only when the owner explicitly requests archives.
