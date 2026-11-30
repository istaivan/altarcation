#!/usr/bin/env python3
"""The oracle at the ash altar of Zeus: a Malbolge program that prints 404 (the year BCE that seeds the attract demo).

  python tools/gen_malbolge.py   -> live/polyitch/pkg-malbolge/oracle.mb (+ malbolge/oracle.mb), verified twice

polyitch's Malbolge backend had a VM verified against the specification and NO verified program to run on it
(a recalled "Hello, world" printed garbage and was not shipped). This tool writes one and proves it:
  1. SEARCH: no jumps, so d stays equal to c and '*' / 'p' act on the instruction's own character. At address c each
     instruction has exactly one character that means it (xlat1 is a permutation), so the program is a choice of
     instruction per address: breadth-first over {*, p, o} until a % 256 is the next character, then '<'; finally 'v'.
  2. VERIFY: an independent Python VM (the same tables as malbolge/vm.c, from Olmstead's 1998 specification) loads
     the program and runs it; the output must be exactly "404". tools/parity.mjs then runs it on the WASM VM too.
"""
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
XLAT1 = ("+b(29e*j1VMEKLyC})8&m#~W>qxdRp0wkrUo[D7,XTcA\"lI"
         ".v%{gJh4G\\-=O@5`_3i<?Z';FNQuY]szf$!BS/|t:Pn6^Ha")
XLAT2 = ("5z]&gqtyfr$(we4{WP)H-Zn,[%\\3dL+Q;>U!pJS72FhOA1C"
         "B6v^=I_0/8|jsb9m<.TVac`uY*MK'X~xDl}REokN:#?G\"i@")
CRAZY = [[1, 0, 0], [1, 0, 2], [2, 2, 1]]
MEM = 59049
assert len(XLAT1) == 94 and len(XLAT2) == 94 and sorted(XLAT2) == sorted(chr(c) for c in range(33, 127))


def crazy(a, b):
    out, p = 0, 1
    for _ in range(10):
        out += CRAZY[a % 3][b % 3] * p
        a //= 3; b //= 3; p *= 3
    return out


def rotr(x):
    return x // 3 + (x % 3) * 19683


def char_for(instr, c):
    for x in range(33, 127):
        if XLAT1[(x - 33 + c) % 94] == instr:
            return x
    raise ValueError(instr)


def generate(text):
    prog, a, c = [], 0, 0
    for ch in text:
        target = ord(ch)
        frontier = {a: []}
        level = 0
        found = None
        while found is None:
            nxt = {}
            for av, path in frontier.items():
                for op in "*po":
                    x = char_for(op, c + level)
                    na = rotr(x) if op == "*" else crazy(av, x) if op == "p" else av
                    if na not in nxt:
                        nxt[na] = path + [op]
                    if na % 256 == target:
                        found = (na, path + [op]); break
                if found:
                    break
            if found is None and frontier and a % 256 == target and level == 0:
                found = (a, [])
            frontier = nxt
            level += 1
            if level > 80:
                raise SystemExit(f"no path to {ch!r} within 80 instructions")
        a, path = found
        for op in path + ["<"]:
            prog.append(chr(char_for(op, c))); c += 1
    prog.append(chr(char_for("v", c)))
    return "".join(prog)


def run(src, budget=100000):
    """An independent VM: load (whitespace skipped, every character must decode), fill memory with crazy, execute."""
    mem = [0] * MEM
    i = 0
    for ch in src:
        if ch in " \t\r\n":
            continue
        x = ord(ch)
        assert 33 <= x <= 126 and XLAT1[(x - 33 + i) % 94] in "ji*p</vo", f"bad character at {i}"
        mem[i] = x; i += 1
    while i < MEM:
        mem[i] = crazy(mem[i - 1], mem[i - 2]); i += 1
    a = c = d = 0
    out = []
    for _ in range(budget):
        cell = mem[c]
        if not 33 <= cell <= 126:
            break
        ins = XLAT1[(cell - 33 + c) % 94]
        if ins == "j": d = mem[d]
        elif ins == "i": c = mem[d]
        elif ins == "*": a = mem[d] = rotr(mem[d])
        elif ins == "p": a = mem[d] = crazy(a, mem[d])
        elif ins == "<": out.append(chr(a % 256))
        elif ins == "/": a = 59048
        elif ins == "v": break
        mem[c] = ord(XLAT2[cell - 33])
        c = (c + 1) % MEM; d = (d + 1) % MEM
    return "".join(out)


def main():
    text = sys.argv[1] if len(sys.argv) > 1 else "404"
    prog = generate(text)
    got = run(prog)
    if got != text:
        raise SystemExit(f"VERIFY FAILED: printed {got!r}")
    for d in (os.path.join(ROOT, "malbolge"), os.path.join(ROOT, "live", "polyitch", "pkg-malbolge")):
        os.makedirs(d, exist_ok=True)
        with open(os.path.join(d, "oracle.mb"), "w", encoding="ascii", newline="") as f:
            f.write(prog)
    print(f"MALBOLGE OK  {len(prog)} characters print {got!r}:  {prog}")


if __name__ == "__main__":
    main()
