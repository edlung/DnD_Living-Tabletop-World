"""Split every campaign's prose into ordered reading chunks for the critics.

Usage: python3 -B prepare.py <repo-root> <out-dir>
For each of the 53 library campaigns (campaigns/**/source) and the two built-in adventures
(fixtures/ravenford-ru, fixtures/hollowmere-ru) writes <out-dir>/<id>/NN-<part>.txt, each at most
LIMIT characters, lines kept whole. Lines are the addresses of scripts/campaign-text/dump.py:
`<file>#<path> [<words>w] <text>`. Prints a manifest line per campaign.
"""

from __future__ import annotations

import json
import re
import subprocess
import sys
from pathlib import Path

LIMIT = 24000


def chunks(text: str) -> list[str]:
    out, cur = [], ''
    for line in text.splitlines(keepends=True):
        if cur and len(cur) + len(line) > LIMIT:
            out.append(cur)
            cur = ''
        cur += line
    if cur.strip():
        out.append(cur)
    return out


def dump(root: Path, camp: str, *args: str) -> str:
    return subprocess.run(
        ['python3', '-B', str(root / 'scripts/campaign-text/dump.py'), camp, *args],
        capture_output=True, text=True, check=True, cwd=root,
    ).stdout


def json_lines(root: Path, path: Path, label: str) -> str:
    sys.path.insert(0, str(root / 'scripts/campaign-text'))
    from dump import lines, words  # noqa: E402
    data = json.loads(path.read_text('utf-8'))
    return ''.join(f'{label}#{p} [{words(t)}w] {t}\n' for p, t in lines(data))


def write(out: Path, parts: list[tuple[str, str]]) -> list[tuple[str, int]]:
    out.mkdir(parents=True, exist_ok=True)
    for old in out.glob('*.txt'):
        old.unlink()
    files, n = [], 0
    for name, text in parts:
        pieces = chunks(text)
        for i, piece in enumerate(pieces):
            n += 1
            suffix = f'-{chr(97 + i)}' if len(pieces) > 1 else ''
            fname = f'{n:02d}-{name}{suffix}.txt'
            (out / fname).write_text(piece, 'utf-8')
            files.append((fname, len(piece)))
    return files


def library(root: Path, out_root: Path, matrix: dict) -> None:
    for src in sorted(root.glob('campaigns/**/source')):
        camp = str(src.parent.relative_to(root / 'campaigns'))
        cid = camp.split('/')[-1]
        head = f'# {camp}\n\n'
        for doc in ('README.md', 'AGENTS.md'):
            p = src.parent / doc
            if p.exists():
                head += f'===== {doc} =====\n{p.read_text("utf-8")}\n'
        entry = matrix.get(camp)
        if entry:
            head += ('===== campaigns/distinctness/matrix.json (замысел различий) =====\n'
                     + json.dumps(entry, ensure_ascii=False, indent=1) + '\n')
        parts = [('readme', head)]
        for part in ('brief', 'world', 'cast', 'clues', 'handouts', 'pocket'):
            parts.append((part, dump(root, camp, '--part', part)))
        nums = set()
        for p in src.glob('*.json'):
            if re.fullmatch(r'(?:sessions|act)-\d+\.json', p.name):
                nums.update(ev.get('number') for ev in json.loads(p.read_text('utf-8')))
        for n in sorted(nums):
            parts.append((f'evening-{n}', dump(root, camp, '--evening', str(n))))
        files = write(out_root / cid, parts)
        print(f'{cid}\t{camp}\t{len(nums)} evenings\t{len(files)} files\t'
              f'{sum(s for _, s in files)} chars')


def builtins(root: Path, out_root: Path) -> None:
    for name, cid in (('ravenford-ru', 'ravenford'), ('hollowmere-ru', 'hollowmere')):
        d = root / 'fixtures' / name
        head = f'# builtin/{name}\n\n'
        for doc in ('AGENTS.md', 'GLOSSARY.md'):
            p = d / doc
            if p.exists():
                head += f'===== {doc} =====\n{p.read_text("utf-8")}\n'
        parts = [('readme', head)]
        book = json.loads((d / 'book.json').read_text('utf-8'))
        tmp = out_root / f'.{cid}-book'
        tmp.mkdir(parents=True, exist_ok=True)
        for key, val in book.items():
            if key == 'chapters':
                for i, ch in enumerate(val):
                    f = tmp / f'chapter-{i + 1}.json'
                    f.write_text(json.dumps(ch, ensure_ascii=False), 'utf-8')
                    text = json_lines(root, f, 'book.json').replace(
                        'book.json#', f'book.json#.chapters[{i}]')
                    parts.append((f'chapter-{i + 1}', text))
            elif isinstance(val, (list, dict)) and val:
                f = tmp / f'{key}.json'
                f.write_text(json.dumps(val, ensure_ascii=False), 'utf-8')
                text = json_lines(root, f, 'book.json').replace('book.json#', f'book.json#.{key}')
                parts.append((f'book-{key}', text))
        for p in sorted(d.glob('*.json')):
            if p.name in ('book.json', 'library.json') or p.name.endswith('-boundary.json'):
                continue
            parts.append((p.stem, json_lines(root, p, p.name)))
        files = write(out_root / cid, parts)
        print(f'{cid}\tbuiltin/{name}\t{len(book["chapters"])} chapters\t{len(files)} files\t'
              f'{sum(s for _, s in files)} chars')


def main() -> None:
    root, out_root = Path(sys.argv[1]).resolve(), Path(sys.argv[2]).resolve()
    matrix = {e['id']: e for e in json.loads(
        (root / 'campaigns/distinctness/matrix.json').read_text('utf-8'))}
    library(root, out_root, matrix)
    builtins(root, out_root)


if __name__ == '__main__':
    main()
