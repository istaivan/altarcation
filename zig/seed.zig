// seed.zig — the seed stream for ALTARCATION (mulberry32). Every world, puzzle and trap placement draws
// from it. Zig's job: exact wrapping integer arithmetic (+%, *%) with no surprises, in a tiny module.
// Twin: live/src/twins.js makeRng (Math.imul). Boot parity: 2000 values must match.
var state: u32 = 404;

export fn seed_set(s: u32) void {
    state = s;
}

export fn seed_next() u32 {
    state +%= 0x6D2B79F5;
    var t: u32 = state;
    t = (t ^ (t >> 15)) *% (t | 1);
    t ^= t +% ((t ^ (t >> 7)) *% (t | 61));
    return t ^ (t >> 14);
}
