// ALTARCATION — marble chips and dust, struct-of-arrays. (c) 2026 Douglas P. Stoothoff.
//
// Odin's job: #soa as a LANGUAGE TYPE. Six hundred chips are one #soa array: each field (px, py, pz, vx, vy, vz,
// life) is its own contiguous [600]f32, so one pass over a field streams through memory. The host writes new
// chips into the field arrays (chips_base + field * 600 * 4) and calls chips_step once a frame.
// JS twin: live/src/twins.js stepChips (gate tolerance 1e-4: the twin computes in f64 and stores f32).
package chips

NP :: 600

Chip :: struct {
	px, py, pz, vx, vy, vz, life: f32,
}

chips: #soa[NP]Chip

@(export)
chips_base :: proc "c" () -> rawptr {
	return &chips
}

@(export)
chips_step :: proc "c" (n: i32, dt: f32) -> i32 {
	alive: i32 = 0
	for i in 0 ..< int(min(n, NP)) {
		c := &chips[i]
		if c.life <= 0 {continue}
		c.vy -= 9.8 * dt
		c.px += c.vx * dt
		c.py += c.vy * dt
		c.pz += c.vz * dt
		if c.py < 0.02 {
			c.py = 0.02
			c.vy *= -0.3
			c.vx *= 0.6
			c.vz *= 0.6
		}
		c.life -= dt
		alive += 1
	}
	return alive
}
