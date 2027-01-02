"""Rules that keep a book's layers in step (stage B of reports/CAMPAIGN_LIBRARY_REVIEW_2026-12-21.md).

A book is told several times over: the sources, the script steps of a scene, the handouts, the
heroes' table sheets, the DM book and the packages the table reads. The review of 2026-12-21 found
places where two of them disagreed; these rules hold each such pair. `audit.py` reports the
findings with its own.

- `copy-drift`: a source text of a field the table's copies hold word for word is missing from its
  copy — the DM book for the story's files, every package for the world's — or stands in some
  packages and not in others: the source was changed without `spread.py`, or a copy by hand.
- `hero-class-word`: a hero's card names a class other than the one on the table sheet (ADR 0113).
- `check-dc-script`: a scene's check card names a difficulty its script steps do not.
- `outcome-before-roll`: a script step waits for the check's result («при успехе проверки») but
  stands before the step that asks for the roll.
- `step-points-at-prose`: a script step sends the master to the scene's prose («правила из прозы сцены»),
  which the page does not show once the scene has steps.
- `clue-unused`, `handout-unused`: a clue or a handout no other source file refers to.
- `title-relative-day`: a handout's title or a clue's name says «вчерашний» or «завтрашний» while
  the thing is in play on more than one evening.
- `handout-before-unlock`: a handout is given on an evening earlier than its `unlock` names.
- `handout-no-button`: a script step tells the master to give a handout by its title but does not carry it
  (`handout`), so the step's page has neither its text nor its buttons; or a roll carries it, whose page is the check's.
- `prop-no-step`: a clue or a handout that no script step gives: who plays by the steps never meets it.
- For a book of the shelf that has no sources the audit reads its DM book: the language rules and,
  through `book_scene_findings`, the scene read-aloud rule.
- `sheet-table`: rows cut by ` | ` on a master's sheet that the table will not draw, or will draw
  wrong (`apps/table/src/grimoire/master/sheet-words.ts`): fewer than three equal rows, two cells a
  row, no heading row, or two tables with no line between them.
- `free-check-added`, `free-check-baseline`: the number of a book's scene checks that offer a way
  «без броска» against `free-checks.json`. The number may only fall; when it does, the file follows.
"""

from __future__ import annotations

import json
import re
from collections import defaultdict
from collections.abc import Callable, Iterator
from pathlib import Path

import depth

ROOT = Path(__file__).resolve().parents[2]
EVENING_FILE = re.compile(r'(?:sessions|act)-\d+\.json$')
DC = re.compile(r'\bСл\s*(\d+)')
FREE = re.compile(r'\b[Бб]ез броска\b')
RELATIVE_DAY = re.compile(r'\b(?:позавчера|вчера|послезавтра|завтра(?!к))\w*', re.I)
# What a step's `when` says when it hangs on the scene's check (pilot of stage C, 2026-12-22).
OUTCOME = re.compile(r'(?:при|после) (?:успех|неудач|провал)\w* проверки'
                     r'|проверк\w+ (?:не )?(?:удал|прошл|провал|сорвал)', re.I)
# A scene's `play` is never on the master's page beside its steps (reports/SCENE_TEXT_IN_STEPS_2026-12-29.md).
PROSE = re.compile(r'\bпроз[аеуы]\w* сцены|\bтекст\w* сцены', re.I)
UNLOCK_EVENING = re.compile(r'^Вечер (\d+)\b|\bв вечере (\d+) или поз')
GIVE = re.compile(r'\b(?:выдайте|дайте|отдайте|раздайте)\b', re.I)
BASELINE = Path(__file__).parent / 'free-checks.json'

# A class as a hero's card would name it; the key is the first part of a table sheet's `build`.
CLASS_WORDS = {
    'fighter': 'воин', 'rogue': 'плут', 'cleric': 'жрец|жриц', 'wizard': 'волшебни',
    'barbarian': 'варвар', 'ranger': 'следопыт', 'bard': 'бард', 'druid': 'друид',
    'paladin': 'паладин', 'warlock': 'колдун', 'monk': 'монах', 'sorcerer': 'чароде',
}

# Fields the copies hold word for word, by source file (`sessions-2.json` is `sessions`); None is
# every prose field. Measured over the library on 2026-12-22: in every book the texts of the
# story's files stood in the DM book, those of the world's files (`IN_PACKAGES`) in every package,
# and none stood in some packages only. The fields left out are rebuilt or dropped by the copies.
IN_PACKAGES = {'items', 'encounters', 'world', 'world-map'}
COPIED: dict[str, set[str] | None] = {
    'sessions': None,
    'act': None,
    'table-guide': None,
    'clues': None,
    'cast': None,  # the people of the story; the heroes' cards differ by party size
    'handouts': {'title', 'text', 'unlock', 'task', 'reveal'},
    'items': {'name', 'description'},
    'encounters': {'description', 'foeDescription'},
    'world': {'description', 'truth', 'boundaries', 'themes', 'pitch', 'tone', 'opening', 'setting'},
    'world-map': {'name', 'description'},
}
# Parts of those files no copy holds: a hero's card, the panels of a picture card, and the
# projects and epilogues only «Экспресс „Тысяча Желудей“» has.
NOT_COPIED = ('.heroes[', '.panels[', '.projects[', '.epilogues[')

Finding = tuple[str, Path, str, str]
Strings = Callable[[object], Iterator[tuple[str, str, str]]]


def every(obj) -> Iterator[str]:
    """Every string of a JSON value, references included."""
    if isinstance(obj, str):
        yield obj
    elif isinstance(obj, list):
        for v in obj:
            yield from every(v)
    elif isinstance(obj, dict):
        for v in obj.values():
            yield from every(v)


def evenings(data: dict[Path, object]) -> list[tuple[Path, int, dict]]:
    """(file, index, evening) of a book's evenings, in the order they are played."""
    out = [(p, i, e) for p, obj in data.items() if EVENING_FILE.fullmatch(p.name) and isinstance(obj, list)
           for i, e in enumerate(obj) if isinstance(e, dict)]
    return sorted(out, key=lambda x: (x[2].get('number', 0), x[0].name, x[1]))


def in_play(told: list[tuple[Path, int, dict]]) -> dict[str, set[int]]:
    """The evenings each handout and clue is in play on: listed by the evening or given by a step."""
    seen: dict[str, set[int]] = defaultdict(set)
    for _p, _i, evening in told:
        number = evening.get('number', 0)
        keys = list(evening.get('handouts') or []) + list(evening.get('clues') or [])
        steps = list(evening.get('steps') or [])
        for scene in evening.get('scenes') or []:
            steps += scene.get('steps') or []
        for step in steps:
            if isinstance(step, dict):
                keys += [step[f] for f in ('handout', 'clue') if isinstance(step.get(f), str)]
        for key in keys:
            if isinstance(key, str):
                seen[key].add(number)
    return seen


Copies = tuple[set[str], list[set[str]]]


def copies(slug: str) -> Copies | None:
    """The strings of a book's DM book and of each of its packages, or None when it has no book."""
    home = ROOT / 'fixtures/campaign-library' / slug
    book = home / 'book.json'
    if not book.exists():
        return None
    return (set(every(json.loads(book.read_text('utf-8')))),
            [set(every(json.loads(p.read_text('utf-8')))) for p in sorted((home / 'packages').glob('*.json'))])


def copy_findings(data: dict[Path, object], held: Copies, strings: Strings) -> Iterator[Finding]:
    book, packages = held
    for p, obj in data.items():
        family = re.sub(r'-\d+$', '', p.stem)
        if family not in COPIED:
            continue
        fields = COPIED[family]
        for path, field, text in strings(obj):
            if fields is not None and field not in fields or any(part in path for part in NOT_COPIED):
                continue
            there = sum(text in package for package in packages)
            if 0 < there < len(packages):
                yield ('copy-drift', p, path,
                       f'этот текст стоит в {there} пакетах из {len(packages)}: ' + text[:80])
            elif family in IN_PACKAGES and packages and not there:
                yield 'copy-drift', p, path, 'этого текста нет в пакетах стола: ' + text[:90]
            elif family not in IN_PACKAGES and text not in book:
                yield 'copy-drift', p, path, 'этого текста нет в книге мастера: ' + text[:90]


def class_findings(src: Path, data: dict[Path, object], strings: Strings) -> Iterator[Finding]:
    sheets = src.parent / 'assets/table-editions/heroes.json'
    cast = next((obj for p, obj in data.items() if p.name == 'cast.json'), None)
    if not sheets.exists() or not isinstance(cast, dict):
        return
    builds = json.loads(sheets.read_text('utf-8')).get('heroes', {})
    for i, hero in enumerate(cast.get('heroes') or []):
        own = str((builds.get(hero.get('key')) or {}).get('build', '')).split('-')[0]
        if own not in CLASS_WORDS:
            continue
        for path, _field, text in strings(hero):
            for cls, pattern in CLASS_WORDS.items():
                m = re.search(rf'\b(?:{pattern})\w*', text, re.I) if cls != own else None
                if m:
                    yield ('hero-class-word', src / 'cast.json', f'.heroes[{i}]{path}',
                           f'«{m.group(0)}» на карточке, а лист за столом — {own}')


def scene_findings(told: list[tuple[Path, int, dict]]) -> Iterator[Finding]:
    for p, i, evening in told:
        for j, scene in enumerate(evening.get('scenes') or []):
            steps = scene.get('steps') or []
            rolls = [k for k, step in enumerate(steps) if step.get('kind') == 'roll']
            for k in range(rolls[0] if rolls else 0):
                m = OUTCOME.search(steps[k].get('when') or '')
                if m:
                    yield ('outcome-before-roll', p, f'[{i}].scenes[{j}].steps[{k}].when',
                           f'«{m.group(0)}», а бросок просит только шаг {rolls[0] + 1}')
            for k, step in enumerate(steps):
                m = PROSE.search(' '.join(every(step)))
                if m:
                    yield ('step-points-at-prose', p, f'[{i}].scenes[{j}].steps[{k}]',
                           f'«{m.group(0)}»: на странице мастера этой прозы нет, скажите её словами шага')
            check = scene.get('check')
            if not steps or not isinstance(check, str):
                continue
            said = set(DC.findall(' '.join(every(steps))))
            for dc in sorted(set(DC.findall(check)) - said, key=int):
                yield ('check-dc-script', p, f'[{i}].scenes[{j}].check',
                       f'Сл {dc} стоит на карточке проверки, но не в шагах сцены')


def prop_findings(src: Path, data: dict[Path, object], seen: dict[str, set[int]]) -> Iterator[Finding]:
    for name, rule, label in (('clues.json', 'clue-unused', 'name'), ('handouts.json', 'handout-unused', 'title')):
        own = next((p for p in data if p.name == name), None)
        if own is None or not isinstance(data[own], list):
            continue
        elsewhere = {s for p, obj in data.items() if p != own for s in every(obj)}
        for i, prop in enumerate(data[own]):
            key = prop.get('key')
            if key not in elsewhere:
                yield rule, own, f'[{i}]', f'на «{key}» не ссылается ни один другой файл книги'
            title = prop.get(label)
            m = RELATIVE_DAY.search(title) if isinstance(title, str) else None
            if m and len(seen.get(key, ())) > 1:
                evenings_ = ', '.join(str(n) for n in sorted(seen[key]))
                yield ('title-relative-day', own, f'[{i}].{label}',
                       f'«{m.group(0)}» в названии, а вещь в игре на вечерах {evenings_}')
            unlock = prop.get('unlock')
            m = UNLOCK_EVENING.search(unlock) if isinstance(unlock, str) else None
            if m and seen.get(key):
                named, first = int(m.group(1) or m.group(2)), min(seen[key])
                if first < named:
                    yield ('handout-before-unlock', own, f'[{i}].unlock',
                           f'выдаётся уже на вечере {first}, а условие выдачи называет вечер {named}')


def button_findings(src: Path, data: dict[Path, object], told: list[tuple[Path, int, dict]]) -> Iterator[Finding]:
    """What a step tells to give has its button, and every clue and handout is given by some step."""
    titles = {h['title']: h['key'] for h in data.get(src / 'handouts.json') or [] if h.get('title')}
    given: set[str] = set()
    for p, i, evening in told:
        places = [(f'[{i}].steps', evening.get('steps') or [])]
        places += [(f'[{i}].scenes[{j}].steps', s.get('steps') or []) for j, s in enumerate(evening.get('scenes') or [])]
        for where, steps in places:
            for n, step in enumerate(steps):
                given |= {step[f] for f in ('handout', 'clue') if isinstance(step.get(f), str)}
                if step.get('kind') == 'roll' and step.get('handout'):
                    yield ('handout-no-button', p, f'{where}[{n}]',
                           'у броска раздатка не показывается: выдайте её следующим шагом')
                for sentence in re.split(r'(?<=[.!?])\s|\n', step.get('text') or ''):
                    for title, key in titles.items():
                        if (f'«{title}»' in sentence.replace(f'с листа «{title}»', '') and GIVE.search(sentence)
                                and step.get('handout') != key):
                            yield ('handout-no-button', p, f'{where}[{n}]',
                                   f'шаг велит выдать «{title}», а кнопки нет: допишите ему handout «{key}»')
    for name, label in (('clues.json', 'name'), ('handouts.json', 'title')):
        for i, prop in enumerate((data.get(src / name) or []) if given else []):
            if prop.get('key') not in given:
                yield 'prop-no-step', src / name, f'[{i}]', f'«{prop.get(label)}» не даёт ни один шаг книги'


def table_problems(text: str) -> Iterator[str]:
    """What the table would do wrong with the rows of one sheet (`rowsFrom`, `tableOf` of the client):
    it takes three or more equal rows of three cells or more, and the first of them for the heading."""
    lines = [line.strip() for line in text.split('\n') if line.strip()]
    at = 0
    while at < len(lines):
        rows = [[cell.strip() for cell in lines[at].split(' | ')]]
        while at + len(rows) < len(lines) and lines[at + len(rows)].count(' | ') == len(rows[0]) - 1:
            rows.append([cell.strip() for cell in lines[at + len(rows)].split(' | ')])
        if len(rows[0]) == 1:
            at += 1
            continue
        shown = lines[at][:60]
        head, first = rows[0], [re.sub(r'\d+', '0', row[0].lower()) for row in rows]
        if len(rows) < 3 or len(head) < 3:
            yield f'строки с « | » не станут таблицей (нужны три строки по три клетки): «{shown}»'
        elif (re.search(r'\d', head[0]) and first[0] == first[1]) or ': ' in head[0] or max(map(len, head)) > 34:
            yield f'у таблицы нет строки заголовков, за неё станет «{shown}»'
        elif head[0].isupper() and any(row[0].isupper() for row in rows[1:]) and not all(row[0].isupper() for row in rows):
            yield f'две таблицы подряд сольются в одну: «{shown}»'
        at += len(rows)


def findings(camp: str, src: Path, data: dict[Path, object], strings: Strings) -> Iterator[Finding]:
    """Every layer finding of one book; `data` is its parsed source files by path."""
    told = evenings(data)
    held = copies(camp.split('/')[-1])
    if held is not None:
        yield from copy_findings(data, held, strings)
    yield from class_findings(src, data, strings)
    yield from scene_findings(told)
    yield from prop_findings(src, data, in_play(told))
    yield from button_findings(src, data, told)
    guide = src / 'table-guide.json'
    for i, sheet in enumerate(data.get(guide) or []):
        for problem in table_problems(sheet.get('text') or ''):
            yield 'sheet-table', guide, f'[{i}].text', problem


def book_scene_findings(book: Path, obj) -> Iterator[Finding]:
    """The scene read-aloud rule for a book of the shelf that has no sources: in a DM book a chapter
    is an evening and a page is a scene. Its sheets are read with it."""
    for i, chapter in enumerate(obj.get('chapters') or []):
        for j, sheet in enumerate(chapter.get('guide') or []):
            for problem in table_problems(sheet.get('text') or ''):
                yield 'sheet-table', book, f'.chapters[{i}].guide[{j}].text', problem
        for j, page in enumerate(chapter.get('pages') or []):
            for rule, detail in depth.scene_problems(page.get('readAloud'), chapter.get('readAloud', '')):
                yield rule, book, f'.chapters[{i}].pages[{j}].readAloud', detail


def free_checks(data: dict[Path, object]) -> tuple[int, int]:
    """(checks that offer a way «без броска», scene checks) of one book."""
    checks = [scene.get('check') for _p, _i, evening in evenings(data)
              for scene in evening.get('scenes') or [] if isinstance(scene.get('check'), str)]
    return sum(1 for c in checks if FREE.search(c)), len(checks)


def baseline() -> dict[str, int]:
    return json.loads(BASELINE.read_text('utf-8')) if BASELINE.exists() else {}


def free_findings(counted: dict[str, tuple[int, int]], allowed: dict[str, int]) -> Iterator[tuple[str, str, str, str]]:
    """(book, rule, where, detail): a book with more free checks than the file allows, or fewer."""
    for camp, (free, total) in sorted(counted.items()):
        was = allowed.get(camp, 0)
        if free > was:
            yield (camp, 'free-check-added', BASELINE.name,
                   f'проверок с путём «без броска» {free} из {total}, а записано {was}: дайте проверке цену')
        elif free < was:
            yield (camp, 'free-check-baseline', BASELINE.name,
                   f'проверок с путём «без броска» стало {free} (было {was}): запишите {free} в {BASELINE.name}')
