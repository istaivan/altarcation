import { selfCheck } from '../live/src/reel.js';
const f = selfCheck();
if (f.length) { console.log(f.join('\n')); process.exit(1); }
console.log('REEL OK');
