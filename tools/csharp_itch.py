#!/usr/bin/env python3
"""The C# module, made itch-clean: tools/_stage/csharp-pub/wwwroot/_framework -> live/polyitch/pkg-csharp/

  python tools/csharp_itch.py        (tools/build_wasm.ps1 runs it after `dotnet publish` with the private SDK)

.NET's browser runtime names its files after their assemblies (System.Private.CoreLib.wasm): uppercase, which
tools/package_zips.py refuses (itch serves from Linux; the house rule is lowercase paths). The boot config embedded
in dotnet.js gives every resource a `virtualPath` (the assembly's identity inside the runtime) and a `name` (the URL
it is fetched from), so the FILES are lowercased and only `name` is rewritten; the runtime still sees its own names.
Globalization goes invariant (the register has no text to collate) and the 4.5 MB of ICU data is left out.
"""
import json
import os
import re
import shutil
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "tools", "_stage", "csharp-pub", "wwwroot", "_framework")
OUT = os.path.join(ROOT, "live", "polyitch", "pkg-csharp")


def main():
    if not os.path.isdir(SRC):
        sys.exit("csharp_itch: no published _framework (run dotnet publish first)")
    shutil.rmtree(OUT, ignore_errors=True)
    os.makedirs(OUT)
    js = open(os.path.join(SRC, "dotnet.js"), encoding="utf-8").read()
    # the embedded boot config: one JSON object assigned in dotnet.js; edit it as JSON, not by string surgery
    start = js.index('"mainAssemblyName"')
    lo = js.rindex("{", 0, start)
    depth, hi = 0, lo
    for hi in range(lo, len(js)):
        depth += {"{": 1, "}": -1}.get(js[hi], 0)
        if depth == 0:
            break
    cfg = json.loads(js[lo:hi + 1])
    res = cfg["resources"]
    res.pop("icu", None)
    kept = set()
    for group, items in res.items():
        if isinstance(items, list):
            for it in items:
                if isinstance(it, dict) and "name" in it:
                    kept.add(it["name"])
                    it["name"] = it["name"].lower()
    cfg["globalizationMode"] = "invariant"
    cfg.setdefault("runtimeConfig", {}).setdefault("runtimeOptions", {}).setdefault("configProperties", {})["System.Globalization.Invariant"] = True
    js = js[:lo] + json.dumps(cfg, indent=2) + js[hi + 1:]
    for f in os.listdir(SRC):
        if f.startswith("icudt") or f.endswith((".gz", ".br")):
            continue
        if f.endswith(".wasm") and f not in kept and not f.startswith("dotnet."):
            continue
        dst = os.path.join(OUT, f.lower())
        if f == "dotnet.js":
            open(dst, "w", encoding="utf-8").write(js)
        else:
            shutil.copyfile(os.path.join(SRC, f), dst)
    bad = [f for f in os.listdir(OUT) if f != f.lower()]
    if bad:
        sys.exit(f"csharp_itch: uppercase left: {bad}")
    total = sum(os.path.getsize(os.path.join(OUT, f)) for f in os.listdir(OUT))
    print(f"pkg-csharp: {len(os.listdir(OUT))} files, {total / 1048576:.2f} MB, invariant globalization, names lowercased "
          f"({sum(1 for n in kept if n != n.lower())} renamed)")


if __name__ == "__main__":
    main()
