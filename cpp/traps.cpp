// ALTARCATION — Wile E. Coyote ballistics. (c) 2026 Douglas P. Stoothoff.
//
// C++'s job (emcc): the same KIND of math the UE5 C++ module does: a dropped Doric capital's fall time, a released
// column drum rolling down a slope with friction (the Göbekli pillar, the Babylon brick avalanche). JS twins:
// live/src/twins.js fallTime, drumRoll (gate tolerance 1e-9: emscripten's libm and V8 may differ in the last ulp).
#include <cmath>
#include <emscripten/emscripten.h>

static double drum_[2];
static double motion_[2];

extern "C" {

EMSCRIPTEN_KEEPALIVE double fall_time(double h, double g) { return std::sqrt(2.0 * h / g); }

EMSCRIPTEN_KEEPALIVE double *drum_out() { return drum_; }

EMSCRIPTEN_KEEPALIVE void drum_roll(double x, double v, double slope, double friction, double dt) {
  const double s = (v != 0.0) ? (v > 0.0 ? 1.0 : -1.0) : 1.0;   // Math.sign(v || 1)
  const double a = 9.81 * std::sin(slope) - friction * s * 9.81 * std::cos(slope);
  const double nv = std::fmax(0.0, v + a * dt);
  drum_[0] = x + nv * dt;
  drum_[1] = nv;
}

// The klepsydra (the law-court water clock): fraction of water still in the jar, 1 at the start, 0 when the hearing ends.
EMSCRIPTEN_KEEPALIVE double klepsydra_left(double elapsed, double duration) {
  if (!(duration > 0.0)) return 0.0;
  const double f = 1.0 - elapsed / duration;
  if (f < 0.0) return 0.0;
  if (f > 1.0) return 1.0;
  return f;
}

// A trap wall's drop, in metres downward. Constant gravity, and it stops when it meets the floor.
EMSCRIPTEN_KEEPALIVE double wall_drop(double elapsed, double height, double g) {
  if (!(height > 0.0) || !(g > 0.0) || !(elapsed > 0.0)) return 0.0;
  const double dist = 0.5 * g * elapsed * elapsed;
  return dist < height ? dist : height;
}

// The diskos glancing off marble, and the hoplite's coast. Written into motion_out, read at once.
EMSCRIPTEN_KEEPALIVE double *motion_out() { return motion_; }

EMSCRIPTEN_KEEPALIVE void diskos_bounce(double vx, double vy, double nx, double ny) {
  double m = std::hypot(nx, ny);
  if (!(m > 0.0)) m = 1.0;
  nx /= m; ny /= m;
  const double dot = vx * nx + vy * ny;
  motion_[0] = vx - 2.0 * dot * nx;
  motion_[1] = vy - 2.0 * dot * ny;
}

EMSCRIPTEN_KEEPALIVE void hoplite_slide(double vx, double vy, double wx, double wy, double dt, int sprint) {
  const double accel = sprint ? 8.5 : 15.0;
  const double drag = sprint ? 1.5 : 5.5;
  double nx, ny;
  if (wx == 0.0 && wy == 0.0) {
    const double d = std::fmax(0.0, 1.0 - drag * dt);
    nx = vx * d; ny = vy * d;
    if (std::hypot(nx, ny) < 0.08) { nx = 0.0; ny = 0.0; }
  } else {
    const double k = std::fmin(1.0, accel * dt);
    nx = vx + (wx - vx) * k;
    ny = vy + (wy - vy) * k;
  }
  motion_[0] = nx; motion_[1] = ny;
}

// v2.00 32-trap 3D mechanical physics: swinging pendulum censer, saw-rotor sweep, torsion spring impulse, solar prism beam.
EMSCRIPTEN_KEEPALIVE double pendulum_angle(double t, double freq, double amp, double phase) {
  return amp * std::sin(t * freq + phase);
}

EMSCRIPTEN_KEEPALIVE double saw_sweep(double t, double period, double span) {
  if (!(period > 0.0)) return 0.0;
  double u = std::fmod(t, period) / period;
  if (u < 0.0) u += 1.0;
  double tri = (u < 0.5) ? (u * 4.0 - 1.0) : (3.0 - u * 4.0);
  return tri * span;
}

EMSCRIPTEN_KEEPALIVE double spring_launch(double mass, double k, double compression) {
  if (!(mass > 0.0) || !(k > 0.0) || !(compression > 0.0)) return 0.0;
  double v = std::sqrt(k / mass) * compression;
  return v > 18.0 ? 18.0 : v;
}

EMSCRIPTEN_KEEPALIVE double beam_sweep(double t, double speed, double phase) {
  const double tau = 6.283185307179586;
  double a = std::fmod(t * speed + phase, tau);
  if (a < 0.0) a += tau;
  return a;
}

}  // extern "C"
