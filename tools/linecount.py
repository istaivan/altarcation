#!/usr/bin/env python3
"""Per-language line count: rewrites the block at the top of ROADMAP.md (between the
LINECOUNT markers) and live/linecount.js (the last page of the title deck).
Hand-written code only; generated Wasm, vendored fonts, _playbooks and the seed text
are not counted.

Standing rule (Douglas, 2026-11-05): the spoken line-count is kept as current as
this table. After the block is written, tools/gen_linecount_voice.py makes sure
the digit x place x tongue atoms exist (ones through millions). A clip already
on disk is not restamped, so a new total speaks the new digits and the old
words stay. python tools/linecount.py"""
import os
import re
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SKIP = {".git", "__pycache__", "node_modules", "polyitch", "vendor", "obj", "bin", "target", "_stage", "_perf",
        "Intermediate", "Binaries", "Saved", "DerivedDataCache", "dist-desktop", "_playbooks", "assets_src", "voice_talent"}
HAND = [
    ("JavaScript", "the game: world, scene, creatures and their paper-doll rig, traps, rebus locks, HUD, voice, twins of every module", [("live", (".js",), False)]),
    ("C", "the grid kernel: rays, slides, damage (Wasm on the page, native in Unreal); the Malbolge VM", [("c", (".c", ".h"), False), ("malbolge", (".c",), False)]),
    ("Zig", "the seed stream", [("zig", (".zig",), False)]),
    ("WAT", "the Lyre-String Pluck, by hand", [("kernels", (".wat",), False)]),
    ("Rust", "Doric column radius, the sun rite, and the turning head", [("rust/src", (".rs",), False)]),
    ("AssemblyScript", "the Salamis abacus, the sling's whirl, and the cycling water", [("assembly", (".ts",), False)]),
    ("Go (TinyGo)", "which line, and whether the mouth may say it", [("go", (".go",), False)]),
    ("D (betterC, CTFE)", "the pop-up fold table, baked at compile time", [("d", (".d",), False)]),
    ("Grain", "creature behaviour, and the Knossos floor", [("grain", (".gr",), False)]),
    ("Odin (#soa)", "marble chips; a diskos glance throws them", [("odin", (".odin",), False)]),
    ("C++ (emcc)", "the falling capital, the drum, the klepsydra, the trap wall, the diskos glance, the hoplite's coast", [("cpp", (".cpp",), False)]),
    ("Malbolge", "the oracle at the ash altar (generated, verified): prints 404", [("malbolge", (".mb",), False)]),
    ("C++", "the Unreal module that compiles the kernel and checks it", [("ue5/Source", (".cpp", ".h"), False)]),
    ("C#", "the Unreal build rules; the bestiary register contract", [("ue5/Source", (".cs",), False), ("csharp", (".cs",), False)]),
    ("Python", "the art cuts and their review, the rig analysis, the CAD plate, SFX, the Voice Ledger, music pick, fetchers, papers, packaging", [("tools", (".py",), False)]),
    ("PowerShell", "the Wasm build and the UBT build", [("tools", (".ps1",), False)]),
    ("HTML", "the page", [("live", (".html",), True)]),
    ("CSS", "layout and the music bar", [("live", (".css",), True)]),
    ("Electron (CJS)", "the Windows wrap", [("desktop", (".cjs",), False)]),
]
OTHER = [
    ("Test harness", "parity battery, browser probe", [("tools", (".mjs",), False)]),
    ("Documentation", "roadmap, agents, readme, docs", [("docs", (".md",), False), (".", (".md",), True)]),
]


def version():
    with open(os.path.join(ROOT, "live", "version.js"), encoding="utf-8") as f:
        return re.search(r"VERSION\s*=\s*'([^']+)'", f.read()).group(1)


def count(dirs, seen):
    lines = files = 0
    for d, exts, top in dirs:
        base = os.path.join(ROOT, d) if d != "." else ROOT
        if not os.path.isdir(base):
            continue
        for dirpath, dirnames, filenames in os.walk(base):
            dirnames[:] = [x for x in dirnames if x not in SKIP]
            if top and os.path.abspath(dirpath) != os.path.abspath(base):
                continue
            for fn in filenames:
                if not fn.lower().endswith(exts) or fn == "linecount.js":
                    continue
                ap = os.path.abspath(os.path.join(dirpath, fn))
                if ap in seen:
                    continue
                seen.add(ap)
                with open(ap, encoding="utf-8", errors="replace") as f:
                    lines += sum(1 for _ in f)
                files += 1
    return lines, files


def block(ver):
    seen = set()
    hand_l = hand_f = 0
    rows = []
    for label, what, dirs in HAND:
        l, f = count(dirs, seen)
        rows.append((label, l, f, what)); hand_l += l; hand_f += f
    other = []
    for label, what, dirs in OTHER:
        l, f = count(dirs, seen)
        other.append((label, l, f, what))
    out = ["<!-- LINECOUNT:START -->", f"## Line count: ALTARCATION v{ver}", "", "| Language | lines | files | what it is |", "|---|---:|---:|---|"]
    for label, l, f, what in rows:
        if f:
            out.append(f"| {label} | {l} | {f} | {what} |")
    out.append(f"| **HAND-WRITTEN CODE** | **{hand_l}** | **{hand_f}** | every language above |")
    grand_l, grand_f = hand_l, hand_f
    for label, l, f, what in other:
        out.append(f"| {label} | {l} | {f} | {what} |"); grand_l += l; grand_f += f
    out.append(f"| **GRAND TOTAL** | **{grand_l}** | **{grand_f}** | |")
    out.append("<!-- LINECOUNT:END -->")
    return "\n".join(out) + "\n"


def main():
    ver = version()
    text = block(ver)
    road = os.path.join(ROOT, "ROADMAP.md")
    src = open(road, encoding="utf-8").read()
    if "<!-- LINECOUNT:START -->" not in src:
        sys.exit("ROADMAP.md has no LINECOUNT markers")
    new = re.sub(r"<!-- LINECOUNT:START -->.*?<!-- LINECOUNT:END -->\n?", lambda m: text, src, count=1, flags=re.S)
    open(road, "w", encoding="utf-8", newline="\n").write(new)
    body = text.replace("<!-- LINECOUNT:START -->\n", "").replace("<!-- LINECOUNT:END -->\n", "").strip()
    js = "export const LINECOUNT = " + json_string(body) + ";\n"
    open(os.path.join(ROOT, "live", "linecount.js"), "w", encoding="utf-8", newline="\n").write(js)
    print(text)
    gen = os.path.join(os.path.dirname(os.path.abspath(__file__)), "gen_linecount_voice.py")
    subprocess.run([sys.executable, gen], check=True)


def json_string(s):
    return '"' + s.replace("\\", "\\\\").replace('"', '\\"').replace("\n", "\\n") + '"'


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    main()
