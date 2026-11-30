// ALTARCATION — the Salamis abacus. (c) 2026 Douglas P. Stoothoff.
// AssemblyScript's job: HUD rows, small typed integer math that a jam runner can actually read.
// The score shown as beads on rods (no digits on the glass): rod k counts 10^k; its beads are the digit there.
// JS twin: live/src/twins.js abacusRods. Boot gate: exact equality on 0, 7, 404, 123456, 9999999.
export function abacus_rod(score: i32, k: i32): i32 {
  let s: i32 = score < 0 ? 0 : score;
  for (let i: i32 = 0; i < k; i++) s = s / 10;
  return s % 10;
}

// A tap is the old sling. A held whirl hits harder. Below a twitch, the blow is the base.
export function charge_scale(power: f64): f64 {
  let p: f64 = power < 0 ? 0 : (power > 1 ? 1 : power);
  if (p < 0.12) return 1;
  return 1 + p * 0.9;
}

// Which frame of a cycling picture is showing. Water uses this.
export function cycle_index(t: f64, period: f64, n: i32): i32 {
  if (period <= 0 || n <= 0) return 0;
  let x: f64 = t % period;
  x = (x + period) % period;
  let i: i32 = i32(Math.floor(x / period * f64(n))) % n;
  if (i < 0) i += n;
  return i;
}
