#!/usr/bin/env python3
# ALTARCATION: harvest CC0 Quaternius animals as COMPOSITING PARTS (docs/MODELS.md).
# These are modular proportion/skeleton references for DPS Cortex: when the works give
# no honest figure for a monster, its body is composited from measured parts
# (a lamassu is a bull's body and legs, an eagle's wings, a man's head) and textured
# from the work's own cut-out. No harvested model reaches the glass as itself.
# Every fetch goes through gentle.py, one at a time; each lands with a provenance json.
import hashlib, json, subprocess, sys
from pathlib import Path
sys.stdout.reconfigure(encoding="utf-8", errors="replace")

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "assets_src/models_cc0"
GENTLE = r"D:/dps phaser projects/tools/gentle.py"
PACK_PAGE = "https://quaternius.com/packs/ultimateanimatedanimals.html"
MODELS = [
    # name, poly.pizza static uuid (thumbnail uuid == glb uuid, verified on the Wolf), why this game wants it
    ("bull", "5704ef69-2c27-4de8-a942-70a29458af21", "aurochs, verraco bull, lamassu body, Knossos bull"),
    ("horse", "d37dbc87-ca61-4b2c-a2da-d2f0c4240bef", "mare, quadriga horse, centaur body, sea-horse"),
    ("deer", "4b6c2a41-43c7-404c-ae37-e8c4645ff93b", "Ceryneian hind"),
    ("stag", "a9c69fbc-bf7c-4585-9a49-a82e0be1ac6b", "Manx Irish elk (antlers), hind"),
    ("donkey", "ca29f94e-0874-41b6-8334-66642af56a61", "onager (Nineveh and Ur)"),
    ("cow", "382b3d4a-a7c9-4c03-9858-3df630d90047", "bull variants, Geryon's cattle"),
    ("fox", "e18e86df-1692-48d8-ac6e-1e25ab4ad574", "Gobekli and Jericho foxes"),
]

def main():
    OUT.mkdir(parents=True, exist_ok=True)
    index = []
    for name, uuid, why in MODELS:
        dest = OUT / f"quaternius_{name}.glb"
        url = f"https://static.poly.pizza/{uuid}.glb"
        if dest.exists() and dest.stat().st_size > 10000:
            print(f"have {name} ({dest.stat().st_size} bytes), skipping fetch")
        else:
            r = subprocess.run([sys.executable, GENTLE, "fetch", url, str(dest)],
                               capture_output=True, text=True, encoding="utf-8", errors="replace")
            print((r.stdout or r.stderr).strip()[-300:])
            if not dest.exists():
                print(f"FAIL {name}: no file after fetch")
                continue
        sha = hashlib.sha256(dest.read_bytes()).hexdigest()
        prov = {
            "file": dest.name, "bytes": dest.stat().st_size, "sha256": sha,
            "model": f"{name.title()}, Quaternius Ultimate Animated Animal Pack (July 2021)",
            "author": "Quaternius",
            "licence": "CC0 1.0 (pack page and Poly Pizza bundle page both state CC0; read 2026-11-04)",
            "pack_page": PACK_PAGE,
            "downloaded_from": url + " (Poly Pizza mirror, no login)",
            "fetched": "2026-11-04 via gentle.py fetch",
            "wanted_for": why,
            "use_in_altarcation": "COMPOSITING PARTS ONLY: measured proportions/joints feed DPS Cortex primitives and composite monsters; textured from the works' own cut-outs. Not shipped in live/. ARCHIVE_FULL source.",
            "credit": "Quaternius (CC0 asks none; credited here and in docs/MODELS.md)",
        }
        (OUT / f"quaternius_{name}.provenance.json").write_text(json.dumps(prov, indent=1), encoding="utf-8")
        r = subprocess.run([sys.executable, str(ROOT / "tools/measure_glb.py"), str(dest),
                            str(OUT / f"quaternius_{name}.measure.json")],
                           capture_output=True, text=True, encoding="utf-8", errors="replace")
        print((r.stdout or r.stderr).strip()[-240:])
        index.append({"name": name, "file": dest.name, "sha256": sha, "wanted_for": why})
    (OUT / "harvest_index.json").write_text(json.dumps(index, indent=1), encoding="utf-8")
    print(f"HARVEST OK {len(index)}/{len(MODELS)} models in {OUT}")

if __name__ == "__main__":
    main()
