"""Regression tests against a disposable build. Never touch the published archives."""
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest import TestCase, main
from zipfile import ZipFile
import shutil
import importlib.util

spec = importlib.util.spec_from_file_location("portable", Path(__file__).with_name("package.py"))
portable = importlib.util.module_from_spec(spec)
spec.loader.exec_module(portable)


class ArchiveTest(TestCase):
    def test_guard(self):
        with TemporaryDirectory() as folder:
            build = Path(folder) / 'build'
            out = Path(folder) / 'out'
            shutil.copytree(portable.BUILD, build)
            (build/'runtime/extra.txt').write_text('unlisted')
            portable.assemble(build, out)
            for path in out.glob('*.zip'):
                with ZipFile(path) as z:
                    self.assertNotIn('runtime/extra.txt', z.namelist())
                    self.assertIn('SHA256SUMS.txt', z.namelist())
            before = {p: p.read_bytes() for p in out.glob('*.zip')}
            self.assertEqual(len(before), 2)
            for name in ['paper.css','scene-checks.js','runtime/dice3d.min.js','player.html']:
                path = build / name
                data = path.read_bytes()
                if name.endswith('.html'):
                    path.write_bytes(data.replace(b'player.js', b'unknown.js'))
                else:
                    path.unlink()
                with self.assertRaises((ValueError,FileNotFoundError),msg=name):
                    portable.assemble(build, out)
                for p, old in before.items():
                    self.assertEqual(p.read_bytes(),old,p.name)
                path.write_bytes(data)


if __name__ == '__main__':
    main()
