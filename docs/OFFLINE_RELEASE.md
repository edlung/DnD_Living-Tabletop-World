# The offline table: builds for the owner's devices and stores

Offline Stage 1290. Everything below needs the owner's own accounts; the repository holds no team
ID, key or password. Checked on 2026-11-29: both iOS apps build in Release without signing, and
Android builds a release bundle (`app-release.aab`, unsigned).

## 0. The client and the books

```bash
pnpm install --frozen-lockfile
pnpm run table:library               # apps/table/dist with the full pack library (offline Stage 1330)
pnpm run table:packs                 # every library book as apps/table/packs-out/<id>.ltwbook
```

The apps copy `apps/table/dist` in at build time; rebuild it before every app build. LTW DM carries
the whole library (about 480 MB); LTW Player keeps only the starter book (about 20 MB): players
open their heroes from QR codes. `pnpm run table:build` makes a small client with the starter book
only (the journeys use it).

## 1. iPad and iPhone: LTW DM and LTW Player

1. Xcode 27, signed in with the Apple ID (Xcode → Settings → Accounts).
2. `cp apps/ios/Config/Signing.local.xcconfig.example apps/ios/Config/Signing.local.xcconfig` and
   put the team ID in it (the file is ignored by git).
3. On your own device: open `apps/ios/LTW.xcodeproj`, pick the scheme `LTWDM` (iPad) or `LTWPlayer`
   (iPhone), choose the device, Run. A free Apple ID installs for 7 days; a paid membership for a
   year.
4. TestFlight (paid membership): Product → Archive for each scheme, then Distribute App → App Store
   Connect. The bundle IDs are `tech.vardahei.ltw.dm` and `tech.vardahei.ltw.player`; create the two
   apps in App Store Connect first. `ITSAppUsesNonExemptEncryption` is already NO.

## 2. Android: LTW Player

1. Make an upload key once (`keytool -genkey -v -keystore ltw-upload.jks -keyalg RSA -keysize 4096
-validity 10000 -alias ltw`) and keep it outside the repository.
2. `apps/android/keystore.properties` (ignored by git): `storeFile`, `storePassword`, `keyAlias`,
   `keyPassword`.
3. `cd apps/android && ./gradlew bundleRelease` → `app/build/outputs/bundle/release/app-release.aab`
   for Google Play (internal testing first); `./gradlew assembleRelease` for an APK to install by hand.

## 3. The web version (any static host)

Use `pnpm run table:site` for the website. It builds the full pack library, adds the three-hero
Lighthouse edition and both ZIPs, and copies the illustrated DM references after worker generation.
These extras are fetched on demand and have separate saves. `table:library` stays small enough for
the native shells and omits the site links and extras.

On the existing VPS, preserve the separately released `lighthouse/` directory when updating the
shelf. Replacing it with the portable files would remove the hosted entry points for rooms and
accounts. Follow the [release procedure](PROJECT_WORKFLOW.md#game-releases-from-2026-12-21)
and run `pnpm run lighthouse:check-vps`.

For a standalone installation, upload the contents of `apps/table/dist/` to an HTTPS static host
(a folder on the existing VPS behind Caddy, GitHub Pages, Netlify, Cloudflare Pages). After the
first open it works with the network off (service worker) with the starter book; every other book
is on the shelf and is kept for play without a network with its «Сохранить для игры без сети»
button. A book can also be added from its `.ltwbook` file. A hero's QR code from a book in a browser carries that host's address, so
players' phones need to reach it once.

## 4. The old server

The VPS still runs the online product of `850cfcd1`/`644e35ed`. Switching it off, exporting what the
owner wants to keep from its database first, is the owner's act (plan §11.5).
