# Compile every extra language that is installed (TOOLCHAIN_REGISTRY.md has the paths). A missing compiler
# skips that module; its JS twin still plays. A compiler that RUNS and FAILS stops the build: stale output
# is never passed off as a successful build. (Pattern: Damnatio Memoriae tools/build_wasm.ps1.)
#   powershell -ExecutionPolicy Bypass -File tools/build_wasm.ps1
$ErrorActionPreference = 'Continue'
$root = Split-Path -Parent $PSScriptRoot
$out  = Join-Path $root 'live\polyitch'
$tc   = 'D:\toolchains'
$stage = Join-Path $root 'tools\_stage'
$env:ZIG_GLOBAL_CACHE_DIR = Join-Path $stage 'zig-cache'
New-Item -ItemType Directory -Force $env:ZIG_GLOBAL_CACHE_DIR | Out-Null
function Ensure($d) { if (-not (Test-Path $d)) { New-Item -ItemType Directory -Force -Path $d | Out-Null } }
function Size($p) { if (Test-Path $p) { '{0:N1} KB' -f ((Get-Item $p).Length / 1KB) } else { 'missing' } }
function Note($lang, $ok, $detail) { $m = if ($ok) { 'BUILT ' } else { 'skip  ' }; Write-Host ("  {0} {1,-10} {2}" -f $m, $lang, $detail) }

Write-Host 'POLYITCH BUILD -- ALTARCATION'
Write-Host ('=' * 64)

# C: the grid kernel (c/altar_kernel.c), the same file UBT compiles into ue5/
$clang = 'C:\Program Files\LLVM\bin\clang.exe'
if (Test-Path $clang) {
  $d = Join-Path $out 'pkg-clang'; Ensure $d
  $o = Join-Path $d 'altar_kernel.wasm'
  & $clang '--target=wasm32' '-O2' '-nostdlib' '-ffreestanding' '-std=c11' '-Wall' '-Werror' '-fno-builtin' '-Wl,--no-entry' '-Wl,--export-dynamic' '-o' $o (Join-Path $root 'c\altar_kernel.c')
  if ($LASTEXITCODE -ne 0) { throw 'clang failed; prior output is not a successful build' }
  Note 'C' $true ("altar_kernel.wasm  " + (Size $o))
} else { Note 'C' $false 'clang not found' }

# Zig: the seed stream (zig/seed.zig)
$zig = Join-Path $tc 'zig\zig.exe'
if (Test-Path $zig) {
  $d = Join-Path $out 'pkg-zig'; Ensure $d
  Push-Location $stage
  & $zig 'build-exe' (Join-Path $root 'zig\seed.zig') '-target' 'wasm32-freestanding' '-O' 'ReleaseSmall' '-fno-entry' '--export=seed_set' '--export=seed_next' '-femit-bin=seed.wasm'
  $code = $LASTEXITCODE
  Pop-Location
  if ($code -ne 0) { throw 'zig failed; prior output is not a successful build' }
  Move-Item -Force (Join-Path $stage 'seed.wasm') (Join-Path $d 'seed.wasm')
  Note 'Zig' $true ("seed.wasm  " + (Size (Join-Path $d 'seed.wasm')))
} else { Note 'Zig' $false 'zig not found' }

# WAT: the lyre string, by hand (kernels/lyre.wat)
$wat2wasm = Get-ChildItem -Path (Join-Path $tc 'wabt') -Recurse -Filter 'wat2wasm.exe' -ErrorAction SilentlyContinue | Select-Object -First 1
if ($wat2wasm) {
  $d = Join-Path $out 'pkg-wat'; Ensure $d
  $o = Join-Path $d 'lyre.wasm'
  & $wat2wasm.FullName (Join-Path $root 'kernels\lyre.wat') '-o' $o
  if ($LASTEXITCODE -ne 0) { throw 'wat2wasm failed; prior output is not a successful build' }
  Note 'WAT' $true ("lyre.wasm  " + (Size $o))
} else { Note 'WAT' $false 'wat2wasm not found' }

# ── v0.85: the other languages. Each deletes its old output FIRST, so a failure can never ship a stale module:
#    the module is simply absent from modules.json and its JS twin plays (and the failure is printed). ──
function Try-Build($lang, $outFile, [scriptblock]$body) {
  if (Test-Path $outFile) { Remove-Item -Force $outFile }
  Ensure (Split-Path -Parent $outFile)
  try { & $body } catch { Write-Host ("  FAILED {0,-10} {1}" -f $lang, $_.Exception.Message); return }
  if ((Test-Path $outFile) -and (Get-Item $outFile).Length -gt 0) { Note $lang $true ((Split-Path -Leaf $outFile) + '  ' + (Size $outFile)) }
  else { Write-Host ("  FAILED {0,-10} no output" -f $lang) }
}
# Rust: Doric column geometry (rust/)
$cargo = Join-Path $env:USERPROFILE '.cargo\bin\cargo.exe'
if (Test-Path $cargo) { Try-Build 'Rust' (Join-Path $out 'pkg-rust\columns.wasm') {
  Push-Location (Join-Path $root 'rust'); & $cargo build --release --quiet --target wasm32-unknown-unknown --target-dir (Join-Path $stage 'rust-target') 2>&1 | Out-Host; $c = $LASTEXITCODE; Pop-Location
  if ($c -ne 0) { throw "cargo exit $c" }
  Copy-Item -Force (Join-Path $stage 'rust-target\wasm32-unknown-unknown\release\altar_columns.wasm') (Join-Path $out 'pkg-rust\columns.wasm') } } else { Note 'Rust' $false 'cargo not found' }
# AssemblyScript: the Salamis abacus (assembly/index.ts)
Try-Build 'AS' (Join-Path $out 'pkg-as\abacus.wasm') {
  & npx --no-install asc (Join-Path $root 'assembly\index.ts') -o (Join-Path $out 'pkg-as\abacus.wasm') -O3 --runtime stub --noAssert 2>&1 | Out-Host
  if ($LASTEXITCODE -ne 0) { throw "asc exit $LASTEXITCODE" } }
# Go (TinyGo, wasm-unknown: no imports): the narrator's planner (go/main.go)
$tinygo = Join-Path $tc 'tinygo\bin\tinygo.exe'
if (Test-Path $tinygo) { Try-Build 'Go' (Join-Path $out 'pkg-go\planner.wasm') {
  $env:GOROOT = Join-Path $tc 'go'; $env:PATH = (Join-Path $tc 'go\bin') + ';' + $env:PATH; $env:GOCACHE = Join-Path $stage 'go-cache'
  Push-Location (Join-Path $root 'go'); & $tinygo build -o (Join-Path $out 'pkg-go\planner.wasm') -target=wasm-unknown -no-debug -opt=z main.go 2>&1 | Out-Host; $c = $LASTEXITCODE; Pop-Location
  if ($c -ne 0) { throw "tinygo exit $c" } } } else { Note 'Go' $false 'tinygo not found' }
# D (ldc2 -betterC, CTFE): the pop-up fold table (d/popup.d)
$ldc = Join-Path $tc 'ldc2-1.42.0-windows-x64\bin\ldc2.exe'
if (Test-Path $ldc) { Try-Build 'D' (Join-Path $out 'pkg-d\popup.wasm') {
  Push-Location $stage; & $ldc '-mtriple=wasm32-unknown-unknown-wasm' -betterC -O3 '-L--no-entry' '-L--export-dynamic' (Join-Path $root 'd\popup.d') ('-of=' + (Join-Path $out 'pkg-d\popup.wasm')) 2>&1 | Out-Host; $c = $LASTEXITCODE; Pop-Location
  if ($c -ne 0) { throw "ldc2 exit $c" } } } else { Note 'D' $false 'ldc2 not found' }
# Grain: creature behaviour, exhaustive ADT match (grain/behave.gr)
$grain = Join-Path $tc 'grain\bin\grain.exe'
if (Test-Path $grain) { Try-Build 'Grain' (Join-Path $out 'pkg-grain\behave.wasm') {
  # Grain writes NOTHING to an absolute -o path with spaces (2026-11-04): compile in place, then wasm-opt -Oz into live
  Push-Location (Join-Path $root 'grain'); & $grain compile behave.gr -o behave.wasm 2>&1 | Out-Host; $c = $LASTEXITCODE; Pop-Location
  if ($c -ne 0) { throw "grain exit $c" }
  $src = Join-Path $root 'grain\behave.wasm'
  $wopt = Get-ChildItem (Join-Path $tc 'binaryen') -Recurse -Filter wasm-opt.exe -ErrorAction SilentlyContinue | Select-Object -First 1
  if ($wopt -and (Test-Path $src)) { & $wopt.FullName $src -Oz --enable-tail-call --enable-bulk-memory --enable-multivalue --enable-sign-ext --enable-mutable-globals -o (Join-Path $out 'pkg-grain\behave.wasm') 2>&1 | Out-Host }
  if (-not (Test-Path (Join-Path $out 'pkg-grain\behave.wasm')) -and (Test-Path $src)) { Copy-Item $src (Join-Path $out 'pkg-grain\behave.wasm') }
  if (Test-Path $src) { Remove-Item $src } } } else { Note 'Grain' $false 'grain not found' }
# Odin (#soa): marble chips (odin/chips.odin)
$odin = Join-Path $tc 'odin\dist\odin.exe'
if (Test-Path $odin) { Try-Build 'Odin' (Join-Path $out 'pkg-odin\chips.wasm') {
  & $odin build (Join-Path $root 'odin') -target:freestanding_wasm32 -no-entry-point -o:speed ('-out:' + (Join-Path $out 'pkg-odin\chips.wasm')) 2>&1 | Out-Host
  if ($LASTEXITCODE -ne 0) { throw "odin exit $LASTEXITCODE" } } } else { Note 'Odin' $false 'odin not found' }
# C++ (emcc, standalone): Wile E. ballistics (cpp/traps.cpp)
$emsdk = Join-Path $tc 'emsdk'
$emcc = Join-Path $emsdk 'upstream\emscripten\emcc.exe'
if (-not (Test-Path $emcc)) { $emcc = Join-Path $emsdk 'upstream\emscripten\emcc.bat' }
if (Test-Path $emcc) { Try-Build 'C++' (Join-Path $out 'pkg-cpp\traps.wasm') {
  $env:EMSDK = $emsdk; $env:EM_CONFIG = Join-Path $emsdk '.emscripten'
  $py = Get-ChildItem (Join-Path $emsdk 'python') -Recurse -Filter python.exe -ErrorAction SilentlyContinue | Select-Object -First 1
  $nd = Get-ChildItem (Join-Path $emsdk 'node') -Recurse -Filter node.exe -ErrorAction SilentlyContinue | Select-Object -First 1
  if ($py) { $env:EMSDK_PYTHON = $py.FullName }; if ($nd) { $env:EMSDK_NODE = $nd.FullName }
  & $emcc (Join-Path $root 'cpp\traps.cpp') -O2 -sSTANDALONE_WASM --no-entry '-sEXPORTED_FUNCTIONS=_fall_time,_drum_roll,_drum_out,_klepsydra_left,_wall_drop,_diskos_bounce,_hoplite_slide,_motion_out,_pendulum_angle,_saw_sweep,_spring_launch,_beam_sweep' -o (Join-Path $out 'pkg-cpp\traps.wasm') 2>&1 | Out-Host
  if ($LASTEXITCODE -ne 0) { throw "emcc exit $LASTEXITCODE" } } } else { Note 'C++' $false 'emcc not found' }
# Malbolge: polyitch's VM (malbolge/vm.c, freestanding clang) running the oracle (malbolge/oracle.mb, written and
# verified by tools/gen_malbolge.py: 79 characters that print 404)
if (Test-Path $clang) { Try-Build 'Malbolge' (Join-Path $out 'pkg-malbolge\vm.wasm') {
  & $clang '--target=wasm32' '-O2' '-nostdlib' '-ffreestanding' '-std=c11' '-Wl,--no-entry' '-Wl,--export-dynamic' '-o' (Join-Path $out 'pkg-malbolge\vm.wasm') (Join-Path $root 'malbolge\vm.c') 2>&1 | Out-Host
  if ($LASTEXITCODE -ne 0) { throw "clang (malbolge vm) exit $LASTEXITCODE" }
  Copy-Item -Force (Join-Path $root 'malbolge\oracle.mb') (Join-Path $out 'pkg-malbolge\oracle.mb') } }
# C#: the .NET browser-wasm workload is not installed (it would land on C:): csharp/Bestiary.cs is the contract, the twin plays.
Note 'C#' $false 'browser-wasm workload absent (not installed on C:, by rule)'

# no compiler leavings in the web root (POLYGLOT_ITCH_PLAYBOOK gate 3)
Get-ChildItem $out -Recurse -Include *.o, *.obj, *.pdb, *.wasm.o -ErrorAction SilentlyContinue | Remove-Item -Force
# the list the page reads before asking for any module (a module not listed is never requested: no 404s)
# C# (.NET browser-wasm, v0.90): the bestiary register, built ONLY by the private SDK in D:\toolchains\dotnet (its
# workloads, NuGet cache and CLI home all on D:; the system SDK on C: is never used for this), then made itch-clean.
$dn = Join-Path $tc 'dotnet\dotnet.exe'
if (Test-Path $dn) { Try-Build 'C#' (Join-Path $out 'pkg-csharp\dotnet.js') {
  $env:DOTNET_ROOT = Join-Path $tc 'dotnet'; $env:DOTNET_CLI_HOME = Join-Path $tc 'dotnet-home'; $env:NUGET_PACKAGES = Join-Path $tc 'nuget-packages'
  $env:DOTNET_MULTILEVEL_LOOKUP = '0'; $env:DOTNET_CLI_TELEMETRY_OPTOUT = '1'; $env:DOTNET_NOLOGO = '1'
  & $dn publish (Join-Path $root 'csharp\Bestiary.csproj') -c Release -o (Join-Path $stage 'csharp-pub') 2>&1 | Out-Host
  if ($LASTEXITCODE -ne 0) { throw "dotnet publish exit $LASTEXITCODE" }
  & python (Join-Path $root 'tools\csharp_itch.py') 2>&1 | Out-Host
  if ($LASTEXITCODE -ne 0) { throw "csharp_itch exit $LASTEXITCODE" } } } else { Note 'C#' $false 'private dotnet not found on D:\toolchains' }
# modules: every .wasm module, plus the C# entry (its runtime's own .wasm files are not modules of ours)
$mods = @(Get-ChildItem $out -Recurse -Filter *.wasm | Where-Object { $_.FullName -notmatch 'pkg-csharp' } | ForEach-Object { $_.FullName.Substring($out.Length + 1).Replace('\', '/') }) + @(if (Test-Path (Join-Path $out 'pkg-csharp\dotnet.js')) { 'pkg-csharp/dotnet.js' }) | Sort-Object
ConvertTo-Json -InputObject @($mods) | Set-Content -Encoding utf8 (Join-Path $out 'modules.json')
Write-Host ("  modules.json  {0} modules" -f @($mods).Count)
Write-Host ('=' * 64)
