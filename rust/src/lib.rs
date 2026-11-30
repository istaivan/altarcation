//! ALTARCATION — Doric column geometry from the excavation measurements (Curtius & Adler; Dinsmoor).
//! (c) 2026 Douglas P. Stoothoff.
//!
//! Rust's job: deterministic GEOMETRY. The radius of a fluted Doric shaft at height `h` and angle `angle`:
//! straight taper from the lower to the upper diameter, the entasis swell, and the 20 arrises of the flutes.
//! Every column in the eighteen works is lathed from this profile. JS twin: live/src/twins.js columnRadius;
//! the boot gate compares 200 samples (tolerance 1e-9: Rust's libm and V8 may differ in the last ulp).

const HEIGHT: f64 = 10.43;
const R_BOTTOM: f64 = 1.105;
const R_TOP: f64 = 0.86;
const ENTASIS: f64 = 0.018;
const FLUTES: f64 = 20.0;

#[no_mangle]
pub extern "C" fn column_radius(h: f64, angle: f64) -> f64 {
    let t = (h / HEIGHT).max(0.0).min(1.0);
    let straight = R_BOTTOM + (R_TOP - R_BOTTOM) * t;
    let swell = ENTASIS * (std::f64::consts::PI * (t * 1.15).min(1.0)).sin();
    let flute = 1.0 - 0.035 * (angle * FLUTES / 2.0).cos().abs().powf(0.6);
    (straight + swell) * flute
}

/// The sun rite: the player is facing the mark, and (on the hard one) looking a little upward.
#[no_mangle]
pub extern "C" fn helios_hit(yaw: f64, pitch: f64, target_yaw: f64, easy: i32) -> i32 {
    let d = yaw - target_yaw;
    let ad = d.sin().atan2(d.cos());
    let yaw_ok = if easy != 0 { ad.abs() < 0.7 } else { ad.abs() < 0.22 };
    let pitch_ok = if easy != 0 { pitch.abs() < 0.5 } else { pitch > 0.05 && pitch < 0.4 };
    if yaw_ok && pitch_ok { 1 } else { 0 }
}

/// The turning head: the player stands inside the gaze wedge.
#[no_mangle]
pub extern "C" fn gaze_hit(px: f64, py: f64, wx: f64, wy: f64, face: f64, dist_max: f64, half_arc: f64) -> i32 {
    let dx = px - wx;
    let dy = py - wy;
    let d = dx.hypot(dy);
    if d > dist_max || d < 0.35 { return 0; }
    let ang = dy.atan2(dx);
    let delta = ang - face;
    let ad = delta.sin().atan2(delta.cos());
    if ad.abs() < half_arc { 1 } else { 0 }
}

/// v2.00 3D architectural arch/stupa dome profile: elliptical rise for triumphal arches, fogous, and reliquary domes.
#[no_mangle]
pub extern "C" fn arch_profile(u: f64, span: f64, rise: f64) -> f64 {
    if !(span > 0.0) || !(rise > 0.0) { return 0.0; }
    let t = (u / (span * 0.5)).max(-1.0).min(1.0);
    let r2 = 1.0 - t * t;
    if r2 <= 0.0 { 0.0 } else { rise * r2.sqrt() }
}
