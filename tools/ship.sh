#!/usr/bin/env bash
# tools/ship.sh — 9-Step Streaming (X/9) Release Pipeline for ALTARCATION v2.00+
# Steps: 1/9 preflight -> 2/9 budget -> 3/9 zips -> 4/9 dist -> 5/9 portable -> 6/9 asar -> 7/9 depot -> 8/9 probe -> 9/9 receipt
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

VER="${1:-$(node -e "import('./live/version.js').then(m=>console.log(m.VERSION))")}"
RESUME=0
for a in "$@"; do [ "$a" = "--resume" ] && RESUME=1; done
VUS="${VER//./_}"
TAG="${VER//./}"
OUT="$ROOT/_out/ship-v${TAG}"
mkdir -p "$OUT"
STATUS="$OUT/SHIP_STATUS.txt"
STATE="$OUT/ship-v${TAG}.state"
[ "$RESUME" -eq 0 ] && : > "$STATUS" && : > "$STATE"
export PW_HOME="${PW_HOME:-C:/Users/exede/node_modules}"
export AK_DIST="dist-v${TAG}"

GENTLE_PY="D:/dps phaser projects/tools/gentle.py"
BLUE="\033[1;34m"
RED="\033[1;31m"
RESET="\033[0m"
SHIP_TOTAL=9
SHIP_DONE=0
[ -f "$STATE" ] && SHIP_DONE="$(wc -l < "$STATE" | tr -d ' ')"

has_step() { [ "$RESUME" -eq 1 ] && grep -qx "$1" "$STATE" 2>/dev/null; }
mark_step() {
  local step="$1" rc="$2"
  SHIP_DONE=$((SHIP_DONE + 1))
  local ts; ts="$(date +%H:%M:%S)"
  local line="[$ts] ${step} exit=${rc} (${SHIP_DONE}/${SHIP_TOTAL})"
  echo "$line" >> "$STATUS"
  printf "${BLUE}%s${RESET}\n" "$line"
  [ "$rc" -eq 0 ] && echo "$step" >> "$STATE"
}
prenote() {
  local step="$1" reason="$2" up=$((SHIP_DONE + 1))
  local line="[PRE-NOTE: TIME-INTENSIVE] ${step} starting next (${reason}) ... (upcoming ${up}/${SHIP_TOTAL})"
  echo "$line" >> "$STATUS"
  printf "${RED}%s${RESET}\n" "$line"
}

# 1/9 preflight: linecount + PAX native banks + headless parity/wiring/choros checks
if ! has_step preflight; then
  python tools/linecount.py
  python tools/pack_assets.py
  node tools/world_check.mjs
  node tools/journey_check.mjs
  node tools/parity.mjs
  node tools/wiring_audit.mjs
  node tools/choros_voice_check.mjs
  node tools/models_traps_check.mjs
  mark_step preflight 0
fi

# 2/9 budget: polyasset budget & audio gate check
if ! has_step budget; then
  PYTHONPATH="D:/polyasset/src" python -m polyasset budget --path "$ROOT" --write || true
  PYTHONPATH="D:/polyasset/src" python -m polyasset inventory --path "$ROOT" --version "v${VER}" --write || true
  python -c "import sys; sys.path.insert(0,'tools'); import package_zips as p; all_live=p.walk(p.LIVE,p.SKIP); p.audio_gate(all_live); items=p.banked(p.playable(all_live)); p.itch_gate(items); print(f'BUDGET OK: {len(items)} itch files')"
  mark_step budget 0
fi

# 3/9 zips: -itch.zip, _FULL.zip, _ARCHIVE_FULL.zip (TIME-INTENSIVE)
if ! has_step zips; then
  prenote "zips" "packaging -itch.zip, _FULL.zip, and _ARCHIVE_FULL.zip (~60-120s)"
  python "$GENTLE_PY" run --preset ship --release --deadline 1200 -- python tools/package_zips.py
  mark_step zips 0
fi

# 4/9 dist: Electron Win64 dir + portable EXE via electron-builder (TIME-INTENSIVE)
if ! has_step dist; then
  prenote "dist" "electron-builder Win64 portable EXE + win-unpacked (~90-180s)"
  python "$GENTLE_PY" release || true
  python "$GENTLE_PY" run --preset ship --release --deadline 1500 -- node node_modules/electron-builder/out/cli/cli.js --win portable dir "--config.directories.output=dist-v${TAG}" -c.npmRebuild=false -c.nodeGypRebuild=false
  mark_step dist 0
fi

# 5/9 portable: verify portable EXE exists & is non-empty PE binary (7/9 depot copies to root keep-forever path)
if ! has_step portable; then
  SEMVER="${VER%%.*}.$((10#${VER#*.})).0"
  EXE_REL="dist-v${TAG}/altarcation-v${SEMVER}-win64.exe"
  [ -f "$EXE_REL" ] || EXE_REL="dist-v${TAG}/altarcation-v${VER}.0-win64.exe"
  [ -f "$EXE_REL" ] || { echo "Missing portable EXE in dist-v${TAG}"; exit 1; }
  python -c "
import pathlib
p = pathlib.Path(r'$EXE_REL')
b = p.read_bytes()
assert b[:2] == b'MZ' and len(b) > 50_000_000, f'Bad PE portable exe: {len(b)} bytes'
print(f'PORTABLE OK: {p.name} ({len(b)/1048576:.1f} MB, MZ valid)')
"
  mark_step portable 0
fi

# 6/9 asar: verify packaged app.asar contains v2.00 CHOROS, models3d, traps3d, chronicle, and version
if ! has_step asar; then
  python -c "
import pathlib, sys
asar = pathlib.Path(r'dist-v${TAG}/win-unpacked/resources/app.asar').read_bytes()
need = [b'VERSION = \'${VER}\'', b'chorosArbitrate', b'buildEnvModels3D', b'buildTraps3D', b'evaluateChronicle', b'drawVoiceMedallion']
miss = [n.decode() for n in need if n not in asar]
if miss: sys.exit('ASAR MISSING: ' + ', '.join(miss))
print(f'ASAR OK: {len(asar)//1048576} MB, all {len(need)} v${VER} markers verified')
"
  mark_step asar 0
fi

# 7/9 depot: package -win-unpacked.zip Steam depot (TIME-INTENSIVE)
if ! has_step depot; then
  prenote "depot" "packaging altarcation-v${VUS}-win-unpacked.zip Steam depot (~30-60s)"
  python "$GENTLE_PY" run --preset ship --release --deadline 900 -- python tools/package_steam_depot.py
  mark_step depot 0
fi

# 8/9 probe: live muted Win64 unpacked EXE --ak-smoke self-check (TIME-INTENSIVE)
if ! has_step probe; then
  prenote "probe" "muted Win64 Electron EXE --ak-smoke boot + save-file roundtrip (~20-40s)"
  python "$GENTLE_PY" run --preset test --release --deadline 180 --log "_out/ship-v${TAG}/desktop-smoke.log" -- "dist-v${TAG}/win-unpacked/ALTARCATION.exe" --ak-smoke
  python -c "
import json, pathlib
txt = pathlib.Path(r'_out/ship-v${TAG}/desktop-smoke.log').read_text(encoding='utf-8', errors='replace')
lines = [l for l in txt.splitlines() if l.startswith('AK-SMOKE ')]
assert lines, 'no AK-SMOKE verdict in log'
d = json.loads(lines[-1].split('AK-SMOKE ', 1)[1])
assert d['failed'] == [] and d['version'] == '${VER}', d
print('PROBE PASS:', json.dumps(d))
"
  mark_step probe 0
fi

# 9/9 receipt: SHA-256 manifest for all 5 release artifacts
if ! has_step receipt; then
  python -c "
import hashlib, pathlib
root = pathlib.Path('.')
files = [
  'altarcation-v${VUS}-itch.zip',
  'altarcation-v${VUS}_FULL.zip',
  'altarcation-v${VUS}_ARCHIVE_FULL.zip',
  'altarcation-v${VUS}-win-unpacked.zip',
  'altarcation-v${VUS}-win64.exe',
]
out = []
for fn in files:
  p = root / fn
  assert p.is_file() and p.stat().st_size > 0, fn
  h = hashlib.sha256()
  with p.open('rb') as f:
    for chunk in iter(lambda: f.read(1048576), b''): h.update(chunk)
  out.append(f'{h.hexdigest()}  {fn}  ({p.stat().st_size/1048576:.1f} MB)')
pathlib.Path('_out/release-v${VUS}.sha256').write_text('\n'.join(out) + '\n', encoding='utf-8')
print('\n'.join(out))
"
  mark_step receipt 0
fi

DONE_LINE="SHIP DONE v${VER} (${SHIP_TOTAL}/${SHIP_TOTAL})"
echo "$DONE_LINE" >> "$STATUS"
printf "${BLUE}%s${RESET}\n" "$DONE_LINE"
