#!/usr/bin/env python3
"""The fourth zip and the exe: altarcation-vX_YY-win-unpacked.zip and -win64.exe.

Run AFTER `npm run dist` finishes, alone. Zips dist-desktop/win-unpacked/ under an archive
root folder win-unpacked/, copies the portable exe to the project root, and verifies the
exe, resources/app.asar, and that the asar's package.json version is this game's VERSION.
KEEP-FOREVER: exit 2 if this version's depot zip or root exe already exists.
"""
import json
import os
import re
import shutil
import struct
import sys
import zipfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SLUG = "altarcation"
DIST = os.path.join(ROOT, os.environ.get("AK_DIST", "dist-desktop"))
UNPACKED = os.path.join(DIST, "win-unpacked")


def version():
    txt = open(os.path.join(ROOT, "live", "version.js"), encoding="utf-8").read()
    m = re.search(r"VERSION\s*=\s*'(\d+)\.(\d+)'", txt)
    if not m:
        sys.exit("FATAL: no VERSION in live/version.js")
    return m.group(1), m.group(2)


def asar_package_version(asar_path):
    with open(asar_path, "rb") as f:
        f.read(4)
        header_size = struct.unpack("<I", f.read(4))[0]
        f.read(4)
        json_len = struct.unpack("<I", f.read(4))[0]
        header = json.loads(f.read(json_len).decode("utf-8"))
        ent = header.get("files", {}).get("package.json")
        if not ent or "offset" not in ent:
            return None
        f.seek(8 + header_size + int(ent["offset"]))
        return json.loads(f.read(int(ent["size"])).decode("utf-8")).get("version")


def main():
    maj, mnr = version()
    vus = f"{maj}_{mnr}"
    want = f"{maj}.{mnr}.0"
    normalized = ".".join(str(int(p)) for p in want.split("."))
    if not os.path.isdir(UNPACKED):
        sys.exit(f"FATAL: {UNPACKED} missing: run npm run dist first")
    exes = [f for f in os.listdir(UNPACKED) if f.lower().endswith(".exe") and "elevate" not in f.lower()]
    asar = os.path.join(UNPACKED, "resources", "app.asar")
    if not exes or not os.path.isfile(asar):
        sys.exit("FATAL: win-unpacked has no game exe or no app.asar")
    av = asar_package_version(asar)
    print(f"VERSION {maj}.{mnr} | asar package.json {av} | exe {exes[0]}")
    if av not in (want, normalized):
        sys.exit(f"FATAL: asar version {av} does not match {want}")
    candidates = {f"{SLUG}-v{v}-win64.exe" for v in (want, normalized)}
    exact = [f for f in os.listdir(DIST) if f in candidates]
    if len(exact) != 1:
        sys.exit(f"FATAL: expected one matching portable exe, got {exact}")
    src = os.path.join(DIST, exact[0])
    dst = os.path.join(ROOT, f"{SLUG}-v{vus}-win64.exe")
    out = os.path.join(ROOT, f"{SLUG}-v{vus}-win-unpacked.zip")
    if os.path.exists(dst) or os.path.exists(out):
        print("KEEP-FOREVER: this version's depot zip or exe already exists")
        return 2
    n = 0
    with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED, compresslevel=6) as z:
        for d, _, fs in os.walk(UNPACKED):
            for fn in fs:
                p = os.path.join(d, fn)
                z.write(p, "win-unpacked/" + os.path.relpath(p, UNPACKED).replace("\\", "/"))
                n += 1
    with zipfile.ZipFile(out) as z:
        names = z.namelist()
        if any("\\" in x for x in names) or "win-unpacked/resources/app.asar" not in names or z.testzip() is not None:
            sys.exit("FATAL: depot zip failed its own check")
    print(f"DEPOT {n} files -> {os.path.basename(out)} ({os.path.getsize(out) // 1048576} MB)")
    shutil.copy2(src, dst)
    print(f"PORTABLE -> {os.path.basename(dst)} ({os.path.getsize(dst) // 1048576} MB)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
