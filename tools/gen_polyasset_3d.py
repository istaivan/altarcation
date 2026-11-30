#!/usr/bin/env python3
"""Generate load-bearing polyasset ASCII STL 3D hero models, polyasset .doa audio ornaments,
and UE5 DataTables (DT_AltarcationWorks, DT_AltarcationModels3D, DT_AltarcationTraps3D, DT_AltarcationChronicle)
for ALTARCATION v2.00.
"""
import csv
import math
import os
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
STL_DIR = ROOT / "live" / "polyasset" / "models"
ORN_DIR = ROOT / "live" / "polyasset" / "ornaments"
UE_DT_DIR = ROOT / "ue5" / "Content" / "DataTables"


def cross(a, b):
    return (a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0])


def sub(a, b):
    return (a[0]-b[0], a[1]-b[1], a[2]-b[2])


def norm(v):
    l = math.sqrt(v[0]*v[0] + v[1]*v[1] + v[2]*v[2]) or 1.0
    return (v[0]/l, v[1]/l, v[2]/l)


def add_quad(tris, a, b, c, d):
    tris.append((a, b, c))
    tris.append((a, c, d))


def add_box(tris, cx, cy, cz, sx, sy, sz):
    hx, hy, hz = sx*0.5, sy*0.5, sz*0.5
    p = [
        (cx-hx, cy-hy, cz-hz), (cx+hx, cy-hy, cz-hz), (cx+hx, cy+hy, cz-hz), (cx-hx, cy+hy, cz-hz),
        (cx-hx, cy-hy, cz+hz), (cx+hx, cy-hy, cz+hz), (cx+hx, cy+hy, cz+hz), (cx-hx, cy+hy, cz+hz),
    ]
    add_quad(tris, p[0], p[3], p[2], p[1])
    add_quad(tris, p[4], p[5], p[6], p[7])
    add_quad(tris, p[0], p[1], p[5], p[4])
    add_quad(tris, p[3], p[7], p[6], p[2])
    add_quad(tris, p[0], p[4], p[7], p[3])
    add_quad(tris, p[1], p[2], p[6], p[5])


def add_cyl(tris, cx, cy, cz, r_bot, r_top, h, segs=10):
    y0, y1 = cy, cy + h
    bc = (cx, y0, cz)
    tc = (cx, y1, cz)
    for i in range(segs):
        a0 = (i / segs) * math.tau
        a1 = ((i + 1) / segs) * math.tau
        b0 = (cx + math.cos(a0)*r_bot, y0, cz + math.sin(a0)*r_bot)
        b1 = (cx + math.cos(a1)*r_bot, y0, cz + math.sin(a1)*r_bot)
        t0 = (cx + math.cos(a0)*r_top, y1, cz + math.sin(a0)*r_top)
        t1 = (cx + math.cos(a1)*r_top, y1, cz + math.sin(a1)*r_top)
        add_quad(tris, b0, b1, t1, t0)
        if r_bot > 1e-4:
            tris.append((bc, b1, b0))
        if r_top > 1e-4:
            tris.append((tc, t0, t1))


def write_stl(path: Path, name: str, tris):
    lines = [f"solid {name}"]
    for a, b, c in tris:
        n = norm(cross(sub(b, a), sub(c, a)))
        lines.append(f"  facet normal {n[0]:.5f} {n[1]:.5f} {n[2]:.5f}")
        lines.append("    outer loop")
        for p in (a, b, c):
            lines.append(f"      vertex {p[0]:.5f} {p[1]:.5f} {p[2]:.5f}")
        lines.append("    endloop")
        lines.append("  endfacet")
    lines.append(f"endsolid {name}\n")
    path.write_text("\n".join(lines), encoding="utf-8")


def generate_stls():
    STL_DIR.mkdir(parents=True, exist_ok=True)
    specs = {}

    # 1. temple_altar_brazier
    t = []
    add_cyl(t, 0, 0, 0, 0.56, 0.48, 0.24, 10)
    for k in range(3):
        a = k * math.tau / 3
        add_cyl(t, math.cos(a)*0.30, 0.22, math.sin(a)*0.30, 0.055, 0.045, 0.96, 6)
    add_cyl(t, 0, 1.12, 0, 0.22, 0.48, 0.34, 12)
    specs["temple_altar_brazier"] = t

    # 2. pendulum_censer
    t = []
    add_cyl(t, 0, -0.35, 0, 0.16, 0.42, 0.35, 10)
    add_cyl(t, 0, 0.0, 0, 0.42, 0.12, 0.32, 10)
    add_box(t, 0, -0.18, 0, 1.05, 0.09, 0.14)
    specs["pendulum_censer"] = t

    # 3. oracle_tripod
    t = []
    add_cyl(t, 0, 0, 0, 0.48, 0.44, 0.14, 9)
    for k in range(3):
        a = k * math.tau / 3
        add_cyl(t, math.cos(a)*0.34, 0.12, math.sin(a)*0.34, 0.05, 0.04, 1.08, 6)
    add_cyl(t, 0, 1.06, 0, 0.26, 0.44, 0.36, 12)
    specs["oracle_tripod"] = t

    # 4. minoan_horns
    t = []
    add_box(t, 0, 0.16, 0, 1.5, 0.32, 0.52)
    add_cyl(t, -0.52, 0.30, 0, 0.22, 0.03, 1.18, 8)
    add_cyl(t, 0.52, 0.30, 0, 0.22, 0.03, 1.18, 8)
    add_box(t, 0, 0.38, 0, 0.82, 0.16, 0.32)
    specs["minoan_horns"] = t

    # 5. lamassu_plinth
    t = []
    add_box(t, 0, 0.22, 0, 1.56, 0.44, 0.96)
    add_box(t, 0, 0.98, 0, 1.24, 1.08, 0.72)
    add_cyl(t, 0.42, 1.52, 0, 0.24, 0.20, 0.42, 8)
    add_box(t, -0.12, 1.22, 0.42, 0.88, 0.56, 0.12)
    add_box(t, -0.12, 1.22, -0.42, 0.88, 0.56, 0.12)
    specs["lamassu_plinth"] = t

    # 6. prism_mirror
    t = []
    add_cyl(t, 0, -0.22, 0, 0.28, 0.28, 0.12, 8)
    add_cyl(t, 0, -0.10, 0, 0.34, 0.02, 0.48, 6)
    add_cyl(t, 0, -0.52, 0, 0.02, 0.34, 0.42, 6)
    specs["prism_mirror"] = t

    # 7. gothic_runestone
    t = []
    add_box(t, 0, 0.18, 0, 1.1, 0.36, 0.62)
    add_box(t, 0, 1.25, 0, 0.84, 1.80, 0.28)
    add_cyl(t, 0, 2.15, 0, 0.38, 0.04, 0.38, 4)
    specs["gothic_runestone"] = t

    # 8. kizil_stupa
    t = []
    add_box(t, 0, 0.24, 0, 1.48, 0.48, 1.48)
    add_cyl(t, 0, 0.48, 0, 0.64, 0.56, 0.44, 12)
    add_cyl(t, 0, 0.92, 0, 0.56, 0.16, 0.48, 12)
    add_cyl(t, 0, 1.40, 0, 0.07, 0.03, 0.68, 8)
    specs["kizil_stupa"] = t

    for name, tris in specs.items():
        write_stl(STL_DIR / f"{name}.stl", name, tris)
    print(f"STL MODELS OK: {len(specs)} ASCII STL meshes written to {STL_DIR.relative_to(ROOT)}")


def generate_ornaments():
    ORN_DIR.mkdir(parents=True, exist_ok=True)
    music_dir = ROOT / "live" / "assets" / "music"
    tracks = sorted(music_dir.glob("*.mp3"))
    if not tracks:
        print("WARN: no mp3 tracks found for ornaments")
        return
    env = dict(os.environ, PYTHONPATH=r"D:\polyasset\src")
    jobs = [
        ("choros_narrator_chime", tracks[0], "sting", 11),
        ("choros_npc_flute", tracks[min(1, len(tracks)-1)], "pulse", 22),
        ("choros_oracle_bell", tracks[min(2, len(tracks)-1)], "toll", 33),
        ("choros_warn_horn", tracks[min(3, len(tracks)-1)], "swell", 44),
        ("choros_act_seal", tracks[min(4, len(tracks)-1)], "flourish", 55),
    ]
    ok = 0
    for stem, trk, ev, seed in jobs:
        out_stem = ORN_DIR / stem
        cmd = [sys.executable, "-m", "polyasset", "ornament", "--track", str(trk), "--event", ev, "--seed", str(seed), "--to", "doa", "-o", str(out_stem)]
        r = subprocess.run(cmd, env=env, capture_output=True, text=True)
        if r.returncode == 0:
            ok += 1
        else:
            print(f"  ornament {stem} rc={r.returncode}: {r.stderr.strip()[:160]}")
    print(f"POLYASSET ORNAMENTS OK: {ok}/{len(jobs)} .doa earcons derived in {ORN_DIR.relative_to(ROOT)}")


def generate_ue5_datatables():
    UE_DT_DIR.mkdir(parents=True, exist_ok=True)
    # 1. DT_AltarcationModels3D.csv (32 cultural 3D environment models)
    models = [
        ("altar_fire_brazier", "temple_altar_brazier", "flame", "olympia;parthenon;bassae;pergamon;olympus"),
        ("obelisk_stele", "", "none", "olympia;babylon;nineveh;persepolis;khorsabad"),
        ("ziggurat_shrine", "", "glow", "ur;babylon"),
        ("lamassu_plinth", "lamassu_plinth", "none", "khorsabad;nineveh"),
        ("pergamon_frieze_arch", "", "none", "pergamon;mausoleum"),
        ("doric_tholos", "", "none", "olympia;bassae;parthenon"),
        ("ionic_propylon", "", "none", "mausoleum;pergamon"),
        ("minoan_horns", "minoan_horns", "none", "knossos"),
        ("minoan_lustral_basin", "", "shimmer", "knossos"),
        ("gobekli_totem_pole", "", "none", "gobekli;jericho"),
        ("dolmen_trilithon", "", "none", "cashtal"),
        ("cornish_fogou_arch", "", "none", "chysauster"),
        ("kizil_stupa_reliquary", "kizil_stupa", "none", "kizil"),
        ("etruscan_sarcophagus", "", "none", "cerveteri"),
        ("persian_fire_altar", "temple_altar_brazier", "flame", "persepolis;anabasis"),
        ("ishtar_crenellation", "", "none", "babylon"),
        ("olympia_ash_altar", "", "flame", "olympia"),
        ("olympia_trophy_stand", "", "none", "olympia;agon;anabasis"),
        ("stadium_balbis", "", "none", "agon"),
        ("hippodrome_meta", "", "none", "agon"),
        ("hades_styx_dock", "", "lantern", "hades"),
        ("hades_asphodel_urn", "", "none", "hades;cerveteri"),
        ("hades_judge_dais", "", "glow", "hades"),
        ("olympus_cloud_gazebo", "", "float", "olympus"),
        ("olympus_sun_orrery", "", "spin", "olympus;parthenon"),
        ("anabasis_signal_pyre", "", "flame", "anabasis"),
        ("anabasis_supply_wain", "", "none", "anabasis;numantia"),
        ("gothic_runestone", "gothic_runestone", "none", "gutthiuda"),
        ("gothic_mead_hearth", "", "flame", "gutthiuda"),
        ("numantia_watch_cairn", "", "none", "numantia;cashtal"),
        ("mausoleum_pyramid_cap", "", "none", "mausoleum;bassae"),
        ("oracle_tripod_cauldron", "oracle_tripod", "oracle", "olympia;parthenon;pergamon;knossos;babylon;ur;hades;olympus;gutthiuda;agon"),
    ]
    with (UE_DT_DIR / "DT_AltarcationModels3D.csv").open("w", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow(["---", "StlMesh", "AnimKind", "CulturalWorks"])
        for row in models:
            w.writerow(row)

    # 2. DT_AltarcationTraps3D.csv (32 traps: 16 hostile + 16 passive)
    traps = [
        ("capital", "hostile", 35, 0.7), ("drum", "hostile", 35, 0.95), ("bricks", "hostile", 30, 0.85), ("pit", "hostile", 25, 0.65),
        ("pendulum_censer", "hostile", 18, 0.85), ("spike_grate", "hostile", 16, 0.72), ("dart_obelisk", "hostile", 14, 0.95), ("prism_beam", "hostile", 15, 1.15),
        ("swinging_bell", "hostile", 20, 0.9), ("crusher_lintel", "hostile", 24, 0.78), ("whirling_scythe", "hostile", 17, 0.92), ("flame_brazier_jet", "hostile", 15, 0.88),
        ("quake_slab", "hostile", 14, 0.72), ("frost_wind_vent", "hostile", 8, 1.1), ("medusa_totem", "hostile", 12, 1.05), ("cinder_catapult", "hostile", 16, 0.95),
        ("oil", "passive", 0, 1.7), ("echo_bell_stand", "passive", 0, 1.35), ("spring_catapult_pad", "passive", 0, 0.82), ("mirror_reflector", "passive", 0, 0.9),
        ("tripwire_bell", "passive", 0, 0.78), ("tar_vat", "passive", 0, 1.15), ("counterweight_lift", "passive", 0, 0.85), ("sand_hourglass_gate", "passive", 0, 0.9),
        ("sanctuary_ward_ring", "passive", 0, 1.65), ("acoustics_horn", "passive", 0, 1.25), ("chariot_caltrops", "passive", 6, 0.85), ("steam_fissure", "passive", 0, 0.95),
        ("loose_keystone", "passive", 22, 0.85), ("rolling_amphora_rack", "passive", 14, 0.9), ("sundial_switch", "passive", 0, 1.1), ("resonance_pillar", "passive", 0, 1.2),
    ]
    with (UE_DT_DIR / "DT_AltarcationTraps3D.csv").open("w", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow(["---", "TrapKind", "Damage", "TriggerRadius"])
        for row in traps:
            w.writerow(row)

    # 3. DT_AltarcationChronicle.csv (8 Acts x 8 Milestones = 64 Plot Seals)
    acts = [
        (1, "deep_time", "fox"), (2, "labyrinth_silk", "bull_leap"), (3, "friezes_unbound", "lion"), (4, "royal_roads", "sirrush"),
        (5, "classical_crown", "owl"), (6, "descent_march", "cerberus"), (7, "gothic_storm", "gutans"), (8, "judgment_zeus", "eagle"),
    ]
    with (UE_DT_DIR / "DT_AltarcationChronicle.csv").open("w", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow(["---", "ActNumber", "ActId", "ActSigil", "MilestoneIndex"])
        for num, aid, sig in acts:
            for m in range(1, 9):
                w.writerow([f"act{num}_m{m}", num, aid, sig, m])
    print(f"UE5 DATATABLES OK: 3 CSVs (32 models, 32 traps, 64 chronicle seals) in {UE_DT_DIR.relative_to(ROOT)}")


if __name__ == "__main__":
    generate_stls()
    generate_ornaments()
    generate_ue5_datatables()
