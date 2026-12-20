"""One change in every copy of the library's texts, with the digests that follow.

A book's text stands in many files: the sources, the DM book, the packages and table editions,
and the studio's kept outputs (HTML, SVG maps, README). spread.py carries one rewritten field;
the tools built on this module (dm_word.py, table_words.py) carry a rule — the same change
wherever the text stands. `campaigns/distinctness/` is a record of a past rework and is left
alone.
"""

from __future__ import annotations

import hashlib
import json
import subprocess
from collections.abc import Callable
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]

SUFFIXES = ('.json', '.html', '.md', '.svg')
SKIP = ('campaigns/distinctness/',)
RECORDS = ('library.json', 'verification.json')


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


def pending(change: Callable[[str, str], str]) -> dict[str, str]:
    """The files `change(path, text)` would rewrite, with their new text."""
    out: dict[str, str] = {}
    for rel in tracked():
        text = (ROOT / rel).read_text('utf-8')
        fresh = change(rel, text)
        if fresh != text:
            out[rel] = fresh
    return out


def carry(changed: dict[str, str]) -> int:
    """Write the new texts and refresh the digests recorded for the changed files."""
    swaps: dict[str, str] = {}
    for rel, fresh in changed.items():
        path = ROOT / rel
        before = digests(path)
        if path.suffix == '.json':
            json.loads(fresh)
        path.write_text(fresh, 'utf-8')
        swaps.update(zip(before, digests(path)))
    refreshed = 0
    for rel in tracked():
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
    return refreshed
