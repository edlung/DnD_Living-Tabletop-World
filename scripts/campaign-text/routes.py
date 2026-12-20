"""The rehearsed table routes (`source/table-routes.json`): their references, checked and set.

The table's book shows a route where it belongs (apps/table/src/dm/forks.ts): the early discovery
on the ending of evening `discovery.chapter`, the lost fight beside `defeat.encounter`, the
follow-up step at a place of the book, and each evening's rehearsed choice and result as «Мелочь на
обратный путь» on its ending (apps/table/src/dm/story.ts). The book's pack reads them from
`fixtures/campaign-library/<id>/book.json`: its `routes` are the source's without `chapters`, which
stand as each chapter's `detour`.

Audit rules (`route_findings`): `route-early-discovery` (the discovery stands on an evening before
one of its clues is found), `route-unknown-clue`, `route-defeat-evening` (the lost fight on another
evening than its encounter), `route-unknown-encounter`, `route-unknown-place`, `route-book-copy`
(the book's routes or an evening's `detour` differ from the source's).

Usage: python3 -B scripts/campaign-text/routes.py <campaign> <refs.json> [--check]
refs.json: {"discovery.chapter": 3, "discovery.clues": ["a", "b"], "defeat.chapter": 2,
"refusal.followup.location": "place"} — only references; prose changes through spread.py. Sets them
in the source and the book, refreshes the book's digest in library.json, then checks the routes.
"""

from __future__ import annotations

import hashlib
import json
import subprocess
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from audit import ROOT  # noqa: E402

REFERENCES = {'discovery.chapter', 'discovery.clues', 'defeat.chapter', 'defeat.encounter',
              'refusal.followup.location', 'discovery.followup.location',
              'defeat.followup.location'}


def book_of(camp: str) -> Path:
    return ROOT / 'fixtures/campaign-library' / camp.split('/')[-1] / 'book.json'


def route_findings(camp: str, src: Path, routes: dict | None = None, book: dict | None = None):
    """(rule, file, path, detail) for every reference of the routes the book does not bear out."""
    file = src / 'table-routes.json'
    book_file = book_of(camp)
    if not file.exists() or not book_file.exists():
        return
    routes = routes if routes is not None else json.loads(file.read_text('utf-8'))
    book = book if book is not None else json.loads(book_file.read_text('utf-8'))
    first: dict[str, int] = {}
    fights: dict[str, int] = {}
    for chapter in book.get('chapters', []):
        for key in chapter.get('clues', []):
            first.setdefault(key, chapter['number'])
        for fight in chapter.get('encounters', []):
            fights.setdefault(fight if isinstance(fight, str) else fight.get('key'), chapter['number'])
    world = json.loads((src / 'world.json').read_text('utf-8'))
    places = {place['key'] for place in world.get('locations', [])}

    found = routes.get('discovery') or {}
    for key in found.get('clues', []):
        if key not in first:
            yield 'route-unknown-clue', file, '.discovery.clues', f'{key}: ни в одном вечере'
        elif first[key] > found.get('chapter', 0):
            yield ('route-early-discovery', file, '.discovery.chapter',
                   f'вечер {found.get("chapter")}, а улика {key} появляется в вечере {first[key]}')
    lost = routes.get('defeat') or {}
    if lost.get('encounter'):
        if lost['encounter'] not in fights:
            yield 'route-unknown-encounter', file, '.defeat.encounter', lost['encounter']
        elif fights[lost['encounter']] != lost.get('chapter'):
            yield ('route-defeat-evening', file, '.defeat.chapter',
                   f'вечер {lost.get("chapter")}, а бой {lost["encounter"]} в вечере {fights[lost["encounter"]]}')
    for part in ('refusal', 'discovery', 'defeat'):
        place = ((routes.get(part) or {}).get('followup') or {}).get('location')
        if place and place not in places:
            yield 'route-unknown-place', file, f'.{part}.followup.location', place
    copy = {k: v for k, v in routes.items() if k != 'chapters'}
    if book.get('routes') != copy:
        yield 'route-book-copy', book_file, '.routes', 'маршруты книги расходятся с источником'
    evenings = {chapter['number']: chapter for chapter in book.get('chapters', [])}
    for step in routes.get('chapters', []):
        shown = (evenings.get(step.get('number')) or {}).get('detour') or {}
        if (shown.get('choice'), shown.get('result')) != (step.get('choice'), step.get('result')):
            yield ('route-book-copy', book_file, f'.chapters[{step.get("number")}].detour',
                   'мелочь вечера в книге расходится с источником')


def put(obj: dict, dotted: str, value) -> None:
    *parents, last = dotted.split('.')
    for name in parents:
        obj = obj.setdefault(name, {})
    obj[last] = value


def main():
    args = [a for a in sys.argv[1:] if a != '--check']
    check = '--check' in sys.argv
    camp, refs_path = args
    refs = json.loads(Path(refs_path).read_text('utf-8'))
    unknown = set(refs) - REFERENCES
    if unknown:
        sys.exit(f'not references: {", ".join(sorted(unknown))} (prose changes through spread.py)')
    src = ROOT / 'campaigns' / camp / 'source'
    file, book_file = src / 'table-routes.json', book_of(camp)
    routes = json.loads(file.read_text('utf-8'))
    book = json.loads(book_file.read_text('utf-8'))
    for dotted, value in refs.items():
        put(routes, dotted, value)
        put(book.setdefault('routes', {}), dotted, value)
    if not check:
        old = hashlib.sha256(book_file.read_bytes()).hexdigest()
        file.write_text(json.dumps(routes, ensure_ascii=False, indent=2) + '\n', 'utf-8')
        book_file.write_text(json.dumps(book, ensure_ascii=False, separators=(',', ':')), 'utf-8')
        subprocess.run(['npx', 'prettier', '--write', str(file)], cwd=ROOT, check=True,
                       stdout=subprocess.DEVNULL)
        library = book_file.parent / 'library.json'
        new = hashlib.sha256(book_file.read_bytes()).hexdigest()
        if library.exists() and old != new:
            library.write_text(library.read_text('utf-8').replace(old, new), 'utf-8')
    problems = list(route_findings(camp, src, routes, book))
    for rule, _file, path, detail in problems:
        print('PROBLEM', rule, path, detail)
    print(f'{"checked" if check else "set"} {len(refs)} references; {len(problems)} problems')
    sys.exit(1 if problems and not check else 0)


if __name__ == '__main__':
    main()
