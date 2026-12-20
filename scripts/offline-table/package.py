"""Pack the built edition for a physical table and a separate player's device."""

from hashlib import sha256
from html.parser import HTMLParser
import json
from pathlib import Path
import shutil
import subprocess
import sys
from tempfile import TemporaryDirectory
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

ROOT = Path(__file__).resolve().parents[2]
BUILD = ROOT / "apps/web/build"
DEST = ROOT / "docs/design/offline-table"
FILES = json.loads(Path(__file__).with_name("files.json").read_text())
BOOK_GUIDE = Path(__file__).with_name('book-guide.txt').read_text(encoding='utf-8')
PLAYER_GUIDE = Path(__file__).with_name('player-guide.txt').read_text(encoding='utf-8')


class Links(HTMLParser):
    def __init__(self, files):
        super().__init__()
        self.files = files

    def handle_starttag(self, tag, attrs):
        for key, value in attrs:
            if key in ('href', 'src') and value not in self.files and value != 'data:,':
                raise ValueError(f'Unknown reference: {value}')


def pack(path, files, guide):
    contents = files | {"Начать.txt": guide.encode("utf-8")}
    for name, data in files.items():
        if name.endswith(".html"):
            parser = Links(files)
            parser.feed(data.decode("utf-8"))
            parser.close()
    manifest = ''.join(f'{sha256(data).hexdigest()}  {name}\n'
                       for name, data in sorted(contents.items()))
    contents['SHA256SUMS.txt'] = manifest.encode('utf-8')
    with ZipFile(path, "w") as archive:
        for key, data in sorted(contents.items()):
            info = ZipInfo(key, (2026, 12, 12, 0, 0, 0))
            info.compress_type = ZIP_DEFLATED
            info.external_attr = (0o100755 if key == 'Start.command' else 0o100644) << 16
            archive.writestr(info, data)
    unpacked = path.with_suffix('')
    with ZipFile(path) as check:
        if check.testzip() is not None or sorted(check.namelist()) != sorted(contents):
            raise ValueError(f"Cannot verify archive {path.name}")
        check.extractall(unpacked)
    for name, data in contents.items():
        if (unpacked/name).read_bytes() != data:
            raise ValueError(f'Bytes changed: {name}')
    return unpacked


def assemble(build, dest, *, play=False, check=False):
    names = FILES['player'] + FILES['master']
    if len(set(names)) != len(names):
        raise ValueError('Duplicate paths')
    files = {}
    for name in names:
        path = build/name
        if path.resolve() != build.resolve()/name or '..' in path.parts or Path(name).is_absolute():
            raise ValueError(name)
        files[name] = path.read_bytes()
        if not files[name]:
            raise ValueError(f'Empty file: {name}')
    player = {name: files[name] for name in FILES['player']}
    dest.mkdir(parents=True, exist_ok=True)
    with TemporaryDirectory(dir=None if check else dest, prefix='.packing-') as tmp:
        folder = Path(tmp)
        book = pack(folder/'lighthouse-offline.zip', files, BOOK_GUIDE)
        sheet = pack(folder/'lighthouse-player.zip', player, PLAYER_GUIDE)
        if play:
            command = ['node', 'scripts/offline-table/verify.mjs',
                       '--book-file', book/'index.html', '--player-file', sheet/'player.html']
            for options in [[], ['--webkit']]:
                subprocess.run(command + options, cwd=ROOT, check=True)
        if check:
            return
        installed = []
        try:
            for archive in sorted(folder.glob('*.zip')):
                target = dest/archive.name
                old = archive.with_suffix('.previous')
                if target.exists():
                    shutil.copyfile(target, old)
                archive.replace(target)
                installed.append((target, old))
        except OSError:
            for target, old in installed:
                if old.exists():
                    old.replace(target)
                else:
                    target.unlink()
            raise


if __name__ == '__main__':
    if sys.argv[1:] not in ([], ['--check']):
        raise SystemExit('Usage: package.py [--check]')
    subprocess.run(['node', 'scripts/offline-table/verify-assembly.mjs'], cwd=ROOT, check=True)
    assemble(BUILD, DEST, play=True, check=bool(sys.argv[1:]))
