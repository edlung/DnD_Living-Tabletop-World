"""Daily copies of the only game data that lives on the VPS (apps/studio/AGENTS.md, "The daily copy").

    backup.py make                               an archive of each folder, unpacked and compared at once
    backup.py check <archive>                    unpacks an archive aside and compares every file's SHA-256
    backup.py restore studio|relay [<archive>]   puts a copy, the newest one, in the live folder's place

An archive holds `data/…` and `SHA256SUMS`, so it can be opened with `tar` alone. Python's standard library only.
"""

import hashlib
import io
import os
import re
import shutil
import stat
import subprocess
import sys
import tarfile
import tempfile
import time
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import NamedTuple

KEEP_DAYS = 14
# Other sites live on the same disk: a copy that would leave less than this free is not made.
SPARE_BYTES = 2 * 1024**3
# Both containers work as this user.
OWNER = 1000
# The tests' folder; on the server the real root.
ROOT = Path(os.environ.get("LTW_BACKUP_ROOT", "/"))
SUMS = "SHA256SUMS"


class Trouble(Exception):
    pass


class Kept(NamedTuple):
    name: str
    live: Path
    container: str

    @property
    def shelf(self) -> Path:
        return ROOT / f"var/backups/ltw-{self.name}"

    def copies(self) -> list[tuple[datetime, Path]]:
        """The archives on the shelf by the time in their names, the newest last."""
        named = re.compile(rf"ltw-{self.name}-(\d{{8}}T\d{{6}}Z)\.tar\.gz")
        found = [(named.fullmatch(path.name), path) for path in self.shelf.glob("*.tar.gz")]
        return sorted((moment(match[1]), path) for match, path in found if match)


KEPT = {
    kept.name: kept
    for kept in (
        Kept("studio", ROOT / "opt/ltw-studio/data", "ltw-studio-studio-1"),
        Kept("relay", ROOT / "opt/ltw-relay/tables", "ltw-relay-relay-1"),
    )
}


def moment(stamp: str) -> datetime:
    return datetime.strptime(stamp, "%Y%m%dT%H%M%SZ").replace(tzinfo=timezone.utc)


def stamp_of(when: datetime) -> str:
    return when.strftime("%Y%m%dT%H%M%SZ")


def listing(live: Path) -> dict[str, tuple[int, int, int]]:
    """Every file of the folder. What the services write aside (`*.tmp`) and their locks are not data."""

    def stop(error: OSError) -> None:
        raise error

    found = {}
    for folder, folders, names in os.walk(live, onerror=stop):
        folders[:] = [name for name in folders if not name.endswith(".lock")]
        for name in [*folders, *(name for name in names if not name.endswith(".tmp"))]:
            path = Path(folder, name)
            info = path.lstat()
            if stat.S_ISDIR(info.st_mode):
                continue
            # A link could lead root out of the folder, to the keys for one.
            if not stat.S_ISREG(info.st_mode):
                raise Trouble(f"{path} is not a plain file")
            key = path.relative_to(live).as_posix()
            found[key] = (info.st_ino, info.st_size, info.st_mtime_ns)
    return dict(sorted(found.items()))


def write(live: Path, names: list[str], part: Path) -> None:
    sums = []
    with open(part, "wb", opener=lambda path, flags: os.open(path, flags, 0o600)) as out:
        with tarfile.open(fileobj=out, mode="w:gz") as tar:
            for name in names:
                with open(os.open(live / name, os.O_RDONLY | os.O_NOFOLLOW), "rb") as file:
                    info = tar.gettarinfo(arcname=f"data/{name}", fileobj=file)
                    data = file.read()
                info.size = len(data)
                tar.addfile(info, io.BytesIO(data))
                sums.append(f"{hashlib.sha256(data).hexdigest()}  data/{name}\n")
            said = "".join(sums).encode()
            info = tarfile.TarInfo(SUMS)
            info.size, info.mode, info.mtime = len(said), 0o600, int(time.time())
            tar.addfile(info, io.BytesIO(said))
        out.flush()
        os.fsync(out.fileno())


def pack(live: Path, part: Path) -> None:
    """The folder as it was at one moment: the services are not stopped, so a change begins it anew."""
    for _ in range(5):
        try:
            before = listing(live)
            if not before:
                raise Trouble(f"{live} has no files: no copy is made and no old one is deleted")
            write(live, list(before), part)
            if listing(live) == before:
                return
        except FileNotFoundError:
            pass
        time.sleep(2)
    raise Trouble(f"{live} is missing, or it changed all the while")


def unpack(archive: Path, into: Path) -> int:
    """Unpacks an archive and compares every file with its SHA-256; answers how many there are."""
    with tarfile.open(archive, "r:gz") as tar:
        tar.extractall(into, filter="data")
    rows = [row.split("  ", 1) for row in (into / SUMS).read_text("utf-8").split("\n") if row]
    said = {name: digest for digest, name in rows}
    got = {
        path.relative_to(into).as_posix(): hashlib.sha256(path.read_bytes()).hexdigest()
        for path in (into / "data").rglob("*")
        if path.is_file()
    }
    if not got or got != said:
        raise Trouble(f"{archive}: the files are not the ones it was made of")
    return len(got)


def make(kept: Kept) -> None:
    now = datetime.now(timezone.utc)
    kept.shelf.mkdir(mode=0o700, parents=True, exist_ok=True)
    final = kept.shelf / f"ltw-{kept.name}-{stamp_of(now)}.tar.gz"
    part = final.with_suffix(".part")
    if kept.live.is_dir():
        weight = sum(size for _, size, _ in listing(kept.live).values())
        # The archive, and the same files unpacked for the comparison.
        if shutil.disk_usage(kept.shelf).free - 2 * weight < SPARE_BYTES:
            raise Trouble("too little free disk: no copy is made and no old one is deleted")
    try:
        pack(kept.live, part)
        with tempfile.TemporaryDirectory(prefix="checking-", dir=kept.shelf) as aside:
            count = unpack(part, Path(aside))
        largest = max((path.stat().st_size for _, path in kept.copies()), default=0)
        part.rename(final)
    finally:
        part.unlink(missing_ok=True)
    size = final.stat().st_size
    # Data that was lost must not push the good copies off the shelf, day by day.
    if size * 2 < largest:
        raise Trouble(
            f"{final.name} is made ({count} files, {size} bytes), but the largest copy has {largest} bytes: "
            f"no old one is deleted. Look at {kept.live}; if it is right, delete the larger copies by hand"
        )
    old = [path for when, path in kept.copies() if when < now - timedelta(days=KEEP_DAYS)]
    for path in old:
        path.unlink()
    print(f"{final}: {count} files, {size} bytes, every SHA-256 equal; {len(old)} old deleted")


def docker(*words: str) -> str:
    return subprocess.run(["docker", *words], check=True, capture_output=True, text=True).stdout.strip()


def restore(kept: Kept, given: str | None) -> None:
    copies = kept.copies()
    if not given and not copies:
        raise Trouble(f"{kept.shelf} has no copies")
    archive = Path(given) if given else copies[-1][1]
    mark = stamp_of(datetime.now(timezone.utc))
    fresh = kept.live.with_name(f"{kept.live.name}.restoring-{mark}")
    former = kept.live.with_name(f"{kept.live.name}.before-{mark}")
    fresh.mkdir(mode=0o700)
    try:
        count = unpack(archive, fresh)
        data = fresh / "data"
        data.chmod(0o700)
        if os.geteuid() == 0:
            for path in [data, *data.rglob("*")]:
                os.chown(path, OWNER, OWNER)
        # Stopped only now, when the copy is known to be whole.
        running = docker("ps", "-q", "--filter", f"name=^{kept.container}$")
        if running:
            docker("stop", kept.container)
        try:
            if kept.live.exists():
                kept.live.rename(former)
            try:
                data.rename(kept.live)
            except OSError:
                if former.exists():
                    former.rename(kept.live)
                raise
        finally:
            if running:
                docker("start", kept.container)
    finally:
        shutil.rmtree(fresh, ignore_errors=True)
    print(f"Восстановлено из {archive}: файлов {count}, все SHA-256 совпали.")
    if former.exists():
        print(f"Прежняя папка сохранена: {former}")
    print(f"Контейнер {kept.container} {'снова запущен' if running else 'не работал: запустите его'}.")


def main(words: list[str]) -> int:
    os.umask(0o077)
    try:
        match words:
            case ["make"]:
                failed = False
                for kept in KEPT.values():
                    try:
                        make(kept)
                    except (Trouble, OSError, tarfile.TarError) as error:
                        failed = True
                        print(f"{kept.name}: {error}", file=sys.stderr)
                return int(failed)
            case ["check", archive]:
                # Beside the archive: the server's /tmp is memory.
                with tempfile.TemporaryDirectory(prefix="checking-", dir=Path(archive).parent) as aside:
                    print(f"{archive}: {unpack(Path(archive), Path(aside))} files, every SHA-256 equal")
                return 0
            case ["restore", name, *rest] if name in KEPT and len(rest) < 2:
                restore(KEPT[name], rest[0] if rest else None)
                return 0
    except (Trouble, OSError, tarfile.TarError, subprocess.CalledProcessError) as error:
        print(getattr(error, "stderr", None) or error, file=sys.stderr)
        return 1
    print(__doc__, file=sys.stderr)
    return 2


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
