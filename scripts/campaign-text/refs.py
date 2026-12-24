#!/usr/bin/env python3
"""Sets the references of a campaign's evenings that no text tool reaches, in every copy.

    refs.py <series>/<slug> <refs.json> [--check]

`refs.json` holds any of:
  "participants": {"<evening key>": ["<person key>", …]} — who the evening's list of people names:
      the source's `participants`, the DM book's `people`, the `participants` of its situations in the packages;
  "checks": {"<page key>": [["persuasion", 12], ["athletics", 12]]} — the roll buttons of a scene's
      check (`check.options` of the DM book; the line itself is prose and goes through `spread.py`).
      Every difficulty named here must stand in the check's line, and the line's first in the list;
  "sheet": 0 — which entry of `table-guide.json` is the master sheet: it moves to evening 1 (its
      title must already begin with «Лист мастера», standard §11).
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
KEYS = {'participants', 'checks', 'sheet'}


def problems(refs: dict, book: dict, guide: list) -> list[str]:
    out = [f'unknown part {k!r}' for k in sorted(set(refs) - KEYS)]
    people = {p['key'] for p in book['people']}
    evenings = {c['key']: c for c in book['chapters']}
    pages = {p['key']: p for c in book['chapters'] for p in c['pages']}
    for key, names in refs.get('participants', {}).items():
        if key not in evenings:
            out.append(f'participants.{key}: no such evening')
        out += [f'participants.{key}: no person {n!r}' for n in names if n not in people]
        if len(set(names)) != len(names) or not names:
            out.append(f'participants.{key}: empty or doubled')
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
    if 'sheet' in refs:
        at = refs['sheet']
        if not isinstance(at, int) or at >= len(guide):
            out.append(f'sheet: no entry {at}')
        elif not guide[at]['title'].startswith('Лист мастера'):
            out.append(f'sheet: the entry is titled «{guide[at]["title"]}»')
    return out


def write(data, text: str) -> str:
    """The data in the shape the file already has: one compact line, or prettier's pages."""
    if '\n' not in text.strip():
        return json.dumps(data, ensure_ascii=False, separators=(',', ':')) + text[len(text.rstrip()):]
    return json.dumps(data, ensure_ascii=False, indent=2) + '\n'


def in_source(refs: dict, data) -> bool:
    changed = False
    for chapter in data if isinstance(data, list) else []:
        names = refs.get('participants', {}).get(chapter.get('key')) if isinstance(chapter, dict) else None
        if names and chapter.get('participants') not in (None, names):
            chapter['participants'] = names
            changed = True
    return changed


def in_book(refs: dict, book: dict, sheet: dict | None) -> bool:
    before = json.dumps(book, ensure_ascii=False)
    for chapter in book['chapters']:
        if chapter['key'] in refs.get('participants', {}):
            chapter['people'] = refs['participants'][chapter['key']]
        for page in chapter['pages']:
            if page['key'] in refs.get('checks', {}):
                page['check']['options'] = [{'check': {'kind': 'skill', 'skill': s}, 'dc': dc}
                                            for s, dc in refs['checks'][page['key']]]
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


def in_package(refs: dict, old: dict[str, list], package: dict) -> bool:
    changed = False
    for situation in package.get('situations') or []:
        for key, names in refs.get('participants', {}).items():
            mine = situation.get('key') == key or str(situation.get('key')).startswith(key + '-')
            if mine and situation.get('participants') == old[key] and names != old[key]:
                situation['participants'] = names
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
    found = problems(refs, book, guide)
    if found:
        print('\n'.join(found))
        sys.exit(1)
    old = {c['key']: c['people'] for c in book['chapters']}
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
    if dry:
        print(f'ok  {len(changed)} files would change')
        return
    pretty = [rel for rel, text in changed.items() if '\n' in text.strip()]
    prettier = ROOT / 'node_modules/.bin/prettier'
    if pretty and prettier.exists():
        for rel in pretty:
            done = subprocess.run([str(prettier), '--stdin-filepath', rel], cwd=ROOT, check=True,
                                  input=changed[rel], capture_output=True, text=True)
            changed[rel] = done.stdout
    print(f'{len(changed)} files changed, {copies.carry(changed)} digests refreshed')


if __name__ == '__main__':
    main()
