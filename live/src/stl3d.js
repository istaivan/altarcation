// stl3d.js: Load-bearing polyasset ASCII STL -> Three.js BufferGeometry decoder.
// Reads ASCII STL 3D hero meshes stored under live/polyasset/models/*.stl (including PAX-banked members via
// assetBytes), with deterministic procedural fallback if a file is unavailable. Zero external loader needed.
import * as THREE from 'three';
import { assetBytes } from './asset_bank.js';
window.akMark && window.akMark('stl3d.js');

export const STL_MODELS = [
  'temple_altar_brazier',
  'pendulum_censer',
  'oracle_tripod',
  'minoan_horns',
  'lamassu_plinth',
  'prism_mirror',
  'gothic_runestone',
  'kizil_stupa',
];

const cache = new Map();
let loadedCount = 0;

/**
 * Parse an ASCII STL string into flat Float32Arrays { positions, normals, uvs, triangles }.
 * Pure function (safe to call in headless Node tests without Three.js).
 */
export function parseAsciiStl(text) {
  const pos = [];
  const nor = [];
  const uv = [];
  let nx = 0, ny = 1, nz = 0;
  const lines = String(text || '').split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;
    if (line.startsWith('facet normal')) {
      const parts = line.split(/\s+/);
      nx = parseFloat(parts[2]) || 0;
      ny = parseFloat(parts[3]) || 1;
      nz = parseFloat(parts[4]) || 0;
    } else if (line.startsWith('vertex')) {
      const parts = line.split(/\s+/);
      const x = parseFloat(parts[1]) || 0;
      const y = parseFloat(parts[2]) || 0;
      const z = parseFloat(parts[3]) || 0;
      pos.push(x, y, z);
      nor.push(nx, ny, nz);
      uv.push(x * 0.5 + 0.5, y * 0.5 + 0.5);
    }
  }
  const triCount = Math.floor(pos.length / 9);
  return {
    positions: new Float32Array(pos.slice(0, triCount * 9)),
    normals: new Float32Array(nor.slice(0, triCount * 9)),
    uvs: new Float32Array(uv.slice(0, triCount * 6)),
    triangles: triCount,
  };
}

/**
 * Preload all polyasset ASCII STL meshes into Three.js BufferGeometries.
 */
export async function loadStlModels(base = 'polyasset/models/') {
  loadedCount = 0;
  const dec = new TextDecoder('utf-8');
  await Promise.all(STL_MODELS.map(async (name) => {
    try {
      const bytes = await assetBytes(base + name + '.stl');
      if (!bytes || !bytes.byteLength) return;
      const parsed = parseAsciiStl(dec.decode(bytes));
      if (parsed.triangles < 4) return;
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(parsed.positions, 3));
      geo.setAttribute('normal', new THREE.BufferAttribute(parsed.normals, 3));
      geo.setAttribute('uv', new THREE.BufferAttribute(parsed.uvs, 2));
      geo.computeBoundingSphere();
      cache.set(name, geo);
      loadedCount++;
    } catch (e) {
      /* fail-soft: procedural twin builds the shape */
    }
  }));
  window.akMark && window.akMark(`stl3d loaded ${loadedCount}/${STL_MODELS.length}`);
  return loadedCount;
}

export function getStlGeometry(name) {
  return cache.get(name) || null;
}

export function stlStats() {
  return { loaded: loadedCount, total: STL_MODELS.length, names: [...cache.keys()] };
}

export function stlSelfCheck() {
  const sample = `solid test
  facet normal 0 1 0
    outer loop
      vertex 0 0 0
      vertex 1 0 0
      vertex 0 0 1
    endloop
  endfacet
endsolid test`;
  const p = parseAsciiStl(sample);
  const f = [];
  if (p.triangles !== 1) f.push('stl3d: expected 1 triangle, got ' + p.triangles);
  if (p.positions.length !== 9 || p.normals.length !== 9 || p.uvs.length !== 6) f.push('stl3d: buffer lengths wrong');
  return f;
}
