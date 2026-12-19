"""Extract All New World of Lemmings from the original DOS distribution."""
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import zipfile

ROOT = Path(__file__).resolve().parent
DATA = ROOT / 'data'


def convert(source):
    lha = shutil.which('lhasa') or shutil.which('lha')
    if not lha:
        sys.exit('Bitte lhasa installieren: sudo apt install lhasa')
    DATA.mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory(dir=DATA) as folder:
        root = Path(folder)
        # Disk 4 and L3FGUS.EXE are only used for Gravis UltraSound.
        for i in (1, 2, 3):
            part = source.resolve() / f'disk{i}/0{i}.EXE'
            subprocess.run([lha, 'xq', part], cwd=root, check=True)
        required = {'l3f.exe', 'movie/intro.fli', 'audio/sfx001.raw', 'graphics/lemdata3.dat',
                    'levels/config.dat', 'levels/preconf.dat'}
        required.update(f'levels/level{base+i:03}.dat' for base in (0, 100, 200) for i in range(1, 31))
        files = {p.relative_to(root).as_posix(): p for p in root.rglob('*') if p.is_file() and not p.is_symlink()
                 and (p.name == 'l3f.exe' or p.relative_to(root).parts[0] in ('audio','movie','front','graphics','levels','styles'))}
        if required - files.keys():
            raise ValueError(f'Dateien fehlen: {sorted(required - files.keys())}')
        bundle = root / 'lemmings.zip'
        with zipfile.ZipFile(bundle, 'w', zipfile.ZIP_DEFLATED) as out:
            for name, path in sorted(files.items()):
                out.write(path, name)
        with zipfile.ZipFile(bundle) as archive:
            if archive.testzip():
                raise ValueError('ZIP-Prüfung fehlgeschlagen')
        bundle.replace(DATA / bundle.name)
        print(f'{len(files)} Dateien, 90 Kampagnenlevel: {DATA / bundle.name}')


if __name__ == '__main__':
    convert(Path(sys.argv[1] if len(sys.argv) > 1 else '/mnt/d/lemmings'))
