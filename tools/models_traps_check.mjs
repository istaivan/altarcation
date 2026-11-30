// models_traps_check.mjs: Headless verification of v2.00 8x 3D Models, 32 Passive/Hostile Traps,
// polyasset ASCII STL meshes, polyasset DOA ornaments, Eightfold Chronicle (64 seals), and UE5 DataTables.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const chronicle = await import(pathToFileURL(path.join(root, 'live/src/chronicle.js')).href);
const tw = await import(pathToFileURL(path.join(root, 'live/src/twins.js')).href);

const fail = [];
let checks = 0;
const assert = (cond, msg) => { checks++; if (!cond) fail.push(msg); };

// 1. Verify all 8 polyasset ASCII STL meshes exist and parse cleanly
const stlNames = ['temple_altar_brazier', 'pendulum_censer', 'oracle_tripod', 'minoan_horns', 'lamassu_plinth', 'prism_mirror', 'gothic_runestone', 'kizil_stupa'];
let totalTris = 0;
for (const name of stlNames) {
  const p = path.join(root, 'live/polyasset/models', name + '.stl');
  assert(fs.existsSync(p), 'missing STL: ' + name);
  if (fs.existsSync(p)) {
    const txt = fs.readFileSync(p, 'utf8');
    const tris = (txt.match(/\bfacet normal\b/g) || []).length;
    totalTris += tris;
    assert(tris >= 12, `STL ${name} has too few triangles: ${tris}`);
  }
}

// 2. Verify polyasset DOA ornaments exist
const ornDir = path.join(root, 'live/polyasset/ornaments');
const doaFiles = fs.existsSync(ornDir) ? fs.readdirSync(ornDir).filter((f) => f.endsWith('.doa')) : [];
assert(doaFiles.length >= 5, `expected >= 5 polyasset .doa ornaments, got ${doaFiles.length}`);

// 3. Verify models3d.js catalog (32 cultural 3D models) & traps3d.js catalog (32 traps: 16 hostile + 16 passive)
const mSrc = fs.readFileSync(path.join(root, 'live/src/models3d.js'), 'utf8');
const envIds = [...mSrc.matchAll(/\{\s*id:\s*'([a-z0-9_]+)',\s*works:/g)].map((m) => m[1]);
assert(envIds.length === 32 && new Set(envIds).size === 32, `models3d catalog expected 32 unique models, got ${envIds.length}`);

const tSrc = fs.readFileSync(path.join(root, 'live/src/traps3d.js'), 'utf8');
const hostileTraps = [...tSrc.matchAll(/\{\s*id:\s*'([a-z0-9_]+)',\s*kind:\s*'hostile'/g)].map((m) => m[1]);
const passiveTraps = [...tSrc.matchAll(/\{\s*id:\s*'([a-z0-9_]+)',\s*kind:\s*'passive'/g)].map((m) => m[1]);
assert(hostileTraps.length === 16, `expected 16 hostile 3D traps, got ${hostileTraps.length}`);
assert(passiveTraps.length === 16, `expected 16 passive 3D traps, got ${passiveTraps.length}`);

// 4. Verify Eightfold Chronicle (8 Acts x 8 Milestones = 64 Seals) + 8 Fairground Quests
const cf = chronicle.chronicleSelfCheck();
assert(cf.length === 0, 'chronicle selfCheck failed: ' + cf.join('; '));

// 5. Verify C++ trap physics twins & Rust arch profile twins
assert(Math.abs(tw.pendulumAngle(0, 2, 1, 0)) < 1e-9, 'pendulumAngle(0)');
assert(Math.abs(tw.sawSweep(0.5, 2.0, 1.0)) < 1e-9, 'sawSweep midpoint');
assert(tw.springLaunch(1.2, 82, 0.55) > 4, 'springLaunch impulse');
assert(tw.beamSweep(10, 0.7, 0.1) >= 0 && tw.beamSweep(10, 0.7, 0.1) < 6.29, 'beamSweep bounds');
assert(Math.abs(tw.archProfile(0, 4.0, 2.5) - 2.5) < 1e-9, 'archProfile apex');

// 6. Verify UE5 DataTables CSVs
for (const [csvName, minRows] of [['DT_AltarcationModels3D.csv', 33], ['DT_AltarcationTraps3D.csv', 33], ['DT_AltarcationChronicle.csv', 65]]) {
  const p = path.join(root, 'ue5/Content/DataTables', csvName);
  assert(fs.existsSync(p), 'missing UE5 DataTable: ' + csvName);
  if (fs.existsSync(p)) {
    const lines = fs.readFileSync(p, 'utf8').trim().split(/\r?\n/);
    assert(lines.length >= minRows, `${csvName} expected >= ${minRows} rows, got ${lines.length}`);
  }
}

if (fail.length) {
  console.log('MODELS_TRAPS FAIL: ' + fail.join(' | '));
  process.exit(1);
}
console.log(`MODELS & TRAPS PASS: ${checks} assertions · 8 STL (${totalTris} tris) · ${doaFiles.length} DOA · 32 3D models · 32 3D traps (16H/16P) · 64 Chronicle seals (v2.00)`);
