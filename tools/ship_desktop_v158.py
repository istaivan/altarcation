"""Finish v1.58's ship: the two desktop artifacts that gentle refused on 2026-11-05 19:57.

ship_release.py sealed itch, FULL and ARCHIVE_FULL, then gentle refused electron-builder at
5.7 GB free (the ship preset wants its 4 GB floor plus 2). This script resumes at that step
and runs the same tail, each step under the project's D: gentle with unchanged guards:
desktop -> desktop-smoke -> depot -> portable-smoke -> receipt over all five files.

Precondition, checked first: no file under live/ or desktop/ (and not package.json) is
newer than altarcation-v1_58-itch.zip, so the exe is the same tree as the three zips.
The earlier refusal log stays where it was; this run writes into ship-v158/desktop-retry/.
"""
from pathlib import Path
import os, sys, subprocess, threading, time, json, hashlib

ROOT = Path(__file__).resolve().parents[1]
os.chdir(ROOT)
OUT = ROOT / 'tools/_perf/ship-v158/desktop-retry'
OUT.mkdir(parents=True, exist_ok=True)
STATUS = ROOT / 'tools/_perf/ship-v158/SHIP_STATUS.txt'
PY = sys.executable
NODE = 'C:/Program Files/nodejs/node.exe'
env = dict(os.environ, PATH='C:/Program Files/nodejs;' + os.environ['PATH'],
           AK_DIST='dist-v158', PYTHONUTF8='1')
steps = []; current = 'desktop-retry starting'; done = False


def pulse():
    while not done:
        STATUS.write_text(f'{time.strftime("%Y-%m-%d %H:%M:%S")} pid={os.getpid()} desktop-retry {current}\n',
                          encoding='utf-8')
        time.sleep(10)


def run(name, cmd, preset='test', deadline=360):
    global current
    current = name
    log = OUT / (name + '.log')
    command = [PY, 'tools/gentle.py', 'run', '--preset', preset, '--deadline', str(deadline), '--log', str(log), '--', *cmd]
    with (OUT / (name + '-guard.log')).open('w', encoding='utf-8') as f:
        p = subprocess.run(command, env=env, stdout=f, stderr=subprocess.STDOUT, timeout=deadline + 45)
    if p.returncode:
        raise RuntimeError(f'{name} failed ({p.returncode}); {log}')
    steps.append(name)


def frozen():
    seal = (ROOT / 'altarcation-v1_58-itch.zip').stat().st_mtime
    newer = [str(p) for d in ('live', 'desktop') for p in (ROOT / d).rglob('*') if p.is_file() and p.stat().st_mtime > seal]
    if (ROOT / 'package.json').stat().st_mtime > seal:
        newer.append('package.json')
    if newer:
        raise RuntimeError(f'tree moved since the v1.58 zips: {newer[:5]}')
    ver = (ROOT / 'live/version.js').read_text(encoding='utf-8')
    if "VERSION = '1.58'" not in ver:
        raise RuntimeError('live/version.js is not 1.58')


threading.Thread(target=pulse, daemon=True).start()
try:
    frozen()
    for suffix in ('-win-unpacked.zip', '-win64.exe'):
        if (ROOT / ('altarcation-v1_58' + suffix)).exists():
            raise RuntimeError('KEEP-FOREVER: altarcation-v1_58' + suffix + ' already exists')
    run('desktop', [NODE, 'node_modules/electron-builder/out/cli/cli.js', '--win', 'portable', 'dir',
                    '--config.directories.output=dist-v158'], 'ship', 1500)
    run('desktop-smoke', [str(ROOT / 'dist-v158/win-unpacked/ALTARCATION.exe'), '--ak-smoke'], 'test', 180)
    run('depot', [PY, 'tools/package_steam_depot.py'], 'ship', 900)
    run('portable-smoke', [str(ROOT / 'altarcation-v1_58-win64.exe'), '--ak-smoke'], 'test', 240)
    artifacts = []
    for suffix in ['-itch.zip', '_FULL.zip', '_ARCHIVE_FULL.zip', '-win-unpacked.zip', '-win64.exe']:
        p = ROOT / ('altarcation-v1_58' + suffix)
        assert p.stat().st_size > 0, p
        h = hashlib.sha256()
        with p.open('rb') as f:
            for chunk in iter(lambda: f.read(1 << 20), b''):
                h.update(chunk)
        artifacts.append(dict(file=p.name, bytes=p.stat().st_size, sha256=h.hexdigest()))
    for name in ['desktop-smoke', 'portable-smoke']:
        lines = (OUT / (name + '.log')).read_text(encoding='utf-8', errors='replace').splitlines()
        verdicts = [json.loads(s.split('AK-SMOKE ', 1)[1]) for s in lines if s.startswith('AK-SMOKE ')]
        assert len(verdicts) == 1 and verdicts[0]['failed'] == [] and verdicts[0]['version'] == '1.58', name
    earlier = ['linecount', 'pack', 'world_check', 'journey_check', 'parity', 'mousike_check', 'gothic_check',
               'coop_check', 'reel_check', 'songs_check', 'linecount_say_check', 'wiring_audit', 'budget',
               'gameplay', 'journey', 'zips']
    (ROOT / 'tools/_perf/ship-v158/receipt.json').write_text(json.dumps(dict(
        version='1.58', steps=earlier + steps, resumed_at='desktop', artifacts=artifacts), indent=2), encoding='utf-8')
    current = 'SHIPPED v1.58 five artifacts verified (desktop resumed)'
except Exception as e:
    current = 'SHIP-FAILED desktop-retry ' + str(e)
finally:
    done = True
    STATUS.write_text(current + '\n', encoding='utf-8')
    print(current, flush=True)
if current.startswith('SHIP-FAILED'):
    sys.exit(1)
