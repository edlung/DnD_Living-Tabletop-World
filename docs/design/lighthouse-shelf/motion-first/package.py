"""Pack only the names supplied by motion-first.mjs. Never scan the user's working folder."""

from json import load
from pathlib import Path
from runpy import run_path
from sys import stdin
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

HERE = Path(__file__).resolve().parent
BUILD = HERE / "dist"
EDITION = run_path(str(HERE.parents[3] / "scripts/offline-table/package.py"))


def pack(name, files):
    path = HERE / name
    temporary = path.with_suffix(".zip.tmp")
    with ZipFile(temporary, "w") as archive:
        for key, data in sorted(files.items()):
            info = ZipInfo(key, (2026, 12, 11, 0, 0, 0))
            info.compress_type = ZIP_DEFLATED
            info.external_attr = 0o100644 << 16
            archive.writestr(info, data)
    with ZipFile(temporary) as check:
        assert check.testzip() is None and set(check.namelist()) == set(files)
    temporary.replace(path)


if __name__ == "__main__":
    contents = {k: (BUILD / k).read_bytes() for k in load(stdin)}
    allowed = EDITION["PLAYER"]
    if not allowed.issubset(contents) or "data/dm-book.js" not in contents:
        raise SystemExit("Missing edition assets")
    player = {
        k: data for k, data in contents.items()
        if k in allowed or k.startswith(("fonts/", "runtime/"))
    }
    player["Начать.txt"] = (EDITION["PLAYER_GUIDE"] + """
Сохранения эскиза отделены от обычного издания.
""").encode("utf-8")
    pack("lighthouse-motion-first.zip", contents)
    pack("lighthouse-player-motion.zip", player)
