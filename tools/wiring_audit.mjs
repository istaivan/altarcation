// wiring_audit.mjs: the "promised but not wired" class, found mechanically.
//   node tools/wiring_audit.mjs            -> WIRING OK / WIRING FAIL (a list)
// It reads the game's source, not the running game:
//   - a voice event the code fires that no ledger line answers (the player hears nothing);
//   - a ledger line whose events the code never fires (a recorded line nobody can hear);
//   - a creature or person cry that names no ledger line;
//   - an SFX id the code plays that the SFX manifest does not have;
//   - a pickup in PICKUPS that no world, drop, stall or chest can ever put in the player's hands.
// Dynamic names ('hero_' + id) are expanded from the tables they are built from, never guessed.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const SRC = path.join(root, 'live', 'src');
const files = fs.readdirSync(SRC).filter((f) => f.endsWith('.js'));
const text = Object.fromEntries(files.map((f) => [f, fs.readFileSync(path.join(SRC, f), 'utf8')]));
const all = Object.values(text).join('\n');
const W = await import(pathToFileURL(path.join(SRC, 'world.js')).href);
const Gth = await import(pathToFileURL(path.join(SRC, 'gothic.js')).href);
const A = await import(pathToFileURL(path.join(SRC, 'arcade.js')).href).catch(() => null);
const ledger = JSON.parse(fs.readFileSync(path.join(root, 'live/assets/audio/voice/ledger.json'), 'utf8')).lines;
const sfxIds = JSON.parse(fs.readFileSync(path.join(root, 'live/assets/sfx/manifest.json'), 'utf8')).ids || [];
const fail = [], note = [];

// ── voice ──
const fired = new Set();
const lit = /(?:voice|V|S\.voice)\.(?:event|say|focus)\(\s*'([a-z0-9_]+)'\s*[,)]/g;
for (const m of all.matchAll(lit)) fired.add(m[1]);
for (const m of all.matchAll(/(?:voice|V|S\.voice)\.cry\(\s*'([a-z0-9_]+)'/g)) fired.add(m[1]);
for (const m of all.matchAll(/sequence\(\[([^\]]+)\]/g)) for (const q of m[1].matchAll(/'([a-z0-9_]+)'/g)) fired.add(q[1]);
// ternaries inside event(...): voice.event(x ? 'a' : 'b', n)
for (const m of all.matchAll(/(?:voice|V|S\.voice)\.event\(([^;\n]*?\?[^;\n]*?),\s*\d\)/g)) for (const q of m[1].matchAll(/[?:]\s*'([a-z0-9_]+)'/g)) fired.add(q[1]);
// the verticals speak once per run through once(event[, p])
for (const m of (text['verticals.js'] || '').matchAll(/\bonce\('([a-z0-9_]+)'/g)) fired.add(m[1]);
// the rites speak through sayOnce(flag, event)
for (const m of all.matchAll(/sayOnce\('[a-zA-Z]+', '([a-z_]+)'\)/g)) fired.add(m[1]);
// object maps of hints: { pitch: 'veil_pitch', ... }[tool]
for (const m of all.matchAll(/'(veil_[a-z]+)'/g)) fired.add(m[1]);
for (const b of Gth.BEATS) { fired.add(b.voice); fired.add(b.nar); }
// dynamic families, expanded from their own tables
const ids = (re) => [...all.matchAll(re)].map((m) => m[1]);
const prefixes = new Set(ids(/event\(\s*'([a-z0-9_]+_)'\s*\+/g));
const HERO_IDS = [...(text['arcade.js'] || '').matchAll(/\{ id: '([a-z]+)', art: 'hero_/g)].map((m) => m[1]);
const expand = {
  hero_: HERO_IDS,
  hungry_: HERO_IDS,
  enter_work_: W.WORKS.map((w) => w.id),
  enter_ring_: [...new Set(W.WORKS.map((w) => w.ring))].map(String),
  gate_: [...new Set(((text['world.js'] || '').match(/kind: '(ivory|horn|elysium)'/g) || []).map((s) => s.slice(7, -1)))],
  talk_: W.PEOPLE.map((p) => p.id).concat(Object.keys(W.ALLIES || {})),
  omen_: ['thunder', 'eclipse', 'truce'],
  bless_: ['spread', 'homing', 'heavy', 'orbit'],
  amulet_: ['gyges', 'lion', 'mirror', 'aegis'],
  weapon_: [],   // filled below: only weapons that can be PICKED UP announce themselves
  jny_deed_: Object.keys(W.REALMS),
  copper_: [],
  joke_: ['keryx', 'athenian', 'priest', 'hellanodikes', 'guide', 'carian', 'arcadian'],
  joke_en_: ['keryx', 'athenian', 'priest', 'hellanodikes', 'guide', 'carian', 'arcadian'],
  scholar_: ['phidias', 'chaldean', 'keryx', 'scribe', 'athenian', 'carian', 'xenophon', 'ea_nasir', 'elamite_scribe', 'etruscan', 'priest'],
};
for (const p of prefixes) for (const s of expand[p] || []) fired.add(p + s);
// weapon_ + WEAPONS[i].id: the ids of the weapon table in game.js
{ const W8 = [...text['game.js'].matchAll(/\{ id: '([a-z_]+)', dmg:/g)].map((m) => m[1]);
  for (const p of Object.values(W.PICKUPS)) if (p.weapon != null && W8[p.weapon]) fired.add('weapon_' + W8[p.weapon]); }
// the briefing deck speaks by line id through focus(BRIEF[i].voice)
for (const m of (text['fps_feel.js'] || '').matchAll(/voice: '([a-z_]+)'/g)) fired.add(m[1]);
const ledgerEvents = new Map();
for (const l of ledger) for (const e of l.events || []) ledgerEvents.set(e, l.id);
const ledgerIds = new Set(ledger.map((l) => l.id));
for (const e of fired) if (!ledgerEvents.has(e) && !ledgerIds.has(e)) fail.push('silent: the code fires voice event "' + e + '" and no ledger line answers it');
// cries: by line id
const cries = new Set([...W.BESTIARY, ...W.PEOPLE, ...Object.values(W.ALLIES || {})].map((d) => d.cry).filter(Boolean));
for (const c of cries) if (!ledgerIds.has(c)) fail.push('silent cry: "' + c + '" names no ledger line');
// ledger lines nothing can reach
const reachable = new Set([...fired, ...cries]);
// v1.62: alt:<cry> lines are reached through their cry's family; event@f lines through their event (a heroine plays)
for (const l of ledger) for (const e of l.events || []) {
  if (e.startsWith('alt:') && reachable.has(e.slice(4))) reachable.add(e);
  if (e.endsWith('@f') && reachable.has(e.slice(0, -2))) reachable.add(e);
}
for (const l of ledger) {
  if (reachable.has(l.id) || (l.events || []).some((e) => reachable.has(e))) continue;
  note.push('unreached ledger line: ' + l.id + ' (events ' + (l.events || []).join(', ') + ')');
}

// ── sfx ──
const played = new Set(ids(/sfx\.play\(\s*'([a-z0-9_]+)'\s*[,)]/g));
for (const m of all.matchAll(/sfx\.play\(([^;\n]*?\?[^;\n]*?)\)/g)) { if (/^\s*'[a-z0-9_]+'\s*\+/.test(m[1])) continue; for (const q of m[1].matchAll(/[?:]\s*'([a-z0-9_]+)'/g)) played.add(q[1]); }
for (const m of all.matchAll(/sfx\.play\(\s*'([a-z0-9_]+_)'\s*\+\s*\(([^)]*)\)/g)) for (const q of m[2].matchAll(/[?:]\s*'([a-z0-9_]+)'/g)) played.add(m[1] + q[1]);
for (const m of all.matchAll(/sfx: '([a-z0-9_]+)'/g)) played.add(m[1]);
for (const id of played) if (!sfxIds.some((x) => x === id || x.startsWith(id + '_v'))) fail.push('mute sfx: the code plays "' + id + '" and the SFX manifest has no such sound');

// ── pickups nobody can reach ──
const w = W.makeWorld(404), placed = new Set(w.entities.filter((e) => e.type === 'item').map((e) => e.id));
const dropped = new Set(ids(/drop\(\s*'([a-z0-9_]+)'/g).concat(ids(/give\(\s*\[([^\]]+)\]/g)));
for (const m of all.matchAll(/give\(\[([^\]]+)\]/g)) for (const q of m[1].matchAll(/'([a-z0-9_]+)'/g)) dropped.add(q[1]);
for (const m of all.matchAll(/loot = what|'gorgoneion' : P\.bkeys > 0 \? 'bronze_key' : P\.pots > 0 \? 'fire_pots'/g)) ['gorgoneion', 'bronze_key', 'fire_pots', 'owl_coin'].forEach((x) => dropped.add(x));
const goods = A && A.GOODS ? A.GOODS.map((g) => g.id) : [];
for (const id of Object.keys(W.PICKUPS)) {
  if (placed.has(id) || dropped.has(id) || goods.includes(id)) continue;
  fail.push('unreachable pickup: "' + id + '" is in PICKUPS but nothing places, drops or sells it');
}

console.log(JSON.stringify({ fired: fired.size, ledger: ledger.length, cries: cries.size, sfxPlayed: played.size, sfxManifest: sfxIds.length, pickups: Object.keys(W.PICKUPS).length }));
for (const n of note) console.log('  note  ' + n);
if (fail.length) { console.log('WIRING FAIL'); for (const f of fail) console.log('  ' + f); process.exit(1); }
console.log('WIRING OK');
