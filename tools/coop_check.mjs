import { selfCheck } from '../live/src/coop.js';
const f = selfCheck();
if (f.length) { console.log(f.join('\n')); process.exit(1); }
console.log('COOP OK');
