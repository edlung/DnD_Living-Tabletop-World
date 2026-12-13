import type { Translate } from '@ltw/ui';

import type { GuidePage } from './guide.tsx';

/**
 * "How to run the game" (docs/adr/0071-memory-and-ritual.md §4): the DM's pages of the guide —
 * before the evening, the first meeting, opening, running, the table's screen, closing, and when
 * something goes wrong. Static words that name the screens as they are; nothing of the world.
 */
export function dmPagesOf(t: Translate): readonly GuidePage[] {
  return [
    {
      glyph: 'chapter',
      title: t('Before the evening'),
      lines: [
        t(
          'You run the game from a laptop or an iPad; the players hold their characters on phones.',
        ),
        t('In Players, make an invitation for each character and send each player their link.'),
        t(
          'In Session, write the table’s agreement — the tone, what is not in this game, the sign for a pause — and set the day of the next game.',
        ),
      ],
    },
    {
      glyph: 'party',
      title: t('The first meeting'),
      lines: [
        t('Pair the TV in Table screen: the TV shows a code, you type it.'),
        t(
          'Read the agreement aloud from Session. Players press “Understood” on their phones. For a player who answers aloud, press “Said it aloud”.',
        ),
        t('Let everyone open “How to play” once: a few short pages.'),
      ],
    },
    {
      glyph: 'live',
      title: t('Opening the evening'),
      lines: [
        t('Give the session a title and press “Start the session” in Session.'),
        t('From the second evening, open “Previously…” in Session to read the last chapter aloud.'),
      ],
    },
    {
      glyph: 'initiative',
      title: t('During the game'),
      lines: [
        t(
          'Players act from their phones and the world answers by the rules. What the rules do not decide is yours: ask for a check in Party, start a fight in Encounter.',
        ),
        t(
          'Pause the game in Session whenever the table needs a break. When a player asks for a pause, a card appears on your screen and nowhere else — pause without saying who asked.',
        ),
        t('A step went wrong? History shows what happened and undoes what the world allows.'),
      ],
    },
    {
      glyph: 'picture',
      title: t('The table’s screen'),
      lines: [
        t(
          'In Table screen, choose an illustrated location the party knows. The television shows the battlefield when the party fights.',
        ),
        t(
          'Public rolls appear over the scene or battlefield. Private rolls stay on the personal screens of the people who can see them.',
        ),
      ],
    },
    {
      glyph: 'chronicle',
      title: t('Closing the evening'),
      lines: [
        t(
          'End the session and keep “Write a chapter” ticked: the evening becomes a page of the Chronicle and next time’s “Previously…”.',
        ),
        t(
          'Everyone names a star — what they liked — and a wish for next time. Wishes come only to you: read them before you prepare.',
        ),
        t('Set the next game before everyone leaves.'),
      ],
    },
    {
      glyph: 'ask',
      title: t('When something goes wrong'),
      lines: [
        t(
          'A scene upsets someone: pause, say plainly what happens next instead, and go on. Nobody has to explain why.',
        ),
        t('A rule is unclear: decide now, say so, and look it up in Rules after the game.'),
        t(
          'A screen fell behind: press Refresh world. A player cannot get in from their phone: make a new invitation in Players.',
        ),
      ],
    },
  ];
}
