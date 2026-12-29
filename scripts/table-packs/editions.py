"""Add the illustrated references to the site after Vite writes the core offline cache."""

import argparse
from pathlib import Path
import re
import shutil
from urllib.parse import unquote, urlsplit

ROOT = Path(__file__).resolve().parents[2]
EDITIONS = ROOT / 'editions'
LIBRARY = EDITIONS / 'illustrated'
SITE = ROOT / 'apps/table/dist'
INDEX = 'campaigns/interface/index.html'
LINKS = re.compile(
    r"""(?:\b(?:href|src|poster)\s*=\s*["']|url\(["']?|@import\s+["'])([^'")]+)""", re.I)


def regular(root, name):
    path = root / name
    if (Path(name).is_absolute() or '..' in path.parts or path.resolve() != path
            or not path.is_file() or not path.is_relative_to(root)):
        raise ValueError(f'Invalid edition file {name}')
    return path


def inventory(root):
    return {str(f.relative_to(root)) for f in root.rglob('*') if f.is_file()}


def check_library():
    """Only publish the closed set of static documents reachable from the DM index."""
    todo, seen = [INDEX], set()
    while todo:
        name = todo.pop()
        if name in seen:
            continue
        path = regular(LIBRARY, name)
        if path.suffix not in {'.html', '.css', '.md', '.svg', '.webp', '.woff2'}:
            raise ValueError(f'Unexpected reference file {name}')
        seen.add(name)
        if path.suffix not in {'.html', '.css'}:
            continue
        text = path.read_text(encoding='utf8')
        if re.search(r'<script\b', text, re.I):
            raise ValueError(f'Script in static library {name}')
        for link in LINKS.findall(text):
            if link.startswith(('#', 'data:')):
                continue
            parts = urlsplit(link)
            if parts.scheme or parts.netloc:
                raise ValueError(f'External document link in {name}')
            target = (path.parent / unquote(parts.path)).resolve()
            todo.append(str(target.relative_to(LIBRARY)))
    extra = inventory(LIBRARY) - seen
    if extra:
        raise ValueError(f'Unreferenced files in the DM edition: {sorted(extra)[:5]}')
    print(f'Illustrated edition: {len(seen)} reachable files')
    return seen


def copy_files(root, dest, names):
    dest.mkdir()
    for name in sorted(names):
        (dest / name).parent.mkdir(exist_ok=True, parents=True)
        shutil.copyfile(regular(root, name), dest / name)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true', help='check the sources only')
    args = parser.parse_args()
    references = check_library()
    if not args.check:
        if not (SITE / 'packs/precache.json').is_file() or not (SITE / 'sw.js').is_file():
            raise ValueError('Run the full site build with pnpm run table:site')
        copy_files(LIBRARY, SITE / 'illustrated', references)


if __name__ == '__main__':
    main()
