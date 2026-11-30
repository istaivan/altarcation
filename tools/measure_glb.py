#!/usr/bin/env python3
# ALTARCATION: measure a rigged GLB's rest-pose joints (DPS Cortex calibration input).
# Reads the glTF JSON chunk, composes node TRS down the scene graph, and reports
# skin joint world positions, the joint-cloud proportions, and animation names.
# Proportions only travel onward (into Cortex primitives); the model does not ship in live/.
import json, math, struct, sys
from pathlib import Path
sys.stdout.reconfigure(encoding="utf-8", errors="replace")

def qmat(q):
    x, y, z, w = q
    return [
        [1-2*(y*y+z*z), 2*(x*y-z*w), 2*(x*z+y*w)],
        [2*(x*y+z*w), 1-2*(x*x+z*z), 2*(y*z-x*w)],
        [2*(x*z-y*w), 2*(y*z+x*w), 1-2*(x*x+y*y)],
    ]

def compose(n):
    t = n.get("translation", [0, 0, 0]); s = n.get("scale", [1, 1, 1]); r = qmat(n.get("rotation", [0, 0, 0, 1]))
    m = [[r[i][j]*s[j] for j in range(3)] + [t[i]] for i in range(3)]
    m.append([0, 0, 0, 1])
    if "matrix" in n:
        a = n["matrix"]
        m = [[a[0], a[4], a[8], a[12]], [a[1], a[5], a[9], a[13]], [a[2], a[6], a[10], a[14]], [a[3], a[7], a[11], a[15]]]
    return m

def mul(A, B):
    return [[sum(A[i][k]*B[k][j] for k in range(4)) for j in range(4)] for i in range(4)]

def main():
    src = Path(sys.argv[1]); out = Path(sys.argv[2])
    data = src.read_bytes()
    assert data[:4] == b"glTF", "not a GLB"
    jlen, jtype = struct.unpack_from("<II", data, 12)
    gltf = json.loads(data[20:20+jlen])
    nodes = gltf.get("nodes", [])
    world = {}
    def walk(i, parent):
        w = mul(parent, compose(nodes[i])) if parent else compose(nodes[i])
        world[i] = w
        for c in nodes[i].get("children", []):
            walk(c, w)
    ident = [[1 if i == j else 0 for j in range(4)] for i in range(4)]
    for sc in gltf.get("scenes", []):
        for r in sc.get("nodes", []):
            walk(r, ident)
    joints = []
    seen = set()
    for skin in gltf.get("skins", []):
        for j in skin.get("joints", []):
            if j in seen or j not in world:
                continue
            seen.add(j)
            w = world[j]
            joints.append({"node": j, "name": nodes[j].get("name", ""), "pos": [round(w[0][3], 4), round(w[1][3], 4), round(w[2][3], 4)]})
    pts = [j["pos"] for j in joints] or [[0, 0, 0]]
    lo = [min(p[i] for p in pts) for i in range(3)]; hi = [max(p[i] for p in pts) for i in range(3)]
    ext = [round(hi[i]-lo[i], 4) for i in range(3)]
    # spine axis = longest horizontal extent; height = y extent (glTF up is +Y)
    rep = {
        "model": src.name, "joints": len(joints), "joint_extent_xyz": ext,
        "animations": [a.get("name", "") for a in gltf.get("animations", [])],
        "meshes": len(gltf.get("meshes", [])), "nodes": len(nodes),
        "joint_names": [j["name"] for j in joints],
        "proportions_note": "extent_x/spine etc. are read against the joint names by the calibrator; raw positions below",
        "joint_positions": joints,
    }
    out.write_text(json.dumps(rep, indent=1), encoding="utf-8")
    print(f"MEASURE OK {src.name}: joints={len(joints)} extent={ext} anims={len(rep['animations'])} -> {out}")

if __name__ == "__main__":
    main()
