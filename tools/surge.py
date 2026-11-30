#!/usr/bin/env python3
"""SURGE: run several commands side by side INSIDE one gentle job, as fast as the RAM allows, checking mid-stream.

    python tools/surge.py --per-gb 4.5 --floor-gb 3 --most 4 --logdir <dir> -- name1 cmd1 ... ;; name2 cmd2 ... ;; ...

Douglas, 2026-11-06: "bespoke strategies to hasten the speed of the builds especially when there's tons of RAM ...
with safety and checking mid-stream if it's still safe but surging fast". Rules:
  * Each command needs about --per-gb GB. Before EACH launch, available RAM is measured again; the next command
    starts only if available - per_gb stays above floor + 2 GB margin. Otherwise it waits (re-checking every
    second) for room, or for a running command to finish. At most --most at once, never more than the cores.
  * Nothing is ever killed for RAM here: the gentle job around this script watches every second, presses the easy
    button once near the floor (--release) and stops the whole tree cleanly if that is not enough.
  * Every command writes its own log (<logdir>/<name>.log); a failure is reported by name and the exit code is the
    number of commands that failed (0 = all passed). One heavy job at a time stays the rule: gentle sees ONE job.
"""
import ctypes
import os
import subprocess
import sys
import time


class MEMORYSTATUSEX(ctypes.Structure):
    _fields_ = [('dwLength', ctypes.c_ulong), ('dwMemoryLoad', ctypes.c_ulong), ('ullTotalPhys', ctypes.c_ulonglong),
                ('ullAvailPhys', ctypes.c_ulonglong), ('ullTotalPageFile', ctypes.c_ulonglong),
                ('ullAvailPageFile', ctypes.c_ulonglong), ('ullTotalVirtual', ctypes.c_ulonglong),
                ('ullAvailVirtual', ctypes.c_ulonglong), ('ullAvailExtendedVirtual', ctypes.c_ulonglong)]


def avail_gb():
    m = MEMORYSTATUSEX(); m.dwLength = ctypes.sizeof(m)
    ctypes.windll.kernel32.GlobalMemoryStatusEx(ctypes.byref(m))
    return m.ullAvailPhys / 1024 ** 3


def arg(k, d):
    a = sys.argv[1:sys.argv.index('--')] if '--' in sys.argv else sys.argv[1:]
    return a[a.index(k) + 1] if k in a else d


def main():
    if '--' not in sys.argv:
        sys.exit('surge: give commands after --, separated by ;;')
    per, floor = float(arg('--per-gb', 4.5)), float(arg('--floor-gb', 3))
    most = min(int(arg('--most', 4)), os.cpu_count() or 4)
    logdir = arg('--logdir', '.')
    os.makedirs(logdir, exist_ok=True)
    rest, jobs, cur = sys.argv[sys.argv.index('--') + 1:], [], []
    for t in rest + [';;']:
        if t == ';;':
            if cur:
                jobs.append((cur[0], cur[1:]))
            cur = []
        else:
            cur.append(t)
    t0 = time.time()
    running, failed, waiting_said = [], [], False
    queue = list(jobs)
    print(f'SURGE start: {len(jobs)} commands, {per} GB each, floor {floor} + 2 margin, at most {most} at once, '
          f'{avail_gb():.1f} GB available', flush=True)
    while queue or running:
        for r in running[:]:
            rc = r['p'].poll()
            if rc is not None:
                running.remove(r); r['log'].close()
                took = time.time() - r['t']
                print(f"SURGE done {r['name']} rc={rc} in {took:.0f}s ({avail_gb():.1f} GB available)", flush=True)
                if rc:
                    failed.append(r['name'])
        if queue and len(running) < most:
            a = avail_gb()
            if a - per > floor + 2 or not running:
                name, cmd = queue.pop(0)
                log = open(os.path.join(logdir, name + '.log'), 'w', encoding='utf-8', errors='replace')
                p = subprocess.Popen(cmd, stdout=log, stderr=subprocess.STDOUT)
                running.append(dict(name=name, p=p, log=log, t=time.time()))
                print(f'SURGE launch {name} ({a:.1f} GB available, {len(running)} running)', flush=True)
                waiting_said = False
                time.sleep(2)   # let it claim its memory before the next measurement
                continue
            if not waiting_said:
                print(f'SURGE wait: {a:.1f} GB available, the next command needs {per} GB above {floor} + 2', flush=True)
                waiting_said = True
        time.sleep(1)
    total = time.time() - t0
    print(f"SURGE {'OK' if not failed else 'FAIL ' + ','.join(failed)}: {len(jobs)} commands in {total:.0f}s", flush=True)
    sys.exit(len(failed))


if __name__ == '__main__':
    main()
