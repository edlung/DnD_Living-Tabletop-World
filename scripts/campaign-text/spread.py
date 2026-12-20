"""Apply a prose patch to one campaign's sources and carry it into every copy of the text.

Usage: python3 -B scripts/campaign-text/spread.py <campaign> <patch.json> [--force] [--check]

Since the studio's builders left (offline Stage 1270) nothing regenerates the copies of a
campaign's text, so a source edit alone never reaches the table. This tool runs apply.py (same
patch, same checks), then puts each new text wherever the old one stands: the DM book
(`fixtures/campaign-library/<id>/book.json`, which the table's packs read), the party-size
packages (`fixtures/campaign-library/<id>/packages/`, `assets/table-editions/`) and the studio's
last outputs kept in the campaign folder (`package.json`, `variants/`, the HTML books and
handouts) and its reference page `campaigns/interface/<id>.html`. Files keep their formatting: the text is replaced in place. Digests that follow from a
changed file (a package, the book, a source file hashed as written) are refreshed in
`library.json` and `verification.json`; a series' own digest of its whole source is not. `--check` only validates.

The report names, per address, how many copies changed. NOT CARRIED means no copy holds the old
text as written (a check line the book keeps as fields, a new field): change those copies by hand.
LEFT means the old text still stands inside a longer text somewhere (a handout's title inside a
package's sentence): a text under 40 characters is only replaced where it is the whole value.
"""

from __future__ import annotations

import hashlib
import html
import json
import subprocess
import sys
from collections import Counter
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from apply import walk  # noqa: E402
from audit import ROOT  # noqa: E402

SHORT = 40  # a shorter text is only replaced as a whole JSON value: a phrase may stand elsewhere


def sources(src: Path) -> dict[str, object]:
    return {p.name: json.loads(p.read_text('utf-8')) for p in sorted(src.glob('*.json'))}


def text_at(data: dict[str, object], addr: str) -> str:
    fname, _, path = addr.partition('#')
    try:
        value = walk(data[fname], path)[2]
    except (KeyError, IndexError, TypeError):
        return ''
    return value if isinstance(value, str) else ''


def strings(obj, path=''):
    if isinstance(obj, str):
        yield path, obj
    elif isinstance(obj, list):
        for i, v in enumerate(obj):
            yield from strings(v, f'{path}[{i}]')
    elif isinstance(obj, dict):
        for k, v in obj.items():
            yield from strings(v, f'{path}.{k}')


def kind(rel: str) -> str:
    if rel.endswith('/book.json'):
        return 'book'
    if '/packages/' in rel or '/table-editions/' in rel:
        return 'packages'
    if rel.endswith('.html'):
        return 'html'
    return 'studio'


def forms(old: str, new: str, suffix: str):
    """The same replacement as each kind of file writes the text."""
    if suffix == '.json':
        if len(old) < SHORT:
            yield json.dumps(old, ensure_ascii=False), json.dumps(new, ensure_ascii=False)
        else:
            yield json.dumps(old, ensure_ascii=False)[1:-1], json.dumps(new, ensure_ascii=False)[1:-1]
    elif suffix == '.html' and len(old) >= SHORT:
        seen = set()
        for quote in (False, True):
            for join in ('\n', '</p><p>'):
                o = join.join(html.escape(x, quote=quote) for x in old.split('\n'))
                n = join.join(html.escape(x, quote=quote) for x in new.split('\n'))
                if o not in seen:
                    seen.add(o)
                    yield o, n
    elif suffix == '.md' and len(old) >= SHORT:
        yield old, new


def left_in(old: str, new: str, suffix: str, text: str) -> bool:
    """Whether a file still holds the old text, in the shape that kind of file writes it, anywhere
    but inside the new text (a new text may contain its old one whole)."""
    if suffix == '.json':
        write = lambda t: json.dumps(t, ensure_ascii=False)[1:-1]  # noqa: E731
    else:
        write = lambda t: html.escape(t, quote=False)  # noqa: E731
    return write(old) in text.replace(write(new), '')


def digests(paths: list[Path]) -> dict[Path, tuple[str, str]]:
    out = {}
    for p in paths:
        raw = p.read_bytes()
        canon = json.dumps(json.loads(raw), ensure_ascii=False, separators=(',', ':'), sort_keys=True)
        out[p] = (hashlib.sha256(raw).hexdigest(), hashlib.sha256(canon.encode()).hexdigest())
    return out


def main():
    args = sys.argv[1:]
    flags = [a for a in args if a in ('--force', '--check')]
    camp, patch_path = [a for a in args if a not in flags]
    src = ROOT / 'campaigns' / camp / 'source'
    slug = camp.split('/')[-1]
    patch = json.loads(Path(patch_path).read_text('utf-8'))
    olds = {addr: text_at(sources(src), addr) for addr in patch}
    written = sorted(src.glob('*.json'))
    before = digests(written)

    apply = Path(__file__).resolve().parent / 'apply.py'
    done = subprocess.run([sys.executable, '-B', str(apply), camp, patch_path, *flags])
    if done.returncode or '--check' in flags:
        sys.exit(done.returncode)

    after = sources(src)
    pairs = sorted(((a, olds[a], text_at(after, a)) for a in patch), key=lambda x: -len(x[1]))
    pairs = [(a, o, n) for a, o, n in pairs if o != n]
    by_old: dict[str, str] = {}
    for addr, old, new in pairs:
        if old and by_old.setdefault(old, new) != new:
            sys.exit(f'{addr}: the same old text gets two new texts; change the copies by hand')
    still = {o for _, o, _ in pairs if o}
    for fname, data in after.items():
        for path, value in strings(data):
            if value in still:
                print(f'WARN  {fname}#{path} still holds an old text that the copies lose')

    dirs = [f'campaigns/{camp}', f'fixtures/campaign-library/{slug}']
    listed = subprocess.run(['git', 'ls-files', '-z', '--', *dirs], cwd=ROOT, check=True,
                            capture_output=True, text=True).stdout.split('\0')
    files = [ROOT / f for f in listed if f and '/source/' not in f
             and Path(f).suffix in ('.json', '.html', '.md')]
    reference = ROOT / 'campaigns/interface' / f'{slug}.html'  # the studio's page of the book
    if reference.exists():
        files.append(reference)
    before.update(digests([p for p in files if p.suffix == '.json']))

    counts: dict[str, Counter] = {addr: Counter() for addr, _, _ in pairs}
    changed = []
    for p in files:
        text = p.read_text('utf-8')
        fresh = text
        for addr, old, new in pairs:
            if not old:
                continue
            for o, n in forms(old, new, p.suffix):
                hits = fresh.count(o)
                if hits:
                    fresh = fresh.replace(o, n)
                    counts[addr][kind(str(p.relative_to(ROOT)))] += hits
        if fresh != text:
            if p.suffix == '.json':
                json.loads(fresh)
            p.write_text(fresh, 'utf-8')
            changed.append(p)

    swaps = {}
    for p, (raw, canon) in digests([*written, *(p for p in changed if p.suffix == '.json')]).items():
        swaps[before[p][0]] = raw
        swaps[before[p][1]] = canon
    records = [ROOT / dirs[1] / 'library.json', ROOT / dirs[0] / 'verification.json']
    refreshed = 0
    for record in records:
        if not record.exists():
            continue
        text = record.read_text('utf-8')
        fresh = text
        for old, new in swaps.items():
            if old != new and old in fresh:
                fresh = fresh.replace(old, new)
                refreshed += 1
        if fresh != text:
            record.write_text(fresh, 'utf-8')

    texts = {p: p.read_text('utf-8') for p in files}
    for addr, old, new in pairs:
        c = counts[addr]
        where = ', '.join(f'{k} {c[k]}' for k in ('book', 'packages', 'studio', 'html') if c[k])
        print(f'{"carried" if where else "NOT CARRIED"}  {addr}: {where or "no copy holds the old text"}')
        if where and not c['book'] and not c['packages']:
            print(f'WARN  {addr}: neither the DM book nor a package changed')
        left = [p for p, text in texts.items() if old and left_in(old, new, p.suffix, text)]
        if left:
            print(f'LEFT  {addr}: the old text still stands inside other text in {len(left)} files '
                  f'(a short name is only replaced as a whole value), first {left[0].relative_to(ROOT)}')
    print(f'{len(changed)} files changed, {refreshed} digests refreshed')


if __name__ == '__main__':
    main()
