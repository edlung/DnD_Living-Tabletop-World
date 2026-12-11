"""Write the books the table's way: the dice and the place of a fight's card.

Usage: python3 -B scripts/campaign-text/table_words.py [--check]

Two rules the playtest of 2026-12-09 left for the library (owner request 2026-12-10), carried into
every copy of the texts as dm_word.py carries the DM's name (copies.py):

- Dice are written as the table writes them on its buttons and in its journal: «1к6 + 3», «к20».
  The books wrote «1d6 + 3». Only Russian prose changes: a file name (`dice-d20.png`), an
  identifier or an English text keeps its letters.
- A scene's step sent the DM to «странице стола» for a fight's card. The book's page is called
  «Стол» on a narrow screen and has no name on a wide one, so the step names the page and the
  button the card carries: «на странице «Стол», с кнопкой «Начать бой»» where the sentence ends
  there, «на странице «Стол»» inside a longer one.

`--check` writes nothing and exits 1 while either is left; the audit refuses both in the sources
(`dice-latin`, `fight-card-page`).
"""

from __future__ import annotations

import json
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from copies import carry, pending  # noqa: E402

DICE = re.compile(r'(?<![\w.\-/])(\d{0,2})d(4|6|8|10|12|20|100)(?!\w|\.[a-z])')
PLACE = re.compile(r'на странице стола(\s*(?:[.!?]|$))?')
CYRILLIC = re.compile(r'[А-Яа-яёЁ]')
ART = ('prompts.json', 'manifest.json')  # picture orders: file names and English prompts


def placed(m: re.Match) -> str:
    if m.group(1) is None:
        return 'на странице «Стол»'
    return 'на странице «Стол», с кнопкой «Начать бой»' + m.group(1)


def said(text: str) -> str:
    """One prose text the table's way."""
    if not CYRILLIC.search(text):
        return text
    return PLACE.sub(placed, DICE.sub(r'\1к\2', text))


def strings(obj):
    if isinstance(obj, str):
        yield obj
    elif isinstance(obj, list):
        for v in obj:
            yield from strings(v)
    elif isinstance(obj, dict):
        for v in obj.values():
            yield from strings(v)


def written(text: str) -> str:
    return json.dumps(text, ensure_ascii=False)[1:-1]


def changed(rel: str, text: str) -> str:
    if rel.endswith(ART):
        return text
    if not rel.endswith('.json'):
        # A page's sentence ends at its tag as well as at its stop.
        return PLACE.sub(placed, DICE.sub(r'\1к\2', re.sub(r'на странице стола(?=\s*<)',
                                                         'на странице «Стол», с кнопкой «Начать бой»',
                                                         text)))
    pairs = {s: said(s) for s in set(strings(json.loads(text)))}
    for old, new in sorted(pairs.items(), key=lambda p: -len(p[0])):
        if old != new:
            text = text.replace(written(old), written(new))
    return text


def main():
    todo = pending(changed)
    if '--check' in sys.argv[1:]:
        print(f'{len(todo)} files still write dice or the fight card\'s page the old way')
        sys.exit(1 if todo else 0)
    refreshed = carry(todo)
    print(f'{len(todo)} files changed, {refreshed} digests refreshed')


if __name__ == '__main__':
    main()
