#!/usr/bin/env python3
# ALTARCATION: run DPS Cortex 2.00 body3d over every pop-up cut-out (roadmap item s, ask 34).
#
#   python tools/cortex_rig3d.py
#
# Reads live/assets/tex/manifest.json (the sprites build_art.py made) and their PNGs.
# Writes:
#   live/assets/tex/rig3d.json          the slim pack the game loads (one file)
#   docs/contact/rig3d-report.json      the full measurements + the look-gate lists
#   docs/contact/rig3d.jpg              a montage of spine/leg overlays - LOOK AT IT
# The plan for a sprite is its manifest rig.plan where build_art measured one; else a
# keyword guess from the id (recorded per sprite, never silently trusted). Dig-photo and
# oval rasters are listed for the look gate: they get a primitive body until an honest
# figure is cut, and spoilers.txt says so. Nothing here edits the manifest.
import json, sys
from pathlib import Path
sys.stdout.reconfigure(encoding="utf-8", errors="replace")

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, r"D:\DPS Phaser Projects\DPS Cortex")
from dps_cortex.body3d import analyze_body, draw_body_overlay
from dps_cortex.context3d import fit_body
from dps_cortex.primitives import primitive_for, composite_body

PEOPLE = ("priest", "scribe", "amazon", "judge", "phidias", "knight", "monk", "musician",
          "athenian", "carian", "arcadian", "etruscan", "immortal", "persian", "elamite",
          "priestess", "assyrian_scribe", "archer")
ROBED = ("priest", "priestess", "monk", "scribe", "musician", "judge", "phidias")
BIRDS = ("eagle", "vulture", "bird")

def plan_for(sid, entry):
    rig = entry.get("rig") or {}
    if rig.get("plan"):
        return rig["plan"], "manifest rig.plan"
    low = sid.lower()
    if any(b in low for b in BIRDS):
        return "bird", "id keyword"
    if any(p in low for p in PEOPLE):
        return ("robed" if any(r in low for r in ROBED) else "biped"), "id keyword"
    return "quad", "default"

def main():
    manifest = json.loads((ROOT / "live/assets/tex/manifest.json").read_text(encoding="utf-8"))
    sprites = manifest["sprites"]
    pack, report = {}, {}
    overlay_dir = ROOT / "docs/contact/rig3d_overlays"
    counts, look_gate, face_clash = {}, [], []
    for sid in sorted(sprites):
        entry = sprites[sid]
        png = ROOT / "live" / entry["file"]
        plan, plan_src = plan_for(sid, entry)
        rig = analyze_body(png, plan=plan, role=sid)
        rig["plan_source"] = plan_src
        rig["fit"] = fit_body(rig, "wolfenstein_cell", target_h=1.7, speed_max=3.0)
        prim = primitive_for(sid, plan)
        rig["primitive"] = {"kind": prim["kind"], "torso": prim["torso"], "head": prim["head"],
                            "neck": prim["neck"], "leg": prim["leg"], "extras": prim["extras"]}
        # A look-gate raster (dig photo / oval / empty) gets a DISCLOSED reconstruction body:
        # one primitive kind composited whole, carrying Cortex's signed check + Witmer
        # inference report (composite.py P3/P5/P6). spoilers.txt names every one of these.
        if rig["class"] in ("dig_photo", "oval_chip", "junk_empty"):
            k = prim["kind"]
            rig["reconstruction"] = composite_body([(k, "torso"), (k, "head"), (k, "neck"),
                                                    (k, "leg"), (k, "extras")])
        old_face = (entry.get("rig") or {}).get("face")
        if old_face is not None and rig["face"] != old_face and rig["class"] == "silhouette":
            face_clash.append({"sprite": sid, "cortex_face": rig["face"], "manifest_face": old_face,
                               "margin": (rig.get("spine") or {}).get("face_margin")})
        if rig["class"] in ("dig_photo", "oval_chip", "junk_empty"):
            look_gate.append({"sprite": sid, "class": rig["class"], "cut": entry.get("cut"),
                              "notes": rig["notes"], "title": (entry.get("from") or {}).get("title", "")})
        draw_body_overlay(png, rig, overlay_dir / f"{sid}_body3d.png")
        counts[rig["class"]] = counts.get(rig["class"], 0) + 1
        report[sid] = rig
        pack[sid] = {k: rig[k] for k in ("class", "confidence", "face", "plan", "spine", "joints",
                                         "proportions", "legs_in_picture", "hip_v", "primitive")}
        # a manifest face was set by looking (rig_cutouts OVERRIDE); it outranks the vote.
        # The raised-tail lion is the standing fossil: mass/height witnesses vote for the tail.
        manifest_face = (entry.get("rig") or {}).get("face")
        pack[sid]["face_cortex"] = rig["face"]
        if manifest_face is not None:
            pack[sid]["face"] = manifest_face
            pack[sid]["face_source"] = "manifest (looked at)"
        else:
            pack[sid]["face_source"] = "cortex vote"
        pack[sid]["fit"] = {"height_m": rig["fit"]["height_m"], "length_m": rig["fit"]["length_m"],
                            "depth_m": rig["fit"]["depth_m"], "leg_len_m": rig["fit"]["leg_len_m"]}
        if "reconstruction" in rig:
            pack[sid]["reconstruction"] = rig["reconstruction"]
    # montage: overlays in id order, class-coloured frame (green silhouette, amber chip, red photo/oval)
    from PIL import Image, ImageDraw
    ids = sorted(pack)
    cols, cell = 6, 300
    rows = (len(ids) + cols - 1) // cols
    sheet = Image.new("RGB", (cols * cell, rows * (cell + 22)), (24, 22, 20))
    d = ImageDraw.Draw(sheet)
    color = {"silhouette": (70, 200, 90), "relief_chip": (230, 180, 60),
             "dig_photo": (230, 70, 60), "oval_chip": (230, 70, 60), "junk_empty": (230, 70, 60)}
    for i, sid in enumerate(ids):
        ov = Image.open(overlay_dir / f"{sid}_body3d.png").convert("RGB")
        ov.thumbnail((cell - 8, cell - 8))
        x, y = (i % cols) * cell, (i // cols) * (cell + 22)
        sheet.paste(ov, (x + 4, y + 4))
        d.rectangle([x + 2, y + 2, x + cell - 2, y + cell + 2], outline=color[pack[sid]["class"]], width=3)
        d.text((x + 6, y + cell + 4), f"{sid} {pack[sid]['class']} f{pack[sid]['face']:+d}", fill=(235, 230, 220))
    sheet.save(ROOT / "docs/contact/rig3d.jpg", quality=88)
    (ROOT / "live/assets/tex/rig3d.json").write_text(json.dumps(pack, indent=1), encoding="utf-8")
    full = {"counts": counts, "look_gate": look_gate, "face_clashes_vs_manifest": face_clash, "sprites": report}
    (ROOT / "docs/contact/rig3d-report.json").write_text(json.dumps(full, indent=1), encoding="utf-8")
    print(f"CORTEX RIG3D OK {len(pack)} sprites classes={counts}")
    print(f"look gate ({len(look_gate)}): " + ", ".join(f"{g['sprite']}:{g['class']}" for g in look_gate))
    print(f"face clashes vs manifest ({len(face_clash)}): " + ", ".join(c["sprite"] for c in face_clash))
    print("wrote live/assets/tex/rig3d.json, docs/contact/rig3d-report.json, docs/contact/rig3d.jpg")

if __name__ == "__main__":
    main()
