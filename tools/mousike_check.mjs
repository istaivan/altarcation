// The music module's own check. live/src/mousike.js selfCheck is the contract.
import { selfCheck } from '../live/src/mousike.js';
const f = selfCheck();
if (f.length) { console.log(f.join('\n')); process.exit(1); }
console.log('MOUSIKE OK');
