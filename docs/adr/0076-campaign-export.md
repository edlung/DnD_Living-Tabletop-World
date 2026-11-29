# 0076. Campaign export to other platforms

- Status: Accepted (the owner's words of 2026-11-28 and 2026-11-29,
  `reviews/OWNER_CAMPAIGN_EXPORT_2026-11-29.json`: «к существующему, добавь возможность импорта для
  других платформ»). Points marked (S) are the session's and stay the owner's to overrule.
- Work order: `work-orders/CAMPAIGN_EXPORT_2026-11-29.md`.
- Context: the library holds 53 authored campaigns, each as packages, one for each party size
  (`CampaignPackage`). It also holds a DM's book (`CampaignBook`, ADR 0074) and the curated pictures:
  images, figures and battle maps. Only this application reads those. The owner asked that the
  campaigns can be taken into other platforms.

## Decision

1. **Three exports of one campaign and one party size (S).**
   - `foundry`: a Foundry VTT module for the dnd5e system.
   - `markdown`: a Markdown pack for note and document tools. The VTTs with no import of their own
     (Roll20, Owlbear Rodeo) take their text from it by hand.
   - `maps`: the battle maps in the Universal VTT format (`.dd2vtt`, format 0.3, a PNG inside), the
     maps and figures as pictures, and each map's grid.

   Each is a zip with a README in Russian on how to bring it in.

2. **What an export holds.** Everything the DM's book holds, its secrets included, and the
   package's heroes, people, creatures, items, places, encounters and maps; the pictures are the
   library's curated set for that party size. An export is the DM's material. Only the Markdown
   pack's `Для-игроков` folder is meant for the table: the handouts and the pictures, no secret.
3. **Foundry VTT (S).**
   - **The module.** Its id is `ltw-<campaign>-<party size>`. It requires the dnd5e system and
     declares Foundry 11 to 13. Its documents carry ids derived from their keys and are created
     with `keepId`, so a token finds its actor and a map note finds its journal page.
   - **The import.** When the module is first enabled in a world, its script asks the GM once; the
     GM can also run `game.modules.get(id).api.importCampaign()`. Every document starts closed to
     players: the GM shows what the table may see.
   - **Actors.** A creature's stat block is written as dnd5e's long-stable fields: abilities, a flat
     AC, hit points, speed, size and challenge. Its attacks and save actions become feature items
     whose descriptions read as a stat block's lines. Heroes are characters with their class, level,
     skills and equipment in the biography; no class item is made, since the system's compendium has
     those. Creatures with the same stat block are one actor with several tokens.
   - **Scenes.** The world map carries notes on its places. Each encounter whose place has a battle
     map is a scene: its grid is the picture's width over the battlefield's width, and its
     combatants stand on their squares.
4. **Markdown (S).** One file for the campaign, one for each evening, person, place, creature and
   handout. Links between them are relative, so a vault, a wiki or a plain folder can read them. The
   pictures sit beside them.
5. **Where.**
   - `GET /account/library/:libraryId/export/:format?variant=…` serves a signed-in account: the
     same one the library already lets read the campaign's pitch and start it as its DM. One export
     at a time for an account; a second answers 429.
   - The library's «Look inside» offers the three downloads for the party size chosen there.
   - `scripts/campaign-export/export.ts` writes the same zips from the repository.
6. **No new dependency.** The server's own image library (sharp) reads a picture's size and writes
   the PNG that Universal VTT carries; Node's zlib compresses; the zip is written by a small writer
   of the server's.
7. **Nothing else changes.** The package and book contracts and the campaigns' texts stay as they
   are; an export only reads them.

## Consequences

- Foundry VTT changes its data between versions. The exporter writes only fields that have held
  from Foundry 11 and dnd5e 3, and the importer uses the public document API. No Foundry runs in
  the session's container, so the module was checked against a stand-in API, not in Foundry itself.
- A Universal VTT map has no walls or lights: the battle maps are pictures with a grid.
- An export of a campaign is tens of megabytes when its maps are PNG; the one-at-a-time limit
  guards the server's CPU.
