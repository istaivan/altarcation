import { selfCheck, COUSINS, COURT } from '../live/src/gothic.js';
import { makeWorld, K } from '../live/src/world.js';
const f = selfCheck();
const w = makeWorld(404);
for (const c of COUSINS) {
  const x = Math.floor(c.x), y = Math.floor(c.y);
  const i = w.at(x, y);
  if (w.kind[i] !== K.FLOOR || !w.reach[i]) f.push('gothic: ' + c.id + ' is not on reached floor');
}
const hall = w.at(COURT.hx0, COURT.hy0);
if (w.kind[hall] !== K.FLOOR || !w.reach[hall]) f.push('gothic: the court hall is sealed');
if (f.length) { console.log(f.join('\n')); process.exit(1); }
console.log('GOTHIC OK');
