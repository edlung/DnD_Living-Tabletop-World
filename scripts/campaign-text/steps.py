#!/usr/bin/env python3
"""Writes a campaign's scene scripts (ADR 0110) into its source and its DM book.

    steps.py <series>/<slug> <steps.json> [--check]

`steps.json` holds `{"chapters": {"<chapter key>": [step, …]}, "pages": {"<page key>": [step, …]}}`:
an evening's opening script by its chapter key, a scene's script by its page key in the book
(`festival-scene-1`). The script replaces whatever steps the place had. A step's `optional` is set
from its `when` («Если…», «Только если…») unless the step says it. The checks: known kinds, people,
clues and handouts the book has, a person step that names someone, every script ending with `end`,
no «справа»/«слева» (the table's cards are on another page on a narrow screen). `--check` writes
nothing. The source is pretty JSON (prettier is run on it), the book one compact line; the digests
of both in `library.json` and `verification.json` follow.
"""
import hashlib
import json
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
KINDS = {'do', 'enter', 'talk', 'clue', 'roll', 'end'}
FIELDS = {'kind', 'optional', 'when', 'text', 'person', 'name', 'look', 'voice', 'line', 'topics',
          'keep', 'clue', 'handout', 'bridge'}
OPTIONAL = re.compile(r'^(Если|Только если|Когда-нибудь|По желанию)\b')
# A side of the screen, not of the table: «соседу справа», «справа от двери» are the story's.
SIDES = re.compile(r'(?<!соседу )(?<!сидящему )\b(справа|слева)\b(?! от)', re.I)


def digests(raw: bytes) -> tuple[str, str]:
    canon = json.dumps(json.loads(raw), ensure_ascii=False, separators=(',', ':'), sort_keys=True)
    return hashlib.sha256(raw).hexdigest(), hashlib.sha256(canon.encode()).hexdigest()


def check(steps: list, where: str, book: dict) -> list[str]:
    people = {p['key'] for p in book['people']}
    clues = {c['key'] for c in book['clues']}
    handouts = {h['key'] for h in book['handouts']}
    out = []
    if not steps or steps[-1].get('kind') != 'end':
        out.append(f'{where}: the script must end with an «end» step')
    for i, s in enumerate(steps):
        at = f'{where}[{i}]'
        if s.get('kind') not in KINDS:
            out.append(f'{at}: unknown kind {s.get("kind")!r}')
        if set(s) - FIELDS:
            out.append(f'{at}: unknown fields {sorted(set(s) - FIELDS)}')
        if s.get('person') and s['person'] not in people:
            out.append(f'{at}: no person {s["person"]!r} in the book')
        if s.get('clue') and s['clue'] not in clues:
            out.append(f'{at}: no clue {s["clue"]!r} in the book')
        if s.get('handout') and s['handout'] not in handouts:
            out.append(f'{at}: no handout {s["handout"]!r} in the book')
        if s.get('kind') in ('enter', 'talk') and not (s.get('person') or s.get('name')):
            out.append(f'{at}: a person step names nobody')
        if s.get('kind') in ('do', 'roll') and not s.get('text'):
            out.append(f'{at}: a {s["kind"]} step without text')
        for t in s.get('topics', []):
            if not (t.get('ask') and t.get('say')):
                out.append(f'{at}: a topic needs «ask» and «say»')
        text = json.dumps(s, ensure_ascii=False)
        if SIDES.search(text):
            out.append(f'{at}: «справа/слева» points at a side of the screen')
    return out


def with_optional(steps: list) -> list:
    return [{**s, 'optional': True} if 'optional' not in s and OPTIONAL.match(s.get('when', ''))
            else s for s in steps]


def main() -> None:
    args = [a for a in sys.argv[1:] if a != '--check']
    dry = '--check' in sys.argv
    camp, patch_path = args
    slug = camp.split('/')[-1]
    src = ROOT / 'campaigns' / camp / 'source'
    book_path = ROOT / 'fixtures/campaign-library' / slug / 'book.json'
    patch = json.loads(Path(patch_path).read_text('utf-8'))
    book = json.loads(book_path.read_text('utf-8'))

    problems = []
    by_chapter = {c['key']: c for c in book['chapters']}
    by_page = {p['key']: (c, i) for c in book['chapters'] for i, p in enumerate(c['pages'])}
    for key, steps in patch.get('chapters', {}).items():
        if key not in by_chapter:
            problems.append(f'chapters.{key}: no such chapter in the book')
        problems += check(steps, f'chapters.{key}', book)
    for key, steps in patch.get('pages', {}).items():
        if key not in by_page:
            problems.append(f'pages.{key}: no such page in the book')
        problems += check(steps, f'pages.{key}', book)

    # A book written for the table alone (`broken-wheel`) has no source: only its book is written.
    files = sorted(p for p in src.glob('*.json')
                   if isinstance(json.loads(p.read_text('utf-8')), list)) if src.exists() else []
    sources = {p: json.loads(p.read_text('utf-8')) for p in files}
    src_chapter = {c.get('key'): (p, c) for p, data in sources.items() for c in data
                   if isinstance(c, dict) and 'scenes' in c}
    for key in {*patch.get('chapters', {}), *(by_page[k][0]['key'] for k in patch.get('pages', {})
                                              if k in by_page)}:
        if files and key not in src_chapter:
            problems.append(f'{key}: the chapter is not found in {src.relative_to(ROOT)}')
    for key in patch.get('pages', {}):
        if key in by_page and by_page[key][0]['key'] in src_chapter:
            chapter, i = by_page[key]
            scenes = src_chapter[chapter['key']][1]['scenes']
            if i >= len(scenes) or scenes[i].get('title') != chapter['pages'][i]['title']:
                problems.append(f'pages.{key}: the source scene {i} is not the book page')
    if problems:
        print('\n'.join(problems))
        sys.exit(1)
    if dry:
        print(f'ok  {len(patch.get("chapters", {}))} openings, {len(patch.get("pages", {}))} scenes')
        return

    before = {p: p.read_bytes() for p in [*files, book_path]}
    for key, steps in patch.get('chapters', {}).items():
        steps = with_optional(steps)
        by_chapter[key]['steps'] = steps
        if key in src_chapter:
            src_chapter[key][1]['steps'] = steps
    for key, steps in patch.get('pages', {}).items():
        steps = with_optional(steps)
        chapter, i = by_page[key]
        chapter['pages'][i]['steps'] = steps
        if chapter['key'] in src_chapter:
            src_chapter[chapter['key']][1]['scenes'][i]['steps'] = steps
    touched = {src_chapter[k][0] for k in patch.get('chapters', {}) if k in src_chapter}
    touched |= {src_chapter[by_page[k][0]['key']][0] for k in patch.get('pages', {})
                if by_page[k][0]['key'] in src_chapter}
    for p in touched:
        p.write_text(json.dumps(sources[p], ensure_ascii=False, indent=2) + '\n', 'utf-8')
    prettier = ROOT / 'node_modules/.bin/prettier'
    if touched and prettier.exists():
        subprocess.run([str(prettier), '--write', *map(str, touched)], check=True,
                       capture_output=True)
    book_path.write_text(json.dumps(book, ensure_ascii=False, separators=(',', ':')), 'utf-8')

    swaps = {}
    for p, old in before.items():
        for o, n in zip(digests(old), digests(p.read_bytes())):
            if o != n:
                swaps[o] = n
    refreshed = 0
    for record in (book_path.parent / 'library.json', ROOT / 'campaigns' / camp / 'verification.json'):
        if not record.exists():
            continue
        text = record.read_text('utf-8')
        fresh = text
        for o, n in swaps.items():
            if o in fresh:
                fresh = fresh.replace(o, n)
                refreshed += 1
        if fresh != text:
            record.write_text(fresh, 'utf-8')
    print(f'written  {len(patch.get("chapters", {}))} openings, {len(patch.get("pages", {}))} '
          f'scenes; {len(touched)} source files; {refreshed} digests refreshed')


if __name__ == '__main__':
    main()
