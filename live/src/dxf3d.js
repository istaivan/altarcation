// dxf3d.js: THE DRAWING IS THE STRUCTURE (polyasset; Castle of Fortune v0.88). Every column in the eighteen works is
// raised from the CAD plate live/assets/cad/altarcation_plan.dxf (AutoCAD R12, drawn by tools/gen_cad.py from the
// excavation dimensions): its PERISTYLE circles give each shaft its centre. world.js's numbers are the twin: a column
// with no circle on the plate keeps its computed centre, and the self-check fails ("columns raised from DXF m / n").
window.akMark && window.akMark('dxf3d.js');

export async function loadPlate(onProgress) {
  try {
    const r = await fetch(new URL('../assets/cad/altarcation_plan.dxf', import.meta.url));
    if (!r.ok) { if (onProgress) onProgress(1); return null; }
    const out = parseCircles(await r.text(), 'PERISTYLE');
    if (onProgress) onProgress(1);
    return out;
  } catch (e) { if (onProgress) onProgress(1); return null; }
}

// R12 entities are group-code / value pairs; a CIRCLE carries 8 (layer), 10 (x), 20 (y), 40 (radius).
export function parseCircles(text, layer) {
  const L = text.split(/\r?\n/), out = [];
  for (let i = 0; i < L.length - 1; i += 2) {
    if (L[i].trim() !== '0' || L[i + 1].trim() !== 'CIRCLE') continue;
    const e = {};
    for (let j = i + 2; j < L.length - 1 && L[j].trim() !== '0'; j += 2) e[L[j].trim()] = L[j + 1].trim();
    if (e['8'] === layer) out.push({ x: Number(e['10']), z: Number(e['20']), r: Number(e['40']) });
  }
  return out;
}

// Raise the world's columns from the plate: same centre to the millimetre, the PLATE's numbers are used.
export function raiseFromPlate(world, circles) {
  const key = (x, z) => Math.round(x * 1000) + ',' + Math.round(z * 1000);
  const map = new Map(circles.map((c) => [key(c.x, c.z), c]));
  let n = 0;
  for (const col of world.columns) {
    const c = map.get(key(col.x, col.z));
    if (c) { col.x = c.x; col.z = c.z; col.fromPlate = true; n++; }
  }
  world.plate = { circles: circles.length, raised: n, of: world.columns.length };
  window.akMark && window.akMark(`dxf3d: ${n} / ${world.columns.length} columns raised from the plate`);
  return n;
}
