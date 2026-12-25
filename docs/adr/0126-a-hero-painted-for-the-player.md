# ADR 0126: a hero painted and written for one player

- Status: accepted by the owner's request and four answers of 2026-12-25 (`reviews/OWNER_HERO_STUDIO_2026-12-25.json`); the
  details are the session's, his to overrule.
- Date: 2026-12-25

## Context

A hero of the table's own (ADR 0122) takes a face already painted for the library, a few words the master types and one of
six ready tales. The owner wants a player to make a hero with a portrait and a story of their own, and the book to take that
hero in as if it had always known them. Generation costs money and needs keys; the site is static, open to all and has no
accounts (ADRs 0076, 0077).

## Decision

1. **A server of its own, `apps/studio`.** It holds the providers' keys, the codes, the money and the heroes it made. The
   relay stays what it is: no keys, no dependencies. Without the studio everything works as before.
2. **The player makes, the master accepts.** The master invites with a QR code (`#make-<id>.<pen>`): one code, one hero. On the
   phone the player says who the hero is, has the portrait painted, picks one, has the story written and mends it, and
   hands the hero to the master. For a player without a phone the master opens the same page on the own device.
3. **Two writings, two readers.** What the _player_ reads is written from what the table may know: the blurb, the opening
   that is read aloud, people and places of the first two evenings by their looks and what is publicly known of them. What
   the _master_ reads (two paths with prompts for scenes, the bond's other side, the way into the first scene) is written
   after the master took the hero, from the whole book, and goes to the master's device only. No request that a player
   starts carries a secret, so no answer to it can spill one. The second writing reads the player's words beside the whole book:
   its player's part names nobody of the story (checked), and the master reads both paths before the hero sits down.
4. **The hero's own path has the shape of the book's** (ADR 0114, `HeroGrowth`), so the pages, the phone, the paper and the
   evening's end know it without a special case. It is checked by the rules of the library's own paths before anyone sees
   it; what breaks them is sent back once and then refused. A hero without a woven path keeps a tale (ADR 0123).
5. **A face is a reference**: `{ book: 'studio', hero: <id> }`, the shape `FaceRef` has. Codes, phones and the TV pass it on
   unchanged; `faces.ts` looks its pictures up at the studio. The pictures of a seated hero never change and are kept for
   play without a network like every borrowed face.
6. **The book's own art is the style.** Two heroes of the book go along as references for the portrait, one of its miniatures for the
   figure, with the painted portrait as the likeness. No style is written by hand for 55 books. Images are made by an
   OpenAI model (through OpenRouter, whose key the project has), text by Claude Sonnet 5.5: the owner's standing choices.
7. **By a code of the owner's.** `codes new` on the server makes a code for so many heroes. The master enters it once; the device
   gets a token. A hero counts when the first picture or text is made for it, not when it is invited.
8. **Money first.** Every call is reserved in a ledger at its worst case before it is sent and settled to the reported cost; an
   unsettled one counts whole. Past the month's limit ($50) nothing is sent. A hero has so many tries at each thing.
9. **What leaves the house.** The player's words about the hero and the book's text go to the providers; no name of a player is
   asked for, no photograph is taken. Logs hold ids, kinds and costs, never words. An unfinished hero is dropped after 30
   days, the owner or the master can delete any.

## What it does not do

No hero for a story of the master's own (ADR 0124): the studio knows the library's books only. No picture from a file or a
photograph. The scenes' texts stay as they are. The words between two heroes stay the client's ready ones (ADR 0123).
When the hero goes on to the next book the face, the figure and the story go along; the woven path belongs to the book it was
written for, and in the next one the hero has a tale.

## Proposed for the invariants (the owner's to accept)

`ARCHITECTURE_INVARIANTS.md` says of the product «with no server and no AI». What the owner asked for is a server with AI beside it.
The proposed words, which change no other line:

- to the head: «One server beside it has models and keys, the studio (ADR 0126): the table asks nothing of it during play, and a
  text of a model reaches a table only after a person took it».
- to 6: «A hero painted for a player needs the network while it is made; seated, it is kept like every other».
- to 7: «What a player writes of an invented hero, and the book's own text, go to the studio and its providers when the player or
  the master presses for it; nothing else does».
