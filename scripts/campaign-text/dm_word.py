"""Call the DM «мастер» in every book, as the table does (owner request 2026-12-09).

Usage: python3 -B scripts/campaign-text/dm_word.py [--check]

The books called the DM «ведущий»; the table's own pages say «мастер». This tool replaces the noun
in every tracked text of `campaigns/` and `fixtures/` — the sources, the DM books, the packages and
table editions, and the studio's kept outputs (HTML, SVG maps, README) — word by word, the same
way in every copy, so the copies stay equal; then it refreshes the digests that follow from a
changed file, as spread.py does. `campaigns/distinctness/` is a record of a past rework and is
left alone.

Only the masculine singular forms name the DM. The feminine and plural forms in the library are
people of the story or participles («щель, ведущая в карман»). KEEP lists the masculine places
that are not the DM either: a walker leading a mountain, a mule's driver, a host inside the story.
REWRITE holds the sentences that need more than the word changed, among them the few where a
craftsman of the story stood as a bare «мастер» beside the DM's text and is now named. `--check`
writes nothing and exits 1 while a DM «ведущий» is left; audit.py runs the same test over the
sources (`dm-word`).
"""

from __future__ import annotations

import hashlib
import json
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]

FORMS = {'ведущий': 'мастер', 'ведущего': 'мастера', 'ведущему': 'мастеру',
         'ведущим': 'мастером', 'ведущем': 'мастере'}
WORD = re.compile(r'(?<![А-Яа-яёЁ])(?:[Вв]едущ|ВЕДУЩ)(?:ий|его|ему|им|ем|ИЙ|ЕГО|ЕМУ|ИМ|ЕМ)(?![А-Яа-яёЁ])')

# (a part of the path that names the book, a pattern around the word): the story's own people.
KEEP: list[tuple[str, str]] = [
    ('mountain-wedding', r'[Вв]едущ\w+ (?:гору|Арему)'),  # the walker who leads a mountain
    ('mountain-wedding', r'Шаг без ведущего'),  # a clue: the mountain stepped with nobody leading
    ('winter-caravan', r'[Мм]ул(?:а|ы|ов)? без ведущего'),  # the one who leads the mule
    ('sky-archipelago', r'[Вв]едущ\w+ исполнител'),  # the crew's lead performer
    ('hollow-choir', r'ведущий Ирину'),
    ('glass-republic', r'коридора, ведущего к'),
    ('lantern-court', r'ведущий протокола'),  # a player's turn to keep the record
    ('silent-frequency', r'ведущий журнала'),
    ('last-round', r'не ведущий разговор'),
    ('dragon-retirement', r'ведущим прогулки'),
    ('red-dune-post', r'ведущим (?:взрослого )?праздника'),
    ('red-dune-post', r'не объявлять его ведущим'),
    ('absent-voters', r'стол[е]? ведущего'),  # the hostess's table in the hall
    ('small-banner', r'ведущим группы'),
]

# (a part of the path, old, new): what the word alone would leave clumsy — and the story's own
# craftsman written as a bare «мастер», who would now read as the DM: he is named instead.
REWRITE: list[tuple[str, str, str]] = [
    ('mountain-wedding', '«ведущий» — только ведущий игры',
     'а того, кто ведёт игру, книга зовёт мастером'),
    ('impossible-fair', 'скрытое соревнование ведущего',
     'скрытое соревнование, устроенное мастером игры'),
    ('.md', 'без ведущих сведений', 'без сведений мастера'),
    ('.md', 'содержат ведущую истину', 'содержат истину мастера'),
    ('.md', '`case.json` и ведущие условия', '`case.json` и условия мастера'),
    ('lighthouse', 'Мастер сам выходит с другой стороны', 'Ильер сам выходит с другой стороны'),
    ('lighthouse', 'или мастер сам вышел к ним', 'или Ильер сам вышел к ним'),
    ('lighthouse', 'мастер проводит безопасный настольный опыт',
     'Ильер проводит безопасный настольный опыт'),
    ('lighthouse', 'мастер честно признаётся', 'Ильер честно признаётся'),
    ('lighthouse', 'Мастер отключает питание своего помощника',
     'Ильер отключает питание своего помощника'),
    ('lighthouse', 'Мастер выдаёт универсальную перемычку', 'Ильер выдаёт универсальную перемычку'),
    ('ash-tithe', 'Мастер проводит один учебный цикл', 'Радом проводит один учебный цикл'),
    ('bellwether-hollow', 'Мастер отвечает на конкретную просьбу',
     'Этот мастер отвечает на конкретную просьбу'),
    ('winter-orchard', 'Мастер не обещает исчезновения', 'Бохан не обещает исчезновения'),
    ('winter-orchard', 'мастер просит исправить', 'Сута просит исправить'),
    ('basalt-bloom', 'Мастер делает свою работу и дорогу', 'НИП на этом пути делает свою работу и дорогу'),
    ('basalt-bloom', 'Мастер признаёт только то, что видел', 'НИП признаёт только то, что видел'),
    ('last-round', 'мастер оживляется', 'Бек оживляется'),
    ('last-round', 'Мастер оживляется', 'Бек оживляется'),
    ('last-round', 'мастер рискует заказами', 'Бек рискует заказами'),
    ('strike-fund', 'Мастер подчёркивает: он поверил', 'Захар подчёркивает: он поверил'),
    ('strike-fund', 'мастер отказывает, сохраняя', 'Захар отказывает, сохраняя'),
    ('strike-fund', 'Мастер отказывает, но пакет', 'Захар отказывает, но пакет'),
    ('strike-fund', 'но мастер не станет её публичным', 'но Захар не станет её публичным'),
    ('strike-fund', 'Если мастер отказывается от беседы', 'Если Захар отказывается от беседы'),
]

SUFFIXES = ('.json', '.html', '.md', '.svg')
SKIP = ('campaigns/distinctness/',)
RECORDS = ('library.json', 'verification.json')


def cased(word: str) -> str:
    new = FORMS[word.lower()]
    if word.isupper():
        return new.upper()
    return new.capitalize() if word[0].isupper() else new


def kept_spans(rel: str, text: str) -> list[tuple[int, int]]:
    return [m.span() for part, rx in KEEP if part in rel for m in re.finditer(rx, text)]


def left(rel: str, text: str) -> list[re.Match]:
    """Every DM «ведущий» of a text: the masculine forms outside the story's own people."""
    spans = kept_spans(rel, text)
    return [m for m in WORD.finditer(text)
            if not any(a <= m.start() and m.end() <= b for a, b in spans)]


def renamed(rel: str, text: str) -> str:
    for part, old, new in REWRITE:
        if part in rel:
            text = text.replace(old, new)
    out, at = [], 0
    for m in left(rel, text):
        out += [text[at:m.start()], cased(m.group(0))]
        at = m.end()
    return ''.join(out) + text[at:]


def tracked() -> list[str]:
    listed = subprocess.run(['git', 'ls-files', '-z', '--', 'campaigns', 'fixtures'], cwd=ROOT,
                            check=True, capture_output=True, text=True).stdout.split('\0')
    return [f for f in listed if f.endswith(SUFFIXES) and not f.startswith(SKIP)]


def digests(path: Path) -> list[str]:
    raw = path.read_bytes()
    out = [hashlib.sha256(raw).hexdigest()]
    if path.suffix == '.json':
        canon = json.dumps(json.loads(raw), ensure_ascii=False, separators=(',', ':'), sort_keys=True)
        out.append(hashlib.sha256(canon.encode()).hexdigest())
    return out


def main():
    check = '--check' in sys.argv[1:]
    files = tracked()
    changed: dict[str, str] = {}
    for rel in files:
        text = (ROOT / rel).read_text('utf-8')
        fresh = renamed(rel, text)
        if fresh != text:
            changed[rel] = fresh
    words = sum(len(left(rel, (ROOT / rel).read_text('utf-8'))) for rel in changed)
    if check:
        print(f'{words} places in {len(changed)} files still call the DM «ведущий»')
        sys.exit(1 if changed else 0)
    swaps: dict[str, str] = {}
    for rel, fresh in changed.items():
        path = ROOT / rel
        before = digests(path)
        if path.suffix == '.json':
            json.loads(fresh)
        path.write_text(fresh, 'utf-8')
        swaps.update(zip(before, digests(path)))
    refreshed = 0
    for rel in files:
        if not rel.endswith(RECORDS):
            continue
        path = ROOT / rel
        text = path.read_text('utf-8')
        fresh = text
        for old, new in swaps.items():
            if old != new and old in fresh:
                fresh = fresh.replace(old, new)
                refreshed += 1
        if fresh != text:
            path.write_text(fresh, 'utf-8')
    print(f'{words} places in {len(changed)} files renamed, {refreshed} digests refreshed')


if __name__ == '__main__':
    main()
