#!/usr/bin/env bash
# tools/battery.sh — RAM-Aware 2-Lane Harness Battery for ALTARCATION v2.00+
# Streaming (X/Y) progress in ANSI blue, PRIOR-DISPLAY red pre-notes before heavy checks,
# midstride gentle.py release logging to $OUT/GENTLE.log (never $OUT/SUMMARY).
set -u
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
OUT="${1:-$ROOT/_out/battery-v200}"
mkdir -p "$OUT"
SUMMARY="$OUT/SUMMARY"
GENTLE_LOG="$OUT/GENTLE.log"
: > "$SUMMARY"
: > "$GENTLE_LOG"
export PW_HOME="${PW_HOME:-C:/Users/exede/node_modules}"

GENTLE_PY="D:/dps phaser projects/tools/gentle.py"
BLUE="\033[1;34m"
RED="\033[1;31m"
RESET="\033[0m"

LANE1=(
  "world_check::node tools/world_check.mjs"
  "journey_check::node tools/journey_check.mjs"
  "parity::node tools/parity.mjs"
  "mousike_check::node tools/mousike_check.mjs"
  "gothic_check::node tools/gothic_check.mjs"
  "coop_check::node tools/coop_check.mjs"
  "reel_check::node tools/reel_check.mjs"
  "songs_check::node tools/songs_check.mjs"
  "linecount_say_check::node tools/linecount_say_check.mjs"
  "wiring_audit::node tools/wiring_audit.mjs"
  "choros_voice_check::node tools/choros_voice_check.mjs"
  "models_traps_check::node tools/models_traps_check.mjs"
)
LANE2=(
  "probe_v200_choros::node tools/probe_v200_choros.mjs --out $OUT/v200"
  "probe_nudge::node tools/probe_nudge.mjs --out $OUT/nudge"
  "probe_budget::node tools/probe_budget.mjs --out $OUT/budget.json --assets"
)

TOTAL=$(( ${#LANE1[@]} + ${#LANE2[@]} ))
DONE=0
OK=0
NOT=0

emit_line() {
  local name="$1" rc="$2" msg="$3"
  DONE=$((DONE + 1))
  if [ "$rc" -eq 0 ]; then OK=$((OK + 1)); else NOT=$((NOT + 1)); fi
  local plain="${name} exit=${rc} :: ${msg} (${DONE}/${TOTAL})"
  echo "$plain" >> "$SUMMARY"
  printf "${BLUE}%s${RESET}\n" "$plain"
}

emit_prenote() {
  local next_name="$1" reason="$2" upcoming=$((DONE + 1))
  local plain="[PRE-NOTE: TIME-INTENSIVE] ${next_name} starting next (${reason}) ... (upcoming ${upcoming}/${TOTAL})"
  echo "$plain" >> "$SUMMARY"
  printf "${RED}%s${RESET}\n" "$plain"
}

midstride_release() {
  local tag="$1"
  local rel_out
  rel_out="$(python "$GENTLE_PY" release 2>&1 || true)"
  echo "[$tag] $rel_out" >> "$GENTLE_LOG"
  echo "$rel_out" | grep -E "GENTLE-RELEASE" || true
}

cd "$ROOT"

# ── Lane 1: Light Headless Checks (bounded parallel pool via gentle.py headroom) ──
MAX_W="$(python "$GENTLE_PY" headroom --per-gb 1.0 --floor-gb 3 --most 4 2>/dev/null | tail -n 1 || echo 2)"
case "$MAX_W" in ''|*[!0-9]*) MAX_W=2 ;; esac
[ "$MAX_W" -lt 1 ] && MAX_W=1
[ "$MAX_W" -gt 4 ] && MAX_W=4

IDX=0
while [ "$IDX" -lt "${#LANE1[@]}" ]; do
  PIDS=()
  NAMES=()
  for (( slot=0; slot<MAX_W && IDX<${#LANE1[@]}; slot++, IDX++ )); do
    entry="${LANE1[$IDX]}"
    name="${entry%%::*}"
    cmd="${entry#*::}"
    NAMES+=("$name")
    ( eval "$cmd" > "$OUT/${name}.log" 2>&1; echo $? > "$OUT/${name}.rc" ) &
    PIDS+=($!)
  done
  for (( k=0; k<${#PIDS[@]}; k++ )); do
    wait "${PIDS[$k]}" || true
    name="${NAMES[$k]}"
    rc="$(cat "$OUT/${name}.rc" 2>/dev/null || echo 1)"
    last="$(tail -n 1 "$OUT/${name}.log" 2>/dev/null | tr -d '\r' | cut -c1-140)"
    emit_line "$name" "$rc" "${last:-done}"
  done
done

# Midstride RAM release before Lane 2 heavy Chrome WebGL probes
midstride_release "pre-lane2"

# ── Lane 2: Heavy Headless Chrome WebGL Probes (Serialized max=1) ──
for entry in "${LANE2[@]}"; do
  name="${entry%%::*}"
  cmd="${entry#*::}"
  emit_prenote "$name" "headless Chrome WebGL 3D probe ~25-45s"
  set +e
  eval "$cmd" > "$OUT/${name}.log" 2>&1
  rc=$?
  set -e
  last="$(tail -n 1 "$OUT/${name}.log" 2>/dev/null | tr -d '\r' | cut -c1-140)"
  emit_line "$name" "$rc" "${last:-done}"
done

FINAL="BATTERY DONE ${OK} ok / ${NOT} not"
echo "$FINAL" >> "$SUMMARY"
printf "${BLUE}%s${RESET}\n" "$FINAL"
[ "$NOT" -eq 0 ]
