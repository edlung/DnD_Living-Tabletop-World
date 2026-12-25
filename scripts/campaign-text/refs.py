#!/usr/bin/env python3
"""Sets the references of a campaign's evenings that no text tool reaches, in every copy.

    refs.py <series>/<slug> <refs.json> [--check]

`refs.json` holds any of:
  "participants": {"<evening key>": ["<person key>", …]} — who the evening's list of people names:
      the source's `participants`, the DM book's `people`, the `participants` of its situations in the packages;
  "clues", "handouts": {"<evening key>": ["<key>", …]} — what the evening finds and hands out: the
      source, the DM book, and a clue's evening in the packages (`clueKeys`). A key taken from one
      evening is given to another in the same file: no clue and no handout may be left out;
  "checks": {"<page key>": [["persuasion", 12], ["athletics", 12]]} — the roll buttons of a scene's
      check (`check.options` of the DM book; the line itself is prose and goes through `spread.py`).
      Every difficulty named here must stand in the check's line, and the line's first in the list;
  "places": {"<clue key>": "<location key>"} — where a clue lies: the source's `location`, the DM
      book's `place`, the placement of the clue's thing in the packages;
  "minutes": {"<evening key>": [40, 60, 30]} — how long each scene of the evening takes, in order,
      which the DM reads under the scene's title and adds up for the evening; the studio's page of
      the evening (`session-<n>.html`, «Сцена 1 · 40 минут») follows. A children's book tells an
      evening's length in words (`duration`): the scenes together must agree with them;
  "sheet": 0 — which entry of `table-guide.json` is the master sheet: it moves to evening 1 (its
      title must already begin with «Лист мастера», standard §11);
  "fights": {"<evening key>": ["<encounter key>", …]} — which fights an evening has: the DM book's
      `encounters`. The table counts a fight's foes for the level of its evening and makes the book's
      last fight the hard one, so a fight in `looseEncounters` is played at level 3. A fight stands
      on one evening; one named here leaves the loose ones;
  "names": true — which people of the cast each scene's text names (`pages[].people` of the DM book,
      which the book's search reads): found anew in every scene, as the book's builder did (ADR 0074).
`--check` writes nothing. The digests in `library.json` and `verification.json` follow.
"""
import json
import re
import subprocess
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import copies  # noqa: E402

ROOT = copies.ROOT
SKILLS = {'acrobatics', 'animal-handling', 'arcana', 'athletics', 'deception', 'history', 'insight',
          'intimidation', 'investigation', 'medicine', 'nature', 'perception', 'performance',
          'persuasion', 'religion', 'sleight-of-hand', 'stealth', 'survival'}
LISTS = {'participants': 'people', 'clues': 'clues', 'handouts': 'handouts'}  # the source's name: the book's
PACKAGE = {'participants': 'participants', 'clues': 'clueKeys'}
KEYS = {*LISTS, 'checks', 'places', 'minutes', 'sheet', 'names', 'fights'}
# How the evenings of a children's book say their length; the longer name first.
HOURS = {'полутора': 90, 'двух с половиной': 150, 'двух': 120, 'трёх': 180}
LETTER = 'А-Яа-яЁё'
ENDINGS = '|'.join(sorted(('а я у ю е ы и о ой ей ом ем ём ою ею ь й ью ия ию ии ием ией ого ому ым им '
                           'ую ая ий ый').split(), key=len, reverse=True))


def problems(refs: dict, book: dict, guide: list, places: set[str] = frozenset()) -> list[str]:
    out = [f'unknown part {k!r}' for k in sorted(set(refs) - KEYS)]
    evenings = {c['key']: c for c in book['chapters']}
    pages = {p['key']: p for c in book['chapters'] for p in c['pages']}
    for part, field in LISTS.items():
        known = {x['key'] for x in book[field]}
        for key, names in refs.get(part, {}).items():
            if key not in evenings:
                out.append(f'{part}.{key}: no such evening')
            out += [f'{part}.{key}: nothing is called {n!r}' for n in names if n not in known]
            if len(set(names)) != len(names) or (part == 'participants' and not names):
                out.append(f'{part}.{key}: empty or doubled')
        if part != 'participants' and refs.get(part):
            before = {n for c in book['chapters'] for n in c[field]}
            after = {n for c in book['chapters'] for n in refs[part].get(c['key'], c[field])}
            out += [f'{part}: {n!r} is left on no evening' for n in sorted(before - after)]
    if refs.get('fights'):
        out += [f'fights.{key}: no such evening' for key in refs['fights'] if key not in evenings]
        placed = [n for c in book['chapters'] for n in c.get('encounters') or []]
        after = [n for c in book['chapters'] for n in refs['fights'].get(c['key'], c.get('encounters') or [])]
        known = {*placed, *(book.get('looseEncounters') or [])}
        out += [f'fights: nothing is called {n!r}' for n in sorted(set(after) - known)]
        out += [f'fights: {n!r} is left on no evening' for n in sorted(set(placed) - set(after))]
        out += [f'fights: {n!r} is on two evenings' for n in sorted(set(after)) if after.count(n) > 1]
    for key, options in refs.get('checks', {}).items():
        if key not in pages or not pages[key].get('check'):
            out.append(f'checks.{key}: no such scene, or it has no check')
            continue
        named = [int(n) for n in re.findall(r'Сл\s*(\d+)', pages[key]['check']['line'])]
        for skill, dc in options:
            if skill not in SKILLS:
                out.append(f'checks.{key}: no skill {skill!r}')
            if dc not in named:
                out.append(f'checks.{key}: the line does not name Сл {dc} (it names {named})')
        if options and named and options[0][1] != named[0]:
            out.append(f'checks.{key}: the line begins with Сл {named[0]}, the buttons with {options[0][1]}')
    known = {c['key'] for c in book.get('clues', [])}
    for key, place in refs.get('places', {}).items():
        if key not in known:
            out.append(f'places.{key}: no such clue')
        if place not in places:
            out.append(f'places.{key}: no place {place!r}')
    for key, minutes in refs.get('minutes', {}).items():
        scenes = len(evenings[key]['pages']) if key in evenings else None
        if len(minutes) != scenes or not all(isinstance(m, int) and 5 <= m <= 120 for m in minutes):
            out.append(f'minutes.{key}: {minutes} for {scenes} scenes (each 5 to 120)')
        elif not told_right(sum(minutes), evenings[key].get('duration') or ''):
            out.append(f'minutes.{key}: {sum(minutes)} minutes, but the evening says «{evenings[key]["duration"]}»'
                       ' (`duration`: change the words first, with spread.py)')
    if 'sheet' in refs:
        at = refs['sheet']
        if not isinstance(at, int) or at >= len(guide):
            out.append(f'sheet: no entry {at}')
        elif not guide[at]['title'].startswith('Лист мастера'):
            out.append(f'sheet: the entry is titled «{guide[at]["title"]}»')
    return out


def told_right(minutes: int, words: str) -> bool:
    """An evening of a children's book tells its time in words, pauses included: the scenes together may
    be a quarter of an hour longer than the words say and three quarters shorter."""
    said = next((n for name, n in HOURS.items() if name in words.lower()), None)
    return said is None or said - 45 <= minutes <= said + 15


def stem(word: str) -> str:
    """What stays of a name's word when its case ending goes."""
    if len(word) >= 6 and re.search('(?:ий|ый|ая|ой|ия)$', word):
        return word[:-2]
    return word[:-1] if len(word) >= 4 and re.search('[аяоеиыуюйь]$', word) else word


def forms(of: str) -> re.Pattern:
    return re.compile(f'(?<![{LETTER}]){re.escape(of)}(?:{ENDINGS}|)(?![{LETTER}])')


def names_in(book: dict) -> list[list[dict]]:
    """The people each scene names, by every capitalised word of a name in its case forms. A stem two
    people share, and a word the scenes also write in lower case (a trade), names nobody; a word that
    is one person's name whole is not another's in a case form («Бела», «Пика Белая Кромка»)."""
    texts = [page['text'] for chapter in book['chapters'] for page in chapter['pages']]
    corpus = '\n'.join(texts)
    owners: dict[str, list[str]] = {}
    whole: dict[str, set[str]] = {}
    for person in book['people']:
        for word in re.split(r'[\s-]+', person['name']):
            of = stem(word)
            whole.setdefault(word, set()).add(person['key'])
            if not re.fullmatch('[А-ЯЁ][а-яё]+', word) or len(of) < 2:
                continue
            if not forms(of[0].lower() + of[1:]).search(corpus) and person['key'] not in owners.setdefault(of, []):
                owners[of].append(person['key'])
    patterns = [(keys[0], forms(of)) for of, keys in owners.items() if len(keys) == 1]
    out = []
    for text in texts:
        found: dict[str, set] = {}
        for key, pattern in patterns:
            for match in pattern.finditer(text):
                if key in whole.get(match.group(), {key}):
                    found.setdefault(key, set()).add(match.group())
        out.append([{'person': p['key'], 'words': sorted(found[p['key']])[:16]}
                    for p in book['people'] if p['key'] in found])
    return out


def write(data, text: str) -> str:
    """The data in the shape the file already has: one compact line, or prettier's pages."""
    if '\n' not in text.strip():
        return json.dumps(data, ensure_ascii=False, separators=(',', ':')) + text[len(text.rstrip()):]
    return json.dumps(data, ensure_ascii=False, indent=2) + '\n'


def in_source(refs: dict, data) -> bool:
    changed = False
    for chapter in data if isinstance(data, list) else []:
        for part in LISTS:
            names = refs.get(part, {}).get(chapter.get('key')) if isinstance(chapter, dict) else None
            if names is not None and chapter.get(part) not in (None, names):
                chapter[part] = names
                changed = True
        minutes = refs.get('minutes', {}).get(chapter.get('key'), []) if isinstance(chapter, dict) else []
        for scene, wanted in zip(chapter.get('scenes', []) if minutes else [], minutes):
            changed |= scene.get('minutes') != wanted
            scene['minutes'] = wanted
        place = refs.get('places', {}).get(chapter.get('key')) if isinstance(chapter, dict) else None
        if place and ('discovery' in chapter or 'statement' in chapter) and chapter.get('location') != place:
            chapter['location'] = place
            changed = True
    return changed


def in_book(refs: dict, book: dict, sheet: dict | None) -> bool:
    before = json.dumps(book, ensure_ascii=False)
    for chapter in book['chapters']:
        for part, field in LISTS.items():
            if chapter['key'] in refs.get(part, {}):
                chapter[field] = refs[part][chapter['key']]
        if chapter['key'] in refs.get('fights', {}):
            chapter['encounters'] = refs['fights'][chapter['key']]
        for page, wanted in zip(chapter['pages'], refs.get('minutes', {}).get(chapter['key'], [])):
            page['minutes'] = wanted
        for page in chapter['pages']:
            if page['key'] in refs.get('checks', {}):
                page['check']['options'] = [{'check': {'kind': 'skill', 'skill': s}, 'dc': dc}
                                            for s, dc in refs['checks'][page['key']]]
    if refs.get('fights'):
        placed = {n for chapter in book['chapters'] for n in chapter.get('encounters') or []}
        book['looseEncounters'] = [n for n in book.get('looseEncounters') or [] if n not in placed]
    for clue in book.get('clues', []):
        clue['place'] = refs.get('places', {}).get(clue['key'], clue.get('place'))
    if refs.get('names'):
        pages = (page for chapter in book['chapters'] for page in chapter['pages'])
        for page, names in zip(pages, names_in(book)):
            page['people'] = names
    if sheet:
        entry = {'title': sheet['title'], 'text': sheet['text']}
        for chapter in book['chapters']:
            kept = [g for g in chapter.get('guide') or [] if g['title'] != sheet['title']]
            if chapter['number'] == 1:
                kept = [entry, *kept]
            if kept:
                chapter['guide'] = kept
            else:
                chapter.pop('guide', None)
    return json.dumps(book, ensure_ascii=False) != before


def spoken_minutes(n: int) -> str:
    last = n % 10 if n % 100 not in range(11, 15) else 0
    return f'{n} ' + ('минута' if last == 1 else 'минуты' if last in (2, 3, 4) else 'минут')


def in_page(minutes: list[int], text: str) -> str:
    """The studio's page of an evening, each scene with its new time."""
    return re.sub(r'((?:Сцена|Эпизод) (\d+) · (?:около )?)\d+ минут[аы]?', lambda m: m[1] + spoken_minutes(minutes[int(m[2]) - 1])
                  if 0 < int(m[2]) <= len(minutes) else m[0], text)


def in_package(refs: dict, old: dict[str, dict], package: dict) -> bool:
    """`old` holds the book's lists before the change, by evening: a situation follows its evening
    only where it had the evening's own list."""
    changed = False
    for situation in package.get('situations') or []:
        for part, field in PACKAGE.items():
            for key, names in refs.get(part, {}).items():
                mine = situation.get('key') == key or str(situation.get('key')).startswith(key + '-')
                had = old[key][LISTS[part]]
                if mine and situation.get(field) == had and names != had:
                    situation[field] = names
                    changed = True
    for thing in package.get('entities') or []:
        place = refs.get('places', {}).get(str(thing.get('key')).removeprefix('e-'))
        if place and str(thing.get('key')).startswith('e-') and (thing.get('placement') or {}).get('location') not in (None, place):
            thing['placement']['location'] = place
            changed = True
    return changed


def main() -> None:
    args = [a for a in sys.argv[1:] if a != '--check']
    dry = '--check' in sys.argv
    camp, refs_path = args
    slug = camp.split('/')[-1]
    src = ROOT / 'campaigns' / camp / 'source'
    book_path = ROOT / 'fixtures/campaign-library' / slug / 'book.json'
    refs = json.loads(Path(refs_path).read_text('utf-8'))
    book = json.loads(book_path.read_text('utf-8'))
    guide_path = src / 'table-guide.json'
    guide = json.loads(guide_path.read_text('utf-8')) if guide_path.exists() else []
    world = json.loads((src / 'world.json').read_text('utf-8'))
    found = problems(refs, book, guide, {place['key'] for place in world.get('locations', [])})
    if found:
        print('\n'.join(found))
        sys.exit(1)
    old = {c['key']: {f: c[f] for f in LISTS.values()} for c in book['chapters']}
    sheet = guide[refs['sheet']] if 'sheet' in refs else None

    changed: dict[str, str] = {}
    listed = subprocess.run(['git', 'ls-files', '-z', '--', f'campaigns/{camp}',
                             f'fixtures/campaign-library/{slug}'], cwd=ROOT, check=True,
                            capture_output=True, text=True).stdout.split('\0')
    for rel in (f for f in listed if f.endswith('.json') and not f.endswith(copies.RECORDS)):
        path = ROOT / rel
        text = path.read_text('utf-8')
        data = json.loads(text)
        if path == book_path:
            hit = in_book(refs, data, sheet)
        elif path == guide_path:
            hit = sheet is not None and data[refs['sheet']]['session'] != 1
            if hit:
                data[refs['sheet']]['session'] = 1
        elif '/source/' in rel:
            hit = in_source(refs, data)
        else:
            hit = isinstance(data, dict) and in_package(refs, old, data)
        if hit:
            changed[rel] = write(data, text)
    for chapter in book['chapters']:
        rel = next((f for f in (f'campaigns/{camp}/session-{chapter["number"]}.html',
                                f'campaigns/{camp}/sessions/{int(chapter["number"]):02d}.html') if f in listed), None)
        if chapter['key'] in refs.get('minutes', {}) and rel:
            text = (ROOT / rel).read_text('utf-8')
            page = in_page(refs['minutes'][chapter['key']], text)
            if page != text:
                changed[rel] = page
    if dry:
        print(f'ok  {len(changed)} files would change')
        return
    pretty = [rel for rel, text in changed.items() if rel.endswith('.json') and '\n' in text.strip()]
    prettier = ROOT / 'node_modules/.bin/prettier'
    if pretty and prettier.exists():
        for rel in pretty:
            done = subprocess.run([str(prettier), '--stdin-filepath', rel], cwd=ROOT, check=True,
                                  input=changed[rel], capture_output=True, text=True)
            changed[rel] = done.stdout
    print(f'{len(changed)} files changed, {copies.carry(changed)} digests refreshed')


if __name__ == '__main__':
    main()
