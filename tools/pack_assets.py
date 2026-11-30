"""Lossless native media in bounded PAX (ZIP_STORED) banks; never delete originals.

The index points straight to stored members: no decoder, transcoding or image
resampling. Content-addressed banks are immutable. Packaging verifies every
member against its loose original before omitting that original from itch.
Music streams and the desktop's Opus twins stay loose.
"""
from pathlib import Path
import hashlib
import json
import re
import struct
import zipfile

ROOT = Path(__file__).resolve().parents[1]
LIVE = ROOT / 'live'
OUT = LIVE / 'polyasset/native'
INDEX = OUT / 'index.json'
LIMIT = 2 * 1024 * 1024


def digest(data):
    return hashlib.sha256(data).hexdigest()


def candidates():
    for folder, exts in [('assets/tex', {'.jpg', '.png'}),
                         ('assets/audio/voice', {'.ogg'}),
                         ('assets/sfx', {'.ogg'}), ('assets/audio/calls', {'.ogg'})]:
        for p in sorted((LIVE / folder).rglob('*')):
            if p.suffix in exts:
                # Line-count strips already consolidate 1,260 atoms and are
                # larger, infrequently read streams: keep them independent.
                if '/lc/' not in p.as_posix() and '/cousins/' not in p.as_posix():
                    yield p


def verify(index=None):
    index = index or json.loads(INDEX.read_text(encoding='utf-8'))
    assert index['schema'] == 1
    covered = set()
    for bank, paths in index['banks'].items():
        p = LIVE / bank
        with zipfile.ZipFile(p) as z, p.open('rb') as stream:
            assert set(z.namelist()) == set(paths), bank
            for name in paths:
                ent = index['files'][name]
                raw = (LIVE / name).read_bytes()
                assert ent['bank'] == bank and ent['length'] == len(raw)
                assert ent['sha256'] == digest(raw), f'Stale bank: {name}'
                assert z.read(name) == raw, f'PAX differs from original: {name}'
                stream.seek(ent['offset'])
                assert stream.read(ent['length']) == raw, f'Bad offset: {name}'
                covered.add(name)
    assert covered == set(index['files'])
    return covered


def build():
    OUT.mkdir(parents=True, exist_ok=True)
    groups = {}; files = {}; banks = {}
    for p in candidates():
        rel = p.relative_to(LIVE).as_posix()
        # Keep each work's adjacent atlases together, and voices alphabetically
        # near their event family. A request never pulls the whole library.
        family = '-'.join(rel.split('/')[1:-1])
        if p.parent.name == 'atlas':
            family += '-' + re.sub(r'_\d+(?:_n)?$', '', p.stem)
        elif p.parent.name == 'sprites':
            family += '-' + re.sub(r'_n$', '', p.stem)
        groups.setdefault(family, []).append(p)
    for family, paths in sorted(groups.items()):
        batches = []; batch = []; size = 0
        for p in paths:
            if batch and size + p.stat().st_size > LIMIT:
                batches.append(batch); batch = []; size = 0
            batch.append(p); size += p.stat().st_size
        if batch: batches.append(batch)
        for number, batch in enumerate(batches):
            tmp = OUT / f'{family}-{number:02d}.partial'
            with zipfile.ZipFile(tmp, 'w', compression=zipfile.ZIP_STORED) as z:
                for p in batch:
                    rel = p.relative_to(LIVE).as_posix()
                    z.writestr(zipfile.ZipInfo(rel), p.read_bytes())
            sha = digest(tmp.read_bytes())
            dest = OUT / f'{family}-{number:02d}-{sha[:16]}.pax'
            if dest.exists():
                assert dest.read_bytes() == tmp.read_bytes()
                tmp.unlink()  # only this invocation's scratch file
            else:
                tmp.rename(dest)
            bank = dest.relative_to(LIVE).as_posix()
            banks[bank] = []
            with zipfile.ZipFile(dest) as z, dest.open('rb') as f:
                for info in z.infolist():
                    f.seek(info.header_offset + 26)
                    n, extra = struct.unpack('<HH', f.read(4))
                    raw = z.read(info.filename)
                    files[info.filename] = dict(bank=bank, offset=info.header_offset + 30 + n + extra,
                                                length=len(raw), sha256=digest(raw))
                    banks[bank].append(info.filename)
    result = dict(schema=1, files=files, banks=banks)
    verify(result)
    INDEX.write_text(json.dumps(result, separators=(',', ':')) + '\n', encoding='utf-8')
    print(f'ASSET BANKS OK: {len(files)} originals -> {len(banks)} banks + index; byte-for-byte verified')


if __name__ == '__main__':
    import sys
    if '--check' in sys.argv:
        print(f'ASSET BANKS OK: {len(verify())} originals verified')
    else:
        build()
