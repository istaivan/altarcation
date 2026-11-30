#!/usr/bin/env python3
"""itch, FULL, and ARCHIVE_FULL. index.html at the archive root. Forward slashes only
(itch serves from Linux). Never Compress-Archive.

  altarcation-vX_YY-itch.zip          the playable live/ tree. Kind=HTML. Upload this one.
  altarcation-vX_YY_FULL.zip          playable + authored source + the seed. Kind=HTML, under 1000 files.
  altarcation-vX_YY_ARCHIVE_FULL.zip  everything: that, plus assets_src (the PD sources and the excavation volumes), masters,
                                            the Unreal binaries and logs. Uncapped, not for upload as HTML.
  (the 4th zip, -win-unpacked.zip, and the root exe are tools/package_steam_depot.py after npm run dist)

AUDIO (polyitch -opus, MUSIC_CONVERSION_PLAYBOOK): every master under assets/music, assets/audio and
assets/sfx has a Vorbis .ogg twin (itch) and a 96 kbps .opus twin (the exe). itch and FULL carry the
ogg and drop the master when its ogg exists, and never carry an .opus; ARCHIVE_FULL keeps all three.
Media that is already compressed is STORED, not deflated (deflate cannot shrink it; it only costs time).
ARCHIVE_FULL leaves out the Heidelberg page cache (the bound PDF stays) and three second scans
whose page count matches a larger file of the same volume. The working tree is not deleted.

KEEP-FOREVER: exit 2 if this version's zip already exists; never delete an older one.
GATES: refuses while the ROADMAP line-count block is stale; refuses an itch tree that
reaches outside itself (a remote URL, a Rosebud script, a backslash path, an uppercase asset).
"""
import os
import re
import shutil
import sys
import zipfile
import json
from pack_assets import verify as verify_banks, INDEX as BANK_INDEX

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LIVE = os.path.join(ROOT, "live")
SLUG = "altarcation"
SKIP = {".git", "__pycache__", "node_modules", ".vs", "dist-desktop", "_stage", "_perf", "Intermediate", "Saved", "DerivedDataCache", ".zig-cache", "zig-cache",
        "target", "bin", "obj"}
FULL_SKIP = SKIP | {"papers", "shots-1080", "itch-shots", "itch-page", "rig3d_overlays", "shots"}   # v0.90: 1080p probe shots and the itch picks ride in ARCHIVE_FULL only; v1.05: the 59 cortex debug overlays too (regenerable by tools/cortex_rig3d.py; the montage + report still ship), and the probe shots join them (FULL hit 1011: evidence rides in ARCHIVE, source in FULL)
# v1.38: the journey's voices took FULL to 1022. The forty crawler and build run logs in tools/ (.log, .err) are
# evidence, not source: they ride in ARCHIVE_FULL like the probe shots (982). Next to go if it fills again:
# the 33 review sheets in docs/contact (*.jpg; the .viewed.txt lists beside them are source and stay).
FULL_SKIP_EXTS = (".pdb", ".ilk", ".exp", ".obj", ".o", ".zip", ".exe", ".log", ".err")
# v0.90: the nine languages of sitting 3 were missing here, so the v0.85 FULL and ARCHIVE_FULL zips carried none of their
# source (found 2026-11-04 by listing the zips). Their build outputs (target, bin, obj) stay out (SKIP).
SOURCE = ["tools", "c", "zig", "kernels", "rust", "assembly", "go", "d", "grain", "odin", "cpp", "csharp", "malbolge",
          "desktop", "docs", "_playbooks", "ue5", "voice_talent"]
ARCHIVE_EXTRA = ["assets_src"]
# Heidelberg IIIF volumes are fetched as page JPEGs and then bound into <id>.pdf (tools/fetch_papers.py).
# The two are the same scan. The PDF is the cited file (PAPERS.json). The page folder is the build cache.
PAGE_JPG = re.compile(r"assets_src/papers/([^/]+)/page-\d+\.jpg$", re.I)
# A second scan of ONE volume, checked by PDF /Count on 2026-11-05. The larger file stays.
# This is not a title rule. Olympia, the Antiquities of Athens, the Palace of Minos and Dennis's
# Etruria are multi-volume and share a title; a title+year rule removed those volumes once
# (tools/_stage/restore_papers.py put them back). Different page counts stay in the archive.
OMIT_SAME_VOLUME = {
    "assets_src/papers/cerveteri/etruriacitiesand01denniala.pdf":
        "656 pages, the smaller scan of Dennis vol. 1; citiesandcemeter01denniala stays",
    "assets_src/papers/cerveteri/citiescemeteries02denn.pdf":
        "614 pages, the smaller scan of Dennis vol. 2 (1883); citiescemeteries02dennuoft stays",
    "assets_src/papers/parthenon/in.gov.ignca.11750.pdf":
        "392 pages, the smaller scan of Michaelis; in.ernet.dli.2015.69502 stays",
}
SOURCE_FILES = ["ROADMAP.md", "README.md", "AGENTS.md", "spoilers.txt", "package.json", "package-lock.json", "polyitch.toml",
                "polyitch-audio.json", "Jamference 3 NoText Overview.txt"]
BEDS = ("assets/music/", "assets/audio/", "assets/sfx/")
MASTERS = (".mp3", ".wav", ".flac", ".aiff", ".aif")
STORED = (".ogg", ".opus", ".mp3", ".flac", ".webp", ".png", ".woff2", ".wasm", ".jpg", ".zip", ".pdf", ".gif")   # v0.80: 3.5 GB of PDFs: store, do not deflate; v1.10: spinning GIFs ride stored too (POLYASSET "Spinning GIFs")
REMOTE = re.compile(r"""(?:src|href)\s*=\s*["']https?://|storage\.googleapis\.com|fonts\.googleapis|rosebud_staticfiles|esm\.sh|unpkg\.com|cdn\.""", re.I)


def version():
    text = open(os.path.join(LIVE, "version.js"), encoding="utf-8").read()
    return re.search(r"VERSION\s*=\s*'([^']+)'", text).group(1)


def gate():
    road = open(os.path.join(ROOT, "ROADMAP.md"), encoding="utf-8").read()
    head = road.split("<!-- LINECOUNT:END -->", 1)[0]
    if f"ALTARCATION v{version()}" not in head:
        sys.exit("ROADMAP line-count block is stale: run python tools/linecount.py")


def walk(base, skip_dirs, skip_exts=()):
    out = []
    for dp, dn, fns in os.walk(base):
        dn[:] = [d for d in dn if d not in skip_dirs]
        for fn in fns:
            if fn in {".DS_Store", "Thumbs.db"} or (skip_exts and fn.lower().endswith(skip_exts)):
                continue
            ap = os.path.join(dp, fn)
            out.append((ap, os.path.relpath(ap, base).replace("\\", "/")))
    return out


def in_bed(arc):
    return arc.startswith(BEDS)


def playable(items):
    """The itch / FULL view of live/: the ogg twins, not the masters; never an opus."""
    have = {arc for _, arc in items}
    out = []
    for ap, arc in items:
        low = arc.lower()
        if low.endswith(".opus"):
            continue
        if in_bed(arc) and low.endswith(MASTERS):
            twin = arc.rsplit(".", 1)[0] + ".ogg"
            if twin in have and os.path.getsize(os.path.join(LIVE, twin)) > 0:
                continue
        out.append((ap, arc))
    return out


def banked(items):
    """Omit only byte-verified packed native media and superseded banks."""
    index = json.loads(BANK_INDEX.read_text(encoding='utf-8'))
    covered = verify_banks(index)
    current = set(index['banks']) | {'polyasset/native/index.json'}
    return [(ap, arc) for ap, arc in items if arc not in covered and
            (not arc.startswith('polyasset/native/') or arc in current)]


def audio_gate(items):
    """No partial bed: every master has both twins, and each twin is newer than its master."""
    have = {arc for _, arc in items}
    for ap, arc in items:
        if in_bed(arc) and arc.lower().endswith(MASTERS):
            for ext in (".ogg", ".opus"):
                twin = arc.rsplit(".", 1)[0] + ext
                tp = os.path.join(LIVE, twin)
                if twin not in have or os.path.getsize(tp) == 0 or os.path.getmtime(tp) < os.path.getmtime(ap):
                    sys.exit(f"{arc} has no current {ext} twin: run polyitch -opus (D:/polyitch) before packaging")


def itch_gate(items):
    names = [arc for _, arc in items]
    if "index.html" not in names:
        sys.exit("itch zip has no index.html at the archive root")
    if any(arc.lower().endswith(".opus") for _, arc in items):
        sys.exit("an .opus reached the itch zip; Opus is the exe's file, Ogg is itch's")
    for ap, arc in items:
        if arc.startswith("assets/") and arc != arc.lower():
            sys.exit(f"uppercase asset path (Linux itch will 404 it): {arc}")
        if arc.endswith((".html", ".js", ".css")):
            text = open(ap, encoding="utf-8", errors="replace").read()
            if REMOTE.search(text):
                sys.exit(f"{arc} reaches outside the zip: {REMOTE.search(text).group(0)}")
    for need in ("polyitch/pkg-clang/altar_kernel.wasm", "polyitch/pkg-zig/seed.wasm", "polyitch/pkg-wat/lyre.wasm", "polyitch/modules.json",
                 "assets/tex/manifest.json", "assets/audio/voice/ledger.json", "assets/sfx/manifest.json", "music-db.js"):
        if need not in names:
            sys.exit(f"itch zip is missing {need}")
    if len(items) > 1000:
        sys.exit(f"itch zip has {len(items)} files; the itch ceiling is 1000")


def bound_page(arc):
    """True for a Heidelberg page JPEG whose volume PDF is already on disk."""
    m = PAGE_JPG.match(arc)
    if not m:
        return False
    return os.path.isfile(os.path.join(ROOT, "assets_src", "papers", m.group(1) + ".pdf"))


def archive_diet(items):
    """Drop double-stored scans from the archive list. Paths in the working tree stay."""
    out = []
    page_n = page_b = omit_n = omit_b = 0
    for ap, arc in items:
        if bound_page(arc):
            page_n += 1
            page_b += os.path.getsize(ap)
            continue
        why = OMIT_SAME_VOLUME.get(arc)
        if why:
            omit_n += 1
            omit_b += os.path.getsize(ap)
            print(f"archive omits {arc} ({why})")
            continue
        out.append((ap, arc))
    print(f"archive diet: {page_n} page images, {page_b / 1048576:.1f} MB; "
          f"{omit_n} repeat volumes, {omit_b / 1048576:.1f} MB")
    return out


def self_check():
    assert bound_page("assets_src/papers/pergamon1906/page-0001.jpg")
    assert not bound_page("assets_src/papers/pergamon1906.pdf")
    assert not bound_page("assets_src/pd/pergamon/page-0001.jpg")
    assert not bound_page("assets_src/papers/does-not-exist/page-0001.jpg")
    sample = [
        (os.path.join(ROOT, "assets_src", "papers", "pergamon1906", "page-0001.jpg"),
         "assets_src/papers/pergamon1906/page-0001.jpg"),
        (os.path.join(ROOT, "assets_src", "papers", "pergamon1906.pdf"),
         "assets_src/papers/pergamon1906.pdf"),
        (os.path.join(ROOT, "assets_src", "papers", "cerveteri", "etruriacitiesand01denniala.pdf"),
         "assets_src/papers/cerveteri/etruriacitiesand01denniala.pdf"),
        (os.path.join(ROOT, "assets_src", "papers", "cerveteri", "citiesandcemeter01denniala.pdf"),
         "assets_src/papers/cerveteri/citiesandcemeter01denniala.pdf"),
    ]
    kept = {arc for _, arc in archive_diet(sample)}
    assert "assets_src/papers/pergamon1906.pdf" in kept, kept
    assert "assets_src/papers/pergamon1906/page-0001.jpg" not in kept
    assert "assets_src/papers/cerveteri/etruriacitiesand01denniala.pdf" not in kept
    assert "assets_src/papers/cerveteri/citiesandcemeter01denniala.pdf" in kept
    for arc in ("assets_src/papers/knossos/palaceofminoscom01evanuoft.pdf",
                "assets_src/papers/knossos/palaceofminoscom03evan.pdf",
                "assets_src/papers/parthenon/antiqvitiesAthe1Stua.pdf",
                "assets_src/papers/parthenon/antiqvitiesAthe2Stua.pdf"):
        assert arc not in OMIT_SAME_VOLUME
    print("ARCHIVE DIET OK")


def source_items(skip_dirs, skip_exts):
    items = []
    for d in SOURCE:
        base = os.path.join(ROOT, d)
        if not os.path.isdir(base) or d in skip_dirs:
            continue
        for ap, rel in walk(base, skip_dirs, skip_exts):
            items.append((ap, f"{d}/{rel}"))
    for fn in SOURCE_FILES:
        ap = os.path.join(ROOT, fn)
        if os.path.isfile(ap):
            items.append((ap, fn))
    return items


def write_zip(path, items):
    if os.path.exists(path):
        print("KEEP-FOREVER", os.path.basename(path), "exists; not rewritten")
        return 2
    # A killed write must not leave the final name behind, or KEEP-FOREVER would skip the retry.
    tmp = path + ".partial"
    if os.path.exists(tmp):
        os.remove(tmp)
    try:
        with zipfile.ZipFile(tmp, "w", compression=zipfile.ZIP_DEFLATED) as zf:
            for ap, arc in items:
                if "\\" in arc or arc.startswith("/") or ".." in arc.split("/"):
                    raise SystemExit("bad archive name " + arc)
                zi = zipfile.ZipInfo(arc)
                zi.compress_type = zipfile.ZIP_STORED if arc.lower().endswith(STORED + ('.pax',)) else zipfile.ZIP_DEFLATED
                zi.external_attr = 0o644 << 16
                with open(ap, "rb") as src, zf.open(zi, "w") as dst:
                    shutil.copyfileobj(src, dst, 1024 * 1024)
        with zipfile.ZipFile(tmp) as zf:
            if any("\\" in n for n in zf.namelist()):
                raise SystemExit("backslash in " + path)
            if zf.testzip() is not None:
                raise SystemExit("corrupt member in " + path)
        os.replace(tmp, path)
    finally:
        if os.path.exists(tmp):
            os.remove(tmp)
    print(f"{os.path.basename(path)}  {len(items)} files  {os.path.getsize(path) / 1048576:.1f} MB")
    return 0


def main():
    self_check()
    gate()
    stem = f"{SLUG}-v{version().replace('.', '_')}"
    all_live = walk(LIVE, SKIP)
    audio_gate(all_live)
    live_items = banked(playable(all_live))
    itch_gate(live_items)
    code = 0
    code |= write_zip(os.path.join(ROOT, stem + "-itch.zip"), live_items)
    # FULL is not an itch HTML upload (POLYGLOT_ITCH_PLAYBOOK, 2026-09-24: only the itch zip
    # is under the 1000-file ceiling). The playable set is already most of that ceiling.
    full = live_items + source_items(FULL_SKIP, FULL_SKIP_EXTS)
    code |= write_zip(os.path.join(ROOT, stem + "_FULL.zip"), full)
    archive = all_live + source_items(SKIP, (".zip", ".exe"))
    for d in ARCHIVE_EXTRA:
        base = os.path.join(ROOT, d)
        archive += [(ap, f"{d}/{rel}") for ap, rel in walk(base, SKIP)] if os.path.isdir(base) else []
    archive = archive_diet(archive)
    code |= write_zip(os.path.join(ROOT, stem + "_ARCHIVE_FULL.zip"), archive)
    return code


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    sys.exit(main())
