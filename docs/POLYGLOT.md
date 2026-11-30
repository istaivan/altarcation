# ALTARCATION — every polyitch language, each on the job it is best at

Every module is optional: delete `live/polyitch/` and the game plays identically on `live/src/twins.js`. A
module goes LIVE only after its boot parity gate (`live/src/polyglot.js`) passes; it then installs its function
into `impl`, the twin registry the game calls (`impl.columnRadius`, `impl.behave`, ...). `tools/parity.mjs` runs
the same gates at scale. `live/polyitch/modules.json` (written by `tools/build_wasm.ps1`) lists what was built,
so the page never asks for a module that is absent (no 404s on itch).

v0.90 (2026-11-04): **twelve languages LIVE** (C# joined), PARITY OK, about 5.4 million checks.
v1.00 (2026-11-04): the same twelve. C++ also owns the klepsydra's remaining fraction and the falling trap wall (`traps.wasm` 7.1 KB).

The sweep after v1.15, shipped as v1.20, did not add a language. Each one already had a job. The new depth (the coast, the diskos, the one mouth, the sun, the turning head, the Knossos floor, the sling's whirl, the cycling water) went to the language that already did that kind of work. The JS twin remains the game if the module is absent. What stayed in JS, and why, is under the table.

| Language | Source | Job (why this language) | Module | Gate |
|---|---|---|---|---|
| C (clang → Wasm; MSVC via UBT) | `c/altar_kernel.c` | the grid kernel: DDA rays, circle-vs-grid slides, damage. The diskos asks this ray whether marble is in the way. The file's ABI is unchanged | `pkg-clang/altar_kernel.wasm` 1.7 KB | kernelGate |
| Zig | `zig/seed.zig` | the seed stream (mulberry32). The world, and every rite laid on that world, still comes out of this stream | `pkg-zig/seed.wasm` 0.2 KB | rngGate |
| WAT (by hand) | `kernels/lyre.wat` | the Lyre-String Pluck under the copyright line; f32 ops in the twin's exact order | `pkg-wat/lyre.wasm` 0.4 KB | lyreGate |
| Rust | `rust/src/lib.rs` | Doric column radius, and the two aims: the sun rite (`helios_hit`) and the turning head (`gaze_hit`) | `pkg-rust/columns.wasm` | 1e-9, then exact on the aims |
| AssemblyScript | `assembly/index.ts` | the Salamis abacus; the sling's whirl (`charge_scale`); which band of the cycling water is showing (`cycle_index`) | `pkg-as/abacus.wasm` | exact |
| Go (TinyGo, wasm-unknown) | `go/main.go` | which line, and whether the mouth may say it (`mouth_admit`: a lesson waits, a knock may sit under it, a new hero replaces the old name) | `pkg-go/planner.wasm` | 2000 planner cases, every admit flag |
| D (ldc2 -betterC, CTFE) | `d/popup.d` | the pop-up fold curve, baked at COMPILE time into a 64-entry table | `pkg-d/popup.wasm` 1.9 KB | 1e-6 (worst 0) |
| Grain | `grain/behave.gr` | the creature machine, and the Knossos floor (`tile_step`: this tile, and on the hard floor the next, with no wrap) | `pkg-grain/behave.wasm` | exact, both |
| Odin (#soa) | `odin/chips.odin` | marble chips. A diskos that glances throws a handful of them | `pkg-odin/chips.wasm` 0.6 KB | 1e-3 (drift 6.4e-6) |
| C++ (emcc STANDALONE_WASM) | `cpp/traps.cpp` | the capital, the drum, the klepsydra, the trap wall, the diskos glance (`diskos_bounce`), the hoplite's coast (`hoplite_slide`) | `pkg-cpp/traps.wasm` | 1e-12 / 1e-9 |
| Malbolge | `malbolge/oracle.mb` on `malbolge/vm.c` | the oracle at the ash altar. Its whole output is still 404, which seeds the attract after a match. One program | `pkg-malbolge/vm.wasm` 4.8 KB + `oracle.mb` | output == `ORACLE` |
| C# (.NET browser-wasm, [JSExport]) | `csharp/Bestiary.cs` | the bestiary register. The same schema still covers rings 0–8, so the later creatures did not need a second catalog | `pkg-csharp/` 4.3 MB (the runtime + 7 KB of ours) | every register row + 3000 random; parity 1,000,000 |
| Python (Pyodide) | opt-in only | not shipped (offline Pyodide is megabytes; never blocks boot) | — | — |

## Left in JS on this sweep

- The lamp indoors, the hurt shear, and the list of which voice lines are lessons (`lineClass`, `LIFE_EVENTS`). The lamp and the shear are a handful of constants. The lesson list is a catalog of names the mouth policy reads before it asks Go.
- The Copper Complaint's stage machine. It moves meshes, scores, and voice lines together. Grain already owns the two pure machines (a creature, a floor). Pulling the letter's errand out would split one quest across a module and the scene.
- The C kernel's ABI. The diskos uses the ray it already exports. A new integer did not need a second C file.
- Malbolge. A second program would be a second oracle, and the attract already has one.
- D. The fold table is the compile-time job. The hurt shear is one sine the camera already applies, and a second table would not change the wobble the player sees.

## How each one is built (the snags, so the next sitting does not relearn them)

- **Rust:** `cargo build --target wasm32-unknown-unknown --release`, `#[no_mangle] extern "C"`, no wasm-bindgen.
- **AssemblyScript:** `npx --no-install asc assembly/index.ts --runtime stub -O3`: the stub runtime keeps it to bytes.
- **TinyGo:** `-target=wasm-unknown` (not `wasm`/`wasi`): no WASI imports, so the page needs no shim. The planner
  writes into a fixed buffer (`plan_buf`) the page fills before `plan_line`.
- **D:** `ldc2 -mtriple=wasm32-unknown-unknown-wasm -betterC`; the 64-entry table is an `enum` computed by CTFE, so
  the module ships numbers, not maths. `exp`/`cos` are written as series because Phobos is not available in betterC.
- **Grain:** an absolute `-o` path containing spaces writes NOTHING (no error). Compile in place, then
  `wasm-opt -Oz` with the feature flags (212 KB → 34 KB), then move. Grain integers are tagged: `(n << 1) | 1`.
  The module needs a real WASI `fd_write` that reports the bytes written, and `_start` must run before any export.
- **Odin:** `-target:freestanding_wasm32 -no-entry-point`. The page copies the seven SoA arrays into
  `chips_base()` and calls `chips_step`; parity compares positions after many steps (f32, so a tolerance).
- **C++:** emcc with `-sSTANDALONE_WASM --no-entry`; its environment must be set up (emsdk_env) in the same process.
  v1.00 exports `_klepsydra_left` and `_wall_drop` beside the capital and the drum. Rebuild `traps.wasm` alone when only
  this file changes; a wasm that lacks the new names makes the whole cpp gate return null and the twins stay installed.
- **Malbolge:** the VM is C (clang → Wasm). The program is GENERATED by `tools/gen_malbolge.py` (a breadth-first
  search over the encryption cycle, cap 80 steps; a cap of 24 was too shallow) and verified by an independent
  Python VM before it is written. It prints `404` in 79 steps. The page loads `oracle.mb` into `mb_src_ptr`,
  calls `mb_load` then `mb_run(100000)`, and the output must equal the twin's `ORACLE`.
- **C# (v0.90):** a PRIVATE .NET 10 SDK in `D:\toolchains\dotnet` (Microsoft's signed `dotnet-install.ps1 -InstallDir`),
  its `wasm-tools` workload, CLI home and NuGet cache all on D: (`DOTNET_ROOT`, `DOTNET_CLI_HOME`, `NUGET_PACKAGES`,
  `DOTNET_MULTILEVEL_LOOKUP=0`); the system SDK on C: is never used. `WasmBuildNative` is false (the emscripten
  relink failed inside the SDK pack), so `InvariantGlobalization` cannot be a build property: `tools/csharp_itch.py`
  sets invariant globalization in the boot config embedded in `dotnet.js` instead and leaves the 4.5 MB of ICU data
  out. The runtime's files are named after assemblies (`System.Private.CoreLib.wasm`); each boot resource has a
  `virtualPath` (its identity inside the runtime) and a `name` (its URL), so the FILES are lowercased and only `name`
  is rewritten (itch's lowercase rule). The runtime boots in parallel with the art (about 300 ms) and is given 8 s;
  it never holds up the game. dotnet.js also runs under Node, so `tools/parity.mjs` checks a million rows.

Toolchains resident (TOOLCHAIN_REGISTRY): clang/wasm-ld, zig, wabt, emcc, tinygo, go, dotnet, cargo, node (asc),
wasm-opt, and on `D:\toolchains`: odin, ldc2-1.42.0, grain, dotnet (a private 10.0.403 SDK + wasm-tools).
