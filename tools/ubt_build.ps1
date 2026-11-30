<#
  ubt_build.ps1 -- UnrealBuildTool compile of ue5/Altarcation (the module that includes c/altar_kernel.c).
  Memory-safe on this 32 GB host: UBA off, one action at a time (TOOLCHAIN_REGISTRY, UBT/UBA livelock).
  Success is the DLL actually rewritten after the run started AND "Result: Succeeded", not exit 0 alone.
  Writes ue5/BUILD_RECEIPT_L3.txt and docs/UBT_RECEIPT_<ver>.json only on that evidence.
#>
param([int]$Parallel = 0)
# v1.64 (Douglas: "bespoke strategies to hasten the builds when there's tons of RAM ... with safety and checking
# mid-stream"): with no -Parallel, the compile actions come from gentle's headroom (2.5 GB a cl.exe above the ubt
# floor of 6 GB and a 2 GB margin, at most 8). Mid-stream, the gentle job that runs this script watches every second,
# presses the easy button once near the floor (--release) and stops cleanly if that is not enough.
if ($Parallel -le 0) {
  $g = Join-Path (Split-Path -Parent $PSScriptRoot) 'tools\gentle.py'
  $out = & python $g headroom --preset ubt --per-gb 2.5 --most 8 2>$null
  $Parallel = [int](($out | Select-Object -Last 1))
  if ($Parallel -lt 1) { $Parallel = 1 }
  Write-Output ("UBT-HEADROOM " + ($out | Select-Object -First 1))
}
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$project = Join-Path $root 'ue5\Altarcation.uproject'
$engine = 'C:\Program Files\Epic Games\UE_5.8'
$build = Join-Path $engine 'Engine\Build\BatchFiles\Build.bat'
if (-not (Test-Path $build)) { Write-Output 'UBT-FAIL engine not found'; exit 1 }
New-Item -ItemType Directory -Force (Join-Path $root 'tools\_perf') | Out-Null
$log = Join-Path $root 'tools\_perf\ubt_build.log'
$dll = Join-Path $root 'ue5\Binaries\Win64\UnrealEditor-Altarcation.dll'
$started = Get-Date
$sw = [Diagnostics.Stopwatch]::StartNew()
& $build AltarcationEditor Win64 Development "-Project=$project" -WaitMutex -NoUBA "-MaxParallelActions=$Parallel" -NoHotReloadFromIDE 2>&1 | Tee-Object -FilePath $log | Out-Null
$exit = $LASTEXITCODE
$sw.Stop()
$text = Get-Content $log -Raw
$fresh = (Test-Path $dll) -and ((Get-Item $dll).LastWriteTime -gt $started)
if ($exit -ne 0 -or $text -notmatch 'Result: Succeeded' -or -not $fresh) {
  Write-Output ("UBT-FAIL exit={0} succeeded={1} fresh={2} log={3}" -f $exit, ($text -match 'Result: Succeeded'), $fresh, $log)
  exit 1
}
$version = (Select-String -Path (Join-Path $root 'live\version.js') -Pattern "VERSION = '([^']+)'").Matches[0].Groups[1].Value
$item = Get-Item $dll
$hash = (Get-FileHash $dll -Algorithm SHA256).Hash.ToLower()
@("L3", "module=Altarcation", "dll=$dll", "built=$($item.LastWriteTime.ToString('u'))", "engine=$engine", "config=Development", "platform=Win64", "kernel=c/altar_kernel.c (included in place)") | Set-Content (Join-Path $root 'ue5\BUILD_RECEIPT_L3.txt') -Encoding utf8
$receipt = [ordered]@{ version = $version; target = 'AltarcationEditor Win64 Development'; flags = "-NoUBA -MaxParallelActions=$Parallel"; seconds = [math]::Round($sw.Elapsed.TotalSeconds, 1); dll = 'ue5/Binaries/Win64/UnrealEditor-Altarcation.dll'; bytes = $item.Length; sha256 = $hash; built = $item.LastWriteTime.ToString('u'); kernel = 'c/altar_kernel.c included unchanged by ue5/Source/Altarcation/Private/AkKernel.cpp' }
$receipt | ConvertTo-Json | Set-Content (Join-Path $root ('docs\UBT_RECEIPT_' + $version.Replace('.', '_') + '.json')) -Encoding utf8
Write-Output ("UBT-OK {0}s {1} bytes" -f $receipt.seconds, $item.Length)
