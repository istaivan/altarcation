import importlib.util, sys
spec = importlib.util.spec_from_file_location("g", "tools/gen_malbolge.py"); g = importlib.util.module_from_spec(spec); spec.loader.exec_module(g)
front = {0}
for lvl in range(12):
    nxt = set()
    for a in front:
        for op in "*po":
            x = g.char_for(op, lvl)
            nxt.add(g.rotr(x) if op == "*" else g.crazy(a, x) if op == "p" else a)
    front = nxt
    print(lvl, len(front), len({a % 256 for a in front}), sorted({a % 256 for a in front})[:12])
