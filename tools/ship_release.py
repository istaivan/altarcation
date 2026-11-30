"""Detached, serial, fail-closed five-artifact ship. Read SHIP_STATUS.txt.

Uses this project's D: gentle contingency with unchanged resource guards.
Run with the resident UE Python when Store Python is blocked by the sandbox.
The version is live/version.js (v1.60: no longer written into this file). Logs go to
tools/_perf/ship-v<NNN>/, the desktop build to dist-v<NNN>/. v1.60 adds the itch page's
square deck, shot by tools/probe_itch.mjs from the same lean itch payload as the probes.
The portable exe runs its game as a child whose stdout is not captured: exit 0 is its verdict
(the unpacked exe's AK-SMOKE line is the full one). v1.58 lost its last two files to that.
"""
from pathlib import Path
import os, sys, subprocess, threading, time, json, zipfile, hashlib

ROOT = Path(__file__).resolve().parents[1]
os.chdir(ROOT)
import re as _re
VER = _re.search(r"VERSION = '([^']+)'", (ROOT / 'live/version.js').read_text(encoding='utf-8')).group(1)
TAG, VUS = VER.replace('.', ''), VER.replace('.', '_')
OUT = ROOT / f'tools/_perf/ship-v{TAG}'
OUT.mkdir(parents=True, exist_ok=True)
STATUS = OUT / 'SHIP_STATUS.txt'
PY = sys.executable
NODE = 'C:/Program Files/nodejs/node.exe'
env = dict(os.environ, PATH='C:/Program Files/nodejs;' + os.environ['PATH'],
           PW_HOME='C:/Users/exede/node_modules', AK_DIST=f'dist-v{TAG}', PYTHONUTF8='1')
steps=[]; current='starting'; done=False; releases=[]

def pil_python():
    """itch_page.py needs Pillow; the resident UE Python has none, the user's Python does."""
    import shutil as _sh
    for cand in (sys.executable, _sh.which('python') or '', _sh.which('python3') or ''):
        if cand and subprocess.run([cand, '-c', 'import PIL'], capture_output=True).returncode == 0:
            return cand
    raise RuntimeError('no Python with Pillow for tools/itch_page.py')

def pulse():
    while not done:
        STATUS.write_text(f'{time.strftime("%Y-%m-%d %H:%M:%S")} pid={os.getpid()} {current}\n', encoding='utf-8')
        time.sleep(10)

def run(name, cmd, preset='test', deadline=360, guard_ok=False, cap=None):
    global current
    current=name
    log=OUT/(name+'.log')
    # THE EASY BUTTON on every step (Douglas, 2026-11-06): gentle presses it once before a refusal and once near the
    # floor, sparing the job. It matters most on the exe steps (electron-builder, the smokes, the depot) and UBT.
    command=[PY, 'tools/gentle.py', 'run', '--preset', preset, '--release', '--deadline', str(deadline), '--log', str(log),
             *(['--cap-gb', str(cap)] if cap else []), '--', *cmd]
    with (OUT/(name+'-guard.log')).open('w',encoding='utf-8') as f:
        p=subprocess.run(command, env=env, stdout=f, stderr=subprocess.STDOUT, timeout=deadline+45)
    # guard_ok: a step that only VERIFIES may be stopped or refused by gentle's resource guard (3 stop, 9 refuse)
    # without failing the ship: it is written down as not run, never as passed (v1.60's portable smoke)
    # every press of the button, before -> after, out loud (an agent relays these lines in chat, without exception)
    for line in (OUT/(name+'-guard.log')).read_text(encoding='utf-8', errors='replace').splitlines():
        if line.startswith('GENTLE-RELEASE'):
            releases.append(f'{name}: {line}'); print(f'{name}: {line}', flush=True)
    if p.returncode in (3, 9) and guard_ok:
        steps.append(name + ':stopped-by-gentle-guard'); return False
    if p.returncode: raise RuntimeError(f'{name} failed ({p.returncode}); {log}')
    steps.append(name)
    return True

threading.Thread(target=pulse,daemon=True).start()
try:
    run('linecount',[PY,'tools/linecount.py'],'encode',360)
    run('pack',[PY,'tools/pack_assets.py'],'test',180)
    for name in ['world_check','journey_check','parity','mousike_check','gothic_check','coop_check','reel_check','songs_check','linecount_say_check','wiring_audit']:
        run(name,[NODE,f'tools/{name}.mjs'],deadline=180)
    # Prove the precise selected itch payload, with no loose packed originals
    # available to hide a broken consumer. This directory is never overwritten.
    sys.path.insert(0,str(ROOT/'tools'))
    import package_zips as pack
    stage=OUT/'itch'
    if stage.exists(): raise RuntimeError('stage exists; choose a fresh attempt')
    stage.mkdir()
    import shutil
    items=pack.banked(pack.playable(pack.walk(pack.LIVE,pack.SKIP)))
    pack.audio_gate(pack.walk(pack.LIVE,pack.SKIP)); pack.itch_gate(items)
    for ap,arc in items:
        dest=stage/arc; dest.parent.mkdir(parents=True,exist_ok=True); shutil.copyfile(ap,dest)
    run('budget',[NODE,'tools/probe_budget.mjs','--dir',str(stage),'--out',str(OUT/'budget.json'),'--assets'],deadline=240)
    # SURGE (v1.64, Douglas: "hasten the builds when there's tons of RAM ... checking mid-stream"): the four probes
    # after the budget run side by side in ONE gentle job when headroom fits three or more (tools/surge.py re-checks
    # the RAM before each launch); otherwise one after another, as before. The budget probe measures load time: alone.
    probes = [('gameplay', [NODE,'tools/probe.mjs','--dir',str(stage),'--out',str(OUT/'shots')]),
              ('journey', [NODE,'tools/probe_journey.mjs','--dir',str(stage),'--out',str(OUT/'journey-shots')]),
              ('nudge', [NODE,'tools/probe_nudge.mjs','--dir',str(stage),'--out',str(OUT/'nudge')]),
              ('itch-deck', [NODE,'tools/probe_itch.mjs','--dir',str(stage),'--out',str(OUT/'itch-deck')])]
    hr = subprocess.run([PY,'tools/gentle.py','headroom','--per-gb','4.5','--floor-gb','3','--most','4'], capture_output=True, text=True, env=env)
    n = int((hr.stdout.strip().splitlines() or ['1'])[-1]) if hr.returncode == 0 else 1
    print(hr.stdout.strip().splitlines()[0] if hr.stdout.strip() else 'GENTLE-HEADROOM unknown', flush=True)
    if n >= 3:
        cmd = [PY, 'tools/surge.py', '--per-gb', '4.5', '--floor-gb', '3', '--most', str(n), '--logdir', str(OUT), '--']
        for i, (nm, c) in enumerate(probes):
            cmd += ([';;'] if i else []) + [nm, *c]
        run('probes-surge', cmd, 'test', 1500, cap=round(4.5 * n + 1, 1))
        for nm, _c in probes:
            steps.append(nm + ':surged')
    else:
        for nm, c in probes:
            run(nm, c, deadline=700 if nm == 'itch-deck' else 600 if nm != 'nudge' else 320)
    # the page's folder before the zips, so ARCHIVE_FULL carries its JPEGs (FULL skips itch-page)
    run('itch-page',[pil_python(),'tools/itch_page.py','--deck',str((OUT/'itch-deck').relative_to(ROOT)),'--play',f'tools/_perf/itch-harvest-v{VUS}/_harvest-1080'],'test',300)
    run('zips',[PY,'tools/package_zips.py'],'ship',1200)
    run('desktop',[NODE,'node_modules/electron-builder/out/cli/cli.js','--win','portable','dir',f'--config.directories.output=dist-v{TAG}'],'ship',1500)
    run('desktop-smoke',[str(ROOT/f'dist-v{TAG}/win-unpacked/ALTARCATION.exe'),'--ak-smoke'],'test',180)
    run('depot',[PY,'tools/package_steam_depot.py'],'ship',900)
    portable_ran=run('portable-smoke',[str(ROOT/f'altarcation-v{VUS}-win64.exe'),'--ak-smoke'],'test',240,guard_ok=True)
    names=['-itch.zip','_FULL.zip','_ARCHIVE_FULL.zip','-win-unpacked.zip','-win64.exe']
    artifacts=[]
    for suffix in names:
        p=ROOT/(f'altarcation-v{VUS}'+suffix)
        assert p.stat().st_size>0
        h=hashlib.sha256()
        with p.open('rb') as f:
            for chunk in iter(lambda:f.read(1024*1024),b''): h.update(chunk)
        artifacts.append(dict(file=p.name,bytes=p.stat().st_size,sha256=h.hexdigest()))
    for name in ['desktop-smoke','portable-smoke']:
        lines=(OUT/(name+'.log')).read_text(encoding='utf-8',errors='replace').splitlines()
        verdicts=[json.loads(s.split('AK-SMOKE ',1)[1]) for s in lines if s.startswith('AK-SMOKE ')]
        if name=='portable-smoke' and (not verdicts or not portable_ran): continue   # exit 0 already checked by run(); its child's stdout is not ours
        assert len(verdicts)==1 and verdicts[0]['failed']==[] and verdicts[0]['version']==VER, name
    (OUT/'receipt.json').write_text(json.dumps(dict(version=VER,steps=steps,ram_releases=releases,artifacts=artifacts),indent=2),encoding='utf-8')
    current=f'SHIPPED v{VER} five artifacts verified' + ('' if portable_ran else ' (portable smoke stopped by the RAM guard: unpacked smoke OK)')
except Exception as e:
    current='SHIP-FAILED '+str(e)
finally:
    done=True
    STATUS.write_text(current+'\n',encoding='utf-8')
    print(current,flush=True)
    # THE COURTESY PRESS (Douglas, 2026-11-06): after a seal, leave the owner's box clean in case he is done for the
    # day. Its before -> after line is printed here, lands in SHIP_STATUS.txt, and is repeated in chat by the agent.
    try:
        cp = subprocess.run([PY, 'tools/gentle.py', 'release'], capture_output=True, text=True, timeout=90)
        line = (cp.stdout.strip().splitlines() or ['GENTLE-RELEASE (no output)'])[-1]
        print('after the seal: ' + line, flush=True)
        STATUS.write_text(current + chr(10) + 'after the seal: ' + line + chr(10), encoding='utf-8')
    except Exception as e:
        print('after the seal: the courtesy press did not run: ' + str(e), flush=True)
if current.startswith('SHIP-FAILED'): sys.exit(1)
