/* altar_kernel.c — ALTARCATION's grid kernel. (c) 2026 Douglas P. Stoothoff.
 *
 * ONE FILE, EVERY TARGET (NATIVE_WASM_3D_PLAYBOOK, the shared kernel):
 *   clang --target=wasm32 -nostdlib        -> live/polyitch/pkg-clang/altar_kernel.wasm (the page)
 *   #include'd by ue5/Source/Altarcation    -> compiled by MSVC through UBT (the Unreal module)
 *   gcc -DAK_SELFTEST                      -> the parity battery (tools/parity.mjs compares the twin)
 * The JS twin is live/src/twins.js makeKernel(); the two must agree to the last bit (boot parity gate).
 *
 * Jobs (the numbers the game is judged on): the DDA ray through the tile grid (hitscan, sight lines),
 * the circle-vs-grid slide that moves every body, and the damage arithmetic. Freestanding: no libc,
 * no libm. Only + - * / compare and floor are used, in the same order as the twin.
 */
#define AK_MAX 352   /* v1.50: the Oikoumene, a 352 x 352 world (was 256; 180 in v0.80; 128 before) */

static unsigned char ak_grid[AK_MAX * AK_MAX];
static double ak_res[2];
static int ak_w = 0, ak_h = 0, ak_last = -1;

#if defined(__wasm__)
#define AK_EXPORT(name) __attribute__((export_name(#name)))
#else
#define AK_EXPORT(name)
#endif

static double ak_floor(double v) {
  long long i = (long long)v;
  double d = (double)i;
  return (d > v) ? d - 1.0 : d;
}
static double ak_abs(double v) { return v < 0 ? -v : v; }

static int ak_solid(int x, int y) {
  if (x < 0 || y < 0 || x >= ak_w || y >= ak_h) return 1;
  return ak_grid[y * AK_MAX + x] != 0 ? 1 : 0;
}

AK_EXPORT(ak_cells) unsigned char *ak_cells(void) { return ak_grid; }
AK_EXPORT(ak_out) double *ak_out(void) { return ak_res; }
AK_EXPORT(ak_set_size) void ak_set_size(int w, int h) { ak_w = w; ak_h = h; }
AK_EXPORT(ak_last_cell) int ak_last_cell(void) { return ak_last; }

/* distance along the unit direction (dx,dy) from (x,y) to the first solid cell, or maxd */
AK_EXPORT(ak_ray) double ak_ray(double x, double y, double dx, double dy, double maxd) {
  int mx = (int)ak_floor(x), my = (int)ak_floor(y);
  double ddx = dx == 0 ? 1e30 : ak_abs(1.0 / dx), ddy = dy == 0 ? 1e30 : ak_abs(1.0 / dy);
  int sx = dx < 0 ? -1 : 1, sy = dy < 0 ? -1 : 1;
  double tx = dx < 0 ? (x - mx) * ddx : (mx + 1 - x) * ddx;
  double ty = dy < 0 ? (y - my) * ddy : (my + 1 - y) * ddy;
  double t = 0;
  ak_last = -1;
  for (int i = 0; i < 512; i++) {
    if (tx < ty) { t = tx; tx += ddx; mx += sx; } else { t = ty; ty += ddy; my += sy; }
    if (t > maxd) return maxd;
    if (ak_solid(mx, my)) {
      ak_last = (mx >= 0 && my >= 0 && mx < ak_w && my < ak_h) ? my * AK_MAX + mx : -1;
      return t;
    }
  }
  return maxd;
}

/* slide a circle of radius r from (x,y) by (dx,dy), axis-separated (Wolfenstein); result in ak_out() */
AK_EXPORT(ak_move) void ak_move(double x, double y, double dx, double dy, double r) {
  double nx = x + dx;
  double ex = nx + (dx > 0 ? r : -r);
  if (ak_solid((int)ak_floor(ex), (int)ak_floor(y - r * 0.7)) || ak_solid((int)ak_floor(ex), (int)ak_floor(y + r * 0.7))) nx = x;
  double ny = y + dy;
  double ey = ny + (dy > 0 ? r : -r);
  if (ak_solid((int)ak_floor(nx - r * 0.7), (int)ak_floor(ey)) || ak_solid((int)ak_floor(nx + r * 0.7), (int)ak_floor(ey))) ny = y;
  ak_res[0] = nx; ak_res[1] = ny;
}

/* integer damage: base scaled by distance falloff and the target's stoniness (armour 0..100) */
AK_EXPORT(ak_damage) int ak_damage(int base, int armor, double dist, int kind) {
  double fall = kind == 1 ? 1.0 : (1.0 - dist / 24.0);
  if (kind != 1 && fall < 0.35) fall = 0.35;
  double v = ak_floor(base * fall * (100 - armor) / 100.0 + 0.5);
  return v < 1 ? 1 : (int)v;
}

/* v2.00 CHOROS acoustic wall-occlusion count along segment (x0,y0)->(x1,y1): 0..8 distinct solid cells */
AK_EXPORT(ak_los_occlusion) int ak_los_occlusion(double x0, double y0, double x1, double y1) {
  int walls = 0, last_idx = -1;
  for (int i = 1; i <= 15; i++) {
    double t = (double)i / 16.0;
    int cx = (int)ak_floor(x0 + (x1 - x0) * t);
    int cy = (int)ak_floor(y0 + (y1 - y0) * t);
    int idx = cy * AK_MAX + cx;
    if (idx != last_idx) {
      last_idx = idx;
      if (ak_solid(cx, cy)) {
        walls++;
        if (walls >= 8) return 8;
      }
    }
  }
  return walls;
}

/* v2.00 3D trap proximity containment (squared radius check) */
AK_EXPORT(ak_trap_zone) int ak_trap_zone(double px, double py, double tx, double ty, double rad) {
  double dx = px - tx, dy = py - ty;
  return (dx * dx + dy * dy <= rad * rad) ? 1 : 0;
}

#ifdef AK_SELFTEST
#include <stdio.h>
int main(void) {
  ak_set_size(8, 8);
  for (int i = 0; i < 8; i++) { ak_grid[i] = 1; ak_grid[7 * AK_MAX + i] = 1; ak_grid[i * AK_MAX] = 1; ak_grid[i * AK_MAX + 7] = 1; }
  double d = ak_ray(4.5, 4.5, 1, 0, 50);
  printf("ray %.6f (expect 2.5)\n", d);
  ak_move(1.5, 4.5, -1, 0, 0.3);
  printf("move %.3f %.3f (expect 1.5 4.5)\n", ak_res[0], ak_res[1]);
  printf("damage %d (expect 9)\n", ak_damage(16, 25, 6.0, 0));
  return (d == 2.5 && ak_res[0] == 1.5) ? 0 : 1;
}
#endif
