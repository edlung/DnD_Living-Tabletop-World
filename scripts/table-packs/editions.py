"""Build the site's optional static editions after Vite writes the core offline cache."""

import argparse
from hashlib import sha256
import json
from pathlib import Path
import re
import shutil
from urllib.parse import unquote, urlsplit
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

ROOT = Path(__file__).resolve().parents[2]
EDITIONS = ROOT / 'editions'
BOOK = EDITIONS / 'lighthouse'
LIBRARY = EDITIONS / 'illustrated'
# The local network launcher reads its own copy of the two file lists.
LAN_LIST = 'lan-files.json'
ARCHIVES = ROOT / 'docs/design/offline-table'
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


def portable_files():
    roles = json.loads((EDITIONS / 'files.json').read_bytes())
    if (BOOK / LAN_LIST).read_bytes() != (EDITIONS / 'files.json').read_bytes():
        raise ValueError(f'{LAN_LIST} differs from files.json. Rebuild with --pack.')
    player = set(roles['player'])
    master = set(roles['master'])
    if (len(player) != len(roles['player']) or len(master) != len(roles['master'])
            or player & master or inventory(BOOK) != player | master):
        raise ValueError('Portable edition contents do not match the two file lists')
    if not {'player.html', 'tv.html'} <= player or 'index.html' not in master:
        raise ValueError('Invalid entry points')
    if {k for k in player if k.startswith('data/')} != {'data/player-heroes.generated.js'}:
        raise ValueError('Unexpected player data')
    for role, names in [('player', player), ('offline', player | master)]:
        files = {name: regular(BOOK, name).read_bytes() for name in names}
        for name in names:
            if name.endswith('.html'):
                for link in LINKS.findall(files[name].decode('utf8')):
                    if not link.startswith('data:') and link not in names:
                        raise ValueError(f'{role} cannot load {link} from {name}')
        files['Начать.txt'] = (EDITIONS / f'{role}.txt').read_bytes()
        files['SHA256SUMS.txt'] = ''.join(
            f'{sha256(data).hexdigest()}  {key}\n' for key, data in sorted(files.items())
        ).encode('utf8')
        yield ARCHIVES / f'lighthouse-{role}.zip', files


def pack(path, files):
    with ZipFile(path, 'w') as archive:
        for name, data in sorted(files.items()):
            info = ZipInfo(name, (2026, 12, 12, 0, 0, 0))
            info.compress_type = ZIP_DEFLATED
            info.external_attr = (0o100755 if name == 'Start.command' else 0o100644) << 16
            archive.writestr(info, data)


def copy_files(root, dest, names):
    dest.mkdir()
    for name in sorted(names):
        (dest / name).parent.mkdir(exist_ok=True, parents=True)
        shutil.copyfile(regular(root, name), dest / name)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument('--check', action='store_true', help='check sources and ZIPs only')
    mode.add_argument('--pack', action='store_true', help='rebuild the two portable ZIPs')
    args = parser.parse_args()
    references = check_library()
    if args.pack:
        shutil.copyfile(EDITIONS / 'files.json', BOOK / LAN_LIST)
    archives = []
    for path, files in portable_files():
        if args.pack:
            pack(path, files)
        with ZipFile(path) as archive:
            if sorted(archive.namelist()) != sorted(files):
                raise ValueError(f'Wrong contents in {path.name}')
            for name, data in files.items():
                if archive.read(name) != data:
                    raise ValueError(f'{path.name} differs from {name}. Rebuild with --pack.')
        archives.append(path.name)
        print(f'{path.name}: {len(files)} files verified')
    if not args.check and not args.pack:
        if not (SITE / 'packs/precache.json').is_file() or not (SITE / 'sw.js').is_file():
            raise ValueError('Run the full site build with pnpm run table:site')
        copy_files(ARCHIVES, SITE / 'downloads', archives)
        copy_files(BOOK, SITE / 'lighthouse', inventory(BOOK))
        copy_files(LIBRARY, SITE / 'illustrated', references)


if __name__ == '__main__':
    main()
