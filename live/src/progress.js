// A weighted meter for the boot bar. Each part reports 0..1. The glass shows the sum, never a numeral.
export function makeMeter(weights) {
  const v = {};
  for (const k of Object.keys(weights)) v[k] = 0;
  return {
    set(k, x) { if (k in v) v[k] = Math.max(0, Math.min(1, x)); },
    get() {
      let s = 0, w = 0;
      for (const k of Object.keys(weights)) { s += weights[k] * v[k]; w += weights[k]; }
      return w ? s / w : 0;
    },
  };
}

export function selfCheck() {
  const f = [];
  const m = makeMeter({ a: 1, b: 3 });
  if (m.get() !== 0) f.push('meter does not start empty');
  m.set('a', 1);
  if (Math.abs(m.get() - 0.25) > 1e-9) f.push('meter ignored a weight');
  m.set('b', 1);
  if (m.get() !== 1) f.push('meter did not fill');
  m.set('nope', 1);
  m.set('a', 9);
  if (m.get() !== 1) f.push('meter did not clamp');
  return f;
}
