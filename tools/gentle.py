"""gentle.py -- run heavy work on this laptop without freezing it (DPS Phaser Projects, 2026-10-29).

Born the day two pip installs of the 2.5 GB CUDA torch wheel ran into one venv at once, the Windows
Audio service hung every nine minutes, and the box needed the power button. Doctrine:
AGENTIC_SESSION_HYGIENE_PLAYBOOK.md "One heavy install at a time" and "gentle.py".

  python gentle.py preflight [--preset P]           host state and a GO / WAIT verdict, before heavy work
  python gentle.py run [opts] -- <command ...>      any heavy command, under the guard rails below
  python gentle.py fetch <url> <dest> [--sha256 HEX | --sha256-from INDEX_URL]
                                                    a big download: resumable, bounded, size- and hash-checked
  python gentle.py wheel <venv> <file.whl> [--sha256 HEX]
                                                    stream a wheel into a venv: no pip, flat RAM, RECORD-checked
  python gentle.py pip <venv> -- <pip install args> the venv's pip, no cache, no compile, background mode
  python gentle.py ledger [--last N]                measured peaks per command, to choose caps from evidence
  python gentle.py postmortem [--hours H] [--clean-temp]
                                                    after a freeze: what the event logs say, and orphaned pip temp

Guard rails, every mode that does work:
  * ONE HEAVY JOB AT A TIME, machine-wide: a lock in %LOCALAPPDATA%/dps-gentle (stale locks are taken over).
    --share skips it, for light work only.
  * A Job Object holds the whole process tree: a committed-memory cap (--cap-gb) so a runaway fails
    instead of starving the machine; below-normal CPU priority; kill-on-close, so if gentle.py dies
    the tree dies with it (no orphaned installer ever again).
  * Every process in the tree gets low I/O priority and low memory priority (its pages are trimmed
    before the foreground's), and with --eco Windows EcoQoS (cool and slow).
  * A watchdog: free RAM under --floor-gb, the Windows Audio service stopping, the GPU over
    --gpu-max-c (gpu preset), or --deadline passing stops the whole tree at once and says why.
  * One verdict line (GENTLE-OK / GENTLE-FAIL / GENTLE-STOP / GENTLE-DEADLINE / GENTLE-REFUSED),
    a JSON marker (--marker), GENTLE-ALIVE every 60 s, and a ledger line with the measured peak.
Exit codes: 0 ok, 1 the command failed, 3 stopped by a guard, 4 deadline, 9 refused before starting.

Learned in use (each one cost something once; the code already does the right thing):
  * A venv made from the Microsoft Store Python starts its real interpreter OUTSIDE any Job Object
    (its python.exe is a launcher). gentle runs the base interpreter as the venv instead
    (__PYVENV_LAUNCHER__), measured: 300 MB allocated, counted 0.0 GB before, 0.31 GB after.
  * --log is this run's alone (a stamp line first); --log-append keeps the old. An appended log once
    held two reports and the newer one was misread.
  * Streaming the 2.5 GB CUDA torch wheel: 10,934 files, 4.33 GB written to the USB drive in 459 s at
    0.03 GB peak, free RAM flat at 17.6+ GB, the audio service untouched. Slow (many small files at
    low I/O priority) and that is the point: nothing else on the machine noticed.
  * curl or pip over a choppy link: download first (fetch: resumable, size and hash), install after.
  * Stopping a gentle job from outside (the agent's TaskStop) took the whole tree with it: no orphaned
    worker, no lock left behind (2026-10-29, a harvest stopped mid-run and relaunched faster).
  * Parallel work belongs INSIDE one gentle job (workers share its cap and its watchdog), never as
    several gentle jobs side by side. A pitch-tracking harvest went from ~60 s a track to a fraction
    by analysing at 16 kHz and running three tracks at a time in one `--preset gen` job.
  * Windows PowerShell 5.1 strips embedded double quotes from a native program's arguments, so a
    regex like '^ "failed": ' reaches await_marker without its quotes and never matches. Pass
    patterns without double quotes (e.g. '^ .failed.: '), or put them in a file.
  * A GPU job's first minute is mostly loading (four 15 s clips took 122 s through Demucs; 4.4 hours
    of music took about the same again per hour of audio): batch many files into one run.

THE EASY BUTTON (2026-11-06): `gentle.py release` trims every process's working set the way MSI Center's (and
Alienware Command Center's) memory release does; `--release` on run/pip/wheel/fetch presses it once before a
refusal and once before a floor stop, sparing the job. The floors never move. See release_ram().

Presets (cap GB / floor GB; anything can be overridden):
  install 3/3 eco   pip, npm ci, cargo install          download 1/2 eco   fetch
  ship    8/4       package_zips, electron-builder,     ubt      12/6      UBT (also pass -NoUBA
                    package_steam_depot                                     -MaxParallelActions=2)
  encode  4/3       polyitch -opus, ffmpeg, polyasset   test     6/3       smoke, parity, Chrome probes
  gen     6/3       gen_music, art and geo generators   gpu      8/4       demucs and other inference
  light   2/2 share quick scripts
"""
import argparse, base64, csv, ctypes, ctypes.wintypes as wt, hashlib, io, json, os, re, shutil, subprocess
import sys, threading, time, urllib.request, zipfile
from pathlib import Path

sys.stdout.reconfigure(encoding='utf-8', errors='replace')
HERE = Path(__file__).resolve().parent
LEDGER = HERE / '_perf' / 'gentle' / 'ledger.jsonl'
LEGACY_LOCK = Path(os.environ.get('LOCALAPPDATA', str(HERE))) / 'dps-gentle' / 'heavy.lock'
LOCKDIR = HERE / '_perf' / 'gentle'
FALLBACK_MUTEX = None
LOCK = LOCKDIR / 'heavy.lock'
MB, GB = 1 << 20, 1 << 30

PRESETS = {
    'install':  dict(cap=3, floor=3, eco=True),
    'download': dict(cap=1, floor=2, eco=True),
    'ship':     dict(cap=8, floor=4),
    'ubt':      dict(cap=12, floor=6),
    'encode':   dict(cap=4, floor=3),
    'test':     dict(cap=6, floor=3, env={'NODE_OPTIONS': '--max-old-space-size=3072'}),
    'gen':      dict(cap=6, floor=3),
    'gpu':      dict(cap=8, floor=4, gpu=True),
    'light':    dict(cap=2, floor=2, share=True),
}
# what a heavy job looks like when it was NOT started through gentle (preflight warns, run refuses with --strict)
HEAVY = re.compile(r'(^|\\)(pip|pip3|electron-builder|app-builder|UnrealBuildTool|UbaHost|cl|link|ffmpeg|polyitch|'
                   r'cargo|rustc|winget|msiexec|7za)\.exe$', re.I)
HEAVY_CMD = re.compile(r'package_zips|package_steam_depot|gen_music|smoke\.mjs|probe_shots|pip install|npm (ci|install)|demucs', re.I)

# ---------------------------------------------------------------- Win32
k32 = ctypes.WinDLL('kernel32', use_last_error=True)
ntdll = ctypes.WinDLL('ntdll')
k32.GetCurrentProcess.restype = wt.HANDLE
k32.CreateJobObjectW.restype = wt.HANDLE
k32.CreateJobObjectW.argtypes = [ctypes.c_void_p, wt.LPCWSTR]
k32.SetInformationJobObject.argtypes = [wt.HANDLE, ctypes.c_int, ctypes.c_void_p, wt.DWORD]
k32.QueryInformationJobObject.argtypes = [wt.HANDLE, ctypes.c_int, ctypes.c_void_p, wt.DWORD, ctypes.c_void_p]
k32.AssignProcessToJobObject.argtypes = [wt.HANDLE, wt.HANDLE]
k32.TerminateJobObject.argtypes = [wt.HANDLE, wt.UINT]
k32.SetPriorityClass.argtypes = [wt.HANDLE, wt.DWORD]
k32.OpenProcess.restype = wt.HANDLE
k32.OpenProcess.argtypes = [wt.DWORD, wt.BOOL, wt.DWORD]
k32.CloseHandle.argtypes = [wt.HANDLE]
k32.GetExitCodeProcess.argtypes = [wt.HANDLE, ctypes.POINTER(wt.DWORD)]
k32.SetProcessInformation.argtypes = [wt.HANDLE, ctypes.c_int, ctypes.c_void_p, wt.DWORD]
ntdll.NtSetInformationProcess.argtypes = [wt.HANDLE, ctypes.c_int, ctypes.c_void_p, wt.ULONG]
ntdll.NtResumeProcess.argtypes = [wt.HANDLE]

PROCESS_MODE_BACKGROUND_BEGIN = 0x00100000
BELOW_NORMAL_PRIORITY_CLASS = 0x00004000
CREATE_SUSPENDED = 0x00000004
JOB_OBJECT_LIMIT_PRIORITY_CLASS = 0x00000020
JOB_OBJECT_LIMIT_JOB_MEMORY = 0x00000200
JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE = 0x00002000
JobObjectBasicProcessIdList, JobObjectExtendedLimitInformation = 3, 9
PROCESS_SET_INFORMATION, PROCESS_QUERY_LIMITED_INFORMATION = 0x0200, 0x1000
ProcessIoPriority, ProcessMemoryPriority, ProcessPowerThrottling = 33, 0, 4


class IO_COUNTERS(ctypes.Structure):
    _fields_ = [(n, ctypes.c_ulonglong) for n in ('ReadOps', 'WriteOps', 'OtherOps', 'Read', 'Write', 'Other')]


class BASIC_LIMIT(ctypes.Structure):
    _fields_ = [('PerProcessUserTimeLimit', ctypes.c_longlong), ('PerJobUserTimeLimit', ctypes.c_longlong),
                ('LimitFlags', wt.DWORD), ('MinimumWorkingSetSize', ctypes.c_size_t),
                ('MaximumWorkingSetSize', ctypes.c_size_t), ('ActiveProcessLimit', wt.DWORD),
                ('Affinity', ctypes.c_size_t), ('PriorityClass', wt.DWORD), ('SchedulingClass', wt.DWORD)]


class EXTENDED_LIMIT(ctypes.Structure):
    _fields_ = [('Basic', BASIC_LIMIT), ('IoInfo', IO_COUNTERS), ('ProcessMemoryLimit', ctypes.c_size_t),
                ('JobMemoryLimit', ctypes.c_size_t), ('PeakProcessMemoryUsed', ctypes.c_size_t),
                ('PeakJobMemoryUsed', ctypes.c_size_t)]


class PID_LIST(ctypes.Structure):
    _fields_ = [('Assigned', wt.DWORD), ('InList', wt.DWORD), ('Ids', ctypes.c_size_t * 512)]


class POWER_THROTTLING(ctypes.Structure):
    _fields_ = [('Version', wt.ULONG), ('ControlMask', wt.ULONG), ('StateMask', wt.ULONG)]


class MEMORYSTATUSEX(ctypes.Structure):
    _fields_ = [('dwLength', wt.DWORD), ('dwMemoryLoad', wt.DWORD), ('ullTotalPhys', ctypes.c_ulonglong),
                ('ullAvailPhys', ctypes.c_ulonglong), ('ullTotalPageFile', ctypes.c_ulonglong),
                ('ullAvailPageFile', ctypes.c_ulonglong), ('ullTotalVirtual', ctypes.c_ulonglong),
                ('ullAvailVirtual', ctypes.c_ulonglong), ('ullAvailExtendedVirtual', ctypes.c_ulonglong)]


def mem():
    m = MEMORYSTATUSEX(); m.dwLength = ctypes.sizeof(m)
    k32.GlobalMemoryStatusEx(ctypes.byref(m))
    return m


def free_gb():
    return mem().ullAvailPhys / GB


# ---------------------------------------------------------------- the easy button (release)
# Douglas, 2026-11-06: "there was something of an easy button ... in the MSI laptop's ram-freeing utility ...
# it would free a bunch of dum-bunny ram that Microsoft was hoarding ... duplicate what it does". MSI Center (like
# Alienware Command Center) does it from a SYSTEM service: it TRIMS EVERY PROCESS'S WORKING SET (EmptyWorkingSet), the
# thing Windows itself does under pressure, and, being elevated, flushes the modified-page list. Nothing is lost: a
# trimmed page goes to the standby list (still in RAM, still counted as available) or, if dirty, to the modified list
# and then the pagefile; a process faults back what it touches, so apps are briefly sluggish, nothing more. Purging
# the STANDBY list (RAMMap's "Empty Standby List") would not raise gentle's measure at all: ullAvailPhys already
# counts standby. Never trimmed: the kernel's own processes, the audio engine (gentle's canary), the desktop
# compositor (stutter), and gentle itself. Without admin it trims what this user may open (Chrome, tray apps,
# editors); elevated, it also trims services and flushes the modified list.
NEVER_TRIM = {'system', 'registry', 'smss.exe', 'csrss.exe', 'wininit.exe', 'services.exe', 'lsass.exe', 'winlogon.exe',
              'memcompression', 'memory compression', 'dwm.exe', 'audiodg.exe', 'fontdrvhost.exe', 'secure system', 'lsaiso.exe'}
PROCESS_QUERY_LIMITED_INFORMATION, PROCESS_SET_QUOTA = 0x1000, 0x0100
psapi = ctypes.WinDLL('psapi', use_last_error=True)
advapi = ctypes.WinDLL('advapi32', use_last_error=True)
psapi.EnumProcesses.argtypes = [ctypes.c_void_p, wt.DWORD, ctypes.POINTER(wt.DWORD)]
psapi.EmptyWorkingSet.argtypes = [wt.HANDLE]
k32.QueryFullProcessImageNameW.argtypes = [wt.HANDLE, wt.DWORD, wt.LPWSTR, ctypes.POINTER(wt.DWORD)]
advapi.OpenProcessToken.argtypes = [wt.HANDLE, wt.DWORD, ctypes.POINTER(wt.HANDLE)]
advapi.LookupPrivilegeValueW.argtypes = [wt.LPCWSTR, wt.LPCWSTR, ctypes.c_void_p]
advapi.AdjustTokenPrivileges.argtypes = [wt.HANDLE, wt.BOOL, ctypes.c_void_p, wt.DWORD, ctypes.c_void_p, ctypes.c_void_p]
ntdll.NtSetSystemInformation.argtypes = [ctypes.c_int, ctypes.c_void_p, wt.ULONG]


def _proc_name(h):
    buf = ctypes.create_unicode_buffer(520); n = wt.DWORD(520)
    if k32.QueryFullProcessImageNameW(h, 0, buf, ctypes.byref(n)):
        return os.path.basename(buf.value).lower()
    return ''


def _all_pids():
    arr = (wt.DWORD * 8192)(); got = wt.DWORD()
    psapi.EnumProcesses(ctypes.byref(arr), ctypes.sizeof(arr), ctypes.byref(got))
    return [arr[i] for i in range(got.value // ctypes.sizeof(wt.DWORD)) if arr[i]]


def _enable_privilege(name):
    """SeProfileSingleProcessPrivilege lets an ADMIN flush the modified list. False when not elevated."""
    class LUID(ctypes.Structure): _fields_ = [('Low', wt.DWORD), ('High', wt.LONG)]
    class TP(ctypes.Structure): _fields_ = [('Count', wt.DWORD), ('Luid', LUID), ('Attr', wt.DWORD)]
    adv = advapi
    tok = wt.HANDLE()
    if not adv.OpenProcessToken(k32.GetCurrentProcess(), 0x0020 | 0x0008, ctypes.byref(tok)):
        return False
    luid = LUID()
    if not adv.LookupPrivilegeValueW(None, name, ctypes.byref(luid)):
        return False
    tp = TP(1, luid, 0x2)
    ok = adv.AdjustTokenPrivileges(tok, False, ctypes.byref(tp), 0, None, None) and ctypes.get_last_error() == 0
    k32.CloseHandle(tok)
    return bool(ok)


# ---------------------------------------------------------------- headroom (Douglas, 2026-11-06)
# "if there's a surfeit of a lot more than 8 GB free, can we write bespoke strategies to hasten the speed of the builds
# especially when there's tons of RAM". headroom() is how many workers of per_gb each fit above a floor with a 2 GB
# margin, never more than the CPU cores and never less than one. A build asks it (UBT's -MaxParallelActions, the ship's
# side-by-side Chrome probes) and runs that many INSIDE one gentle job: one heavy job at a time stays the rule, the
# parallelism lives inside it, under its cap. Measured sizes to use: cl.exe on a UE module ~2.5 GB, a Chrome probe on
# software GL ~4.5 GB, a node gate ~1 GB, an ffmpeg encode ~0.5 GB.
def headroom(per_gb, floor_gb=4.0, most=None):
    avail = free_gb()
    cores = os.cpu_count() or 4
    n = int(max(0.0, avail - floor_gb - 2.0) // max(0.1, per_gb))
    return max(1, min(n, most or cores, cores)), round(avail, 1), cores


RELEASED = []   # every press this run: the verdict line carries them, so even `| tail -1` shows before and after


def release_ram(spare=(), why='pressed by hand'):
    """The easy button. Returns dict(before, after, trimmed, skipped, flushed). spare: pids never trimmed."""
    before = free_gb()
    me = os.getpid(); spare = set(spare) | {me, os.getppid()}
    trimmed = skipped = 0
    for pid in _all_pids():
        if pid in spare or pid <= 4:
            continue
        h = k32.OpenProcess(PROCESS_QUERY_LIMITED_INFORMATION | PROCESS_SET_QUOTA, False, pid)
        if not h:
            skipped += 1; continue
        try:
            if _proc_name(h) in NEVER_TRIM:
                skipped += 1; continue
            if psapi.EmptyWorkingSet(h):
                trimmed += 1
            else:
                skipped += 1
        finally:
            k32.CloseHandle(h)
    flushed = False
    if _enable_privilege('SeProfileSingleProcessPrivilege'):
        cmd = ctypes.c_int(3)   # MemoryFlushModifiedList (SystemMemoryListInformation = 80)
        flushed = ntdll.NtSetSystemInformation(80, ctypes.byref(cmd), ctypes.sizeof(cmd)) == 0
    after = before
    for _ in range(16):   # the modified page writer catches up over a few seconds
        time.sleep(0.5); after = max(after, free_gb())
    r = dict(before=round(before, 1), after=round(after, 1), gained=round(after - before, 1), trimmed=trimmed, skipped=skipped, flushed=flushed,
             when=time.strftime('%Y-%m-%d %H:%M:%S'), why=why)
    # Douglas: "before and after amounts of RAM as the results each time without exception, at the time of application".
    # ONE plain line on every press (an agent repeats it in chat), and a row in the release ledger beside gentle's own.
    print(f"GENTLE-RELEASE RAM before {r['before']} GB available -> after {r['after']} GB available "
          f"({'+' if r['gained'] >= 0 else ''}{r['gained']} GB); trimmed {trimmed} processes, "
          f"modified list {'flushed' if flushed else 'not flushed (not elevated)'}; {why}", flush=True)
    RELEASED.append(f"{r['before']} -> {r['after']} GB available ({'+' if r['gained'] >= 0 else ''}{r['gained']}) {why}")
    try:
        with open(LEDGER.parent / 'release.jsonl', 'a', encoding='utf-8') as f:
            f.write(json.dumps(r) + chr(10))
    except Exception:
        pass
    return r


def pid_alive(pid):
    h = k32.OpenProcess(PROCESS_QUERY_LIMITED_INFORMATION, False, int(pid))
    if not h:
        return False
    code = wt.DWORD(); k32.GetExitCodeProcess(h, ctypes.byref(code)); k32.CloseHandle(h)
    return code.value == 259


def audio_running():
    try:
        out = subprocess.run(['sc', 'query', 'Audiosrv'], capture_output=True, text=True, timeout=10).stdout
        return 'RUNNING' in out
    except Exception:
        return True   # cannot tell; never stop work over the probe itself


def gpu_temp():
    try:
        out = subprocess.run(['nvidia-smi', '--query-gpu=temperature.gpu,memory.used', '--format=csv,noheader,nounits'],
                             capture_output=True, text=True, timeout=10).stdout.split(',')
        return int(out[0]), int(out[1])
    except Exception:
        return None, None


def processes():
    ps = ("Get-CimInstance Win32_Process | ForEach-Object { \"$($_.ProcessId)`t$($_.ExecutablePath)`t$($_.CommandLine)\" }")
    try:
        out = subprocess.run(['powershell', '-NoProfile', '-Command', ps], capture_output=True, text=True, timeout=90).stdout
    except Exception:
        return []
    rows = []
    for line in out.splitlines():
        parts = line.split('\t', 2)
        if len(parts) == 3 and parts[0].strip().isdigit():
            rows.append((int(parts[0]), parts[1], parts[2]))
    return rows


def heavy_running(exclude=()):
    me = {os.getpid(), *exclude}
    hits = []
    for pid, exe, cmd in processes():
        if pid in me or 'gentle.py' in cmd or 'stall_check' in cmd or 'await_marker' in cmd:
            continue
        if (exe and HEAVY.search(exe)) or HEAVY_CMD.search(cmd or ''):
            hits.append(f'{pid} {(cmd or exe)[:160]}')
    return hits


# ---------------------------------------------------------------- the job and its watchdog
class Job:
    def __init__(self, cap_gb, eco=False):
        self.h = k32.CreateJobObjectW(None, None)
        info = EXTENDED_LIMIT()
        info.Basic.LimitFlags = (JOB_OBJECT_LIMIT_JOB_MEMORY | JOB_OBJECT_LIMIT_PRIORITY_CLASS
                                 | JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE)
        info.Basic.PriorityClass = BELOW_NORMAL_PRIORITY_CLASS
        info.JobMemoryLimit = int(cap_gb * GB)
        if not k32.SetInformationJobObject(self.h, JobObjectExtendedLimitInformation, ctypes.byref(info), ctypes.sizeof(info)):
            raise OSError(ctypes.get_last_error(), 'SetInformationJobObject')
        self.eco, self.softened = eco, set()

    def peak_gb(self):
        info = EXTENDED_LIMIT()
        k32.QueryInformationJobObject(self.h, JobObjectExtendedLimitInformation, ctypes.byref(info), ctypes.sizeof(info), None)
        return info.PeakJobMemoryUsed / GB

    def pids(self):
        lst = PID_LIST()
        k32.QueryInformationJobObject(self.h, JobObjectBasicProcessIdList, ctypes.byref(lst), ctypes.sizeof(lst), None)
        return [lst.Ids[i] for i in range(min(lst.InList, 512))]

    def soften(self):
        """Low I/O and memory priority (and EcoQoS with --eco) for every process new to the tree."""
        for pid in self.pids():
            if pid in self.softened:
                continue
            self.softened.add(pid)
            h = k32.OpenProcess(PROCESS_SET_INFORMATION | PROCESS_QUERY_LIMITED_INFORMATION, False, pid)
            if not h:
                continue
            io_low = wt.ULONG(1)
            ntdll.NtSetInformationProcess(h, ProcessIoPriority, ctypes.byref(io_low), 4)
            mem_low = wt.ULONG(2)
            k32.SetProcessInformation(h, ProcessMemoryPriority, ctypes.byref(mem_low), 4)
            if self.eco:
                pt = POWER_THROTTLING(1, 1, 1)
                k32.SetProcessInformation(h, ProcessPowerThrottling, ctypes.byref(pt), ctypes.sizeof(pt))
            k32.CloseHandle(h)

    def kill(self):
        k32.TerminateJobObject(self.h, 3)


class Watch(threading.Thread):
    def __init__(self, job, floor_gb, deadline=None, gpu_max_c=None, kill=True, release=False):
        super().__init__(daemon=True)
        self.job, self.floor, self.deadline, self.gpu_max_c, self.kill = job, floor_gb, deadline, gpu_max_c, kill
        self.release, self.released = release, False
        self.why, self.code, self.min_free, self.done, self.t0, self.gpu_peak = None, 0, free_gb(), False, time.time(), None

    def run(self):
        n = 0
        while not self.done:
            self.job.soften()
            f = free_gb(); self.min_free = min(self.min_free, f)
            t = time.time() - self.t0
            if f < self.floor + 0.5 and self.release and not self.released:
                self.released = True   # one press before the floor is reached; the job itself is spared
                f = release_ram(spare=self.job.pids(), why='near the floor, mid-job (the job spared)')['after']
            if legacy_busy():
                self.why, self.code = 'shared gentle started; D: fallback yields', 3
            elif f < self.floor:
                self.why, self.code = f'free RAM {f:.1f} GB under the {self.floor} GB floor', 3
            elif n % 5 == 0 and not audio_running():
                self.why, self.code = 'the Windows Audio service stopped', 3
            elif self.deadline and t > self.deadline:
                self.why, self.code = f'deadline {self.deadline:.0f} s passed', 4
            elif self.gpu_max_c and n % 5 == 0:
                c, used = gpu_temp()
                if c is not None:
                    self.gpu_peak = max(self.gpu_peak or 0, c)
                    if c > self.gpu_max_c:
                        self.why, self.code = f'GPU at {c} C, over {self.gpu_max_c} C', 3
            if self.why:
                if self.kill:
                    self.job.kill()
                return
            if n and n % 60 == 0:
                print(f'GENTLE-ALIVE t={t:.0f}s free={f:.1f}GB peak={self.job.peak_gb():.2f}GB', flush=True)
            n += 1
            pulse = HERE / '_perf' / 'gentle' / 'HEARTBEAT.txt'
            pulse.write_text(f'{os.getpid()} active {t:.0f}s free={f:.1f}GB', encoding='utf-8')
            time.sleep(1)


# D: contingency, requested by Douglas 2026-11-05. The shared tool's
# C: lock is read-only here. Refuse it when held; if it starts later, yield
# our job on the next watchdog tick. The named mutex coordinates D: copies.
def legacy_busy():
    try:
        held = json.loads(LEGACY_LOCK.read_text(encoding='utf-8'))
    except FileNotFoundError:
        return False
    except Exception:
        return True  # unreadable coordination state is not an idle host
    return bool(held.get('pid') and pid_alive(held['pid']) and held['pid'] != os.getpid())

# ---------------------------------------------------------------- the one-heavy-job lock
def take_lock(what, share):
    if share:
        return True, None
    global FALLBACK_MUTEX
    if legacy_busy():
        return False, {'what': 'shared gentle lock active or unreadable'}
    if FALLBACK_MUTEX is None:
        k32.CreateMutexW.restype = wt.HANDLE
        k32.CreateMutexW.argtypes = [ctypes.c_void_p, wt.BOOL, wt.LPCWSTR]
        k32.WaitForSingleObject.argtypes = [wt.HANDLE, wt.DWORD]
        FALLBACK_MUTEX = k32.CreateMutexW(None, False, 'Local\\DPS-Gentle-D-Fallback')
        if not FALLBACK_MUTEX or k32.WaitForSingleObject(FALLBACK_MUTEX, 0) not in (0, 0x80):
            return False, {'what': 'another D: gentle fallback holds the mutex'}
    LOCKDIR.mkdir(parents=True, exist_ok=True)
    if LOCK.exists():
        try:
            held = json.loads(LOCK.read_text(encoding='utf-8'))
        except Exception:
            held = {}
        if held.get('pid') and pid_alive(held['pid']) and held['pid'] != os.getpid():
            return False, held
    LOCK.write_text(json.dumps({'pid': os.getpid(), 'what': what[:300], 'since': time.strftime('%Y-%m-%d %H:%M:%S')}), encoding='utf-8')
    return True, None


def drop_lock():
    try:
        if LOCK.exists() and json.loads(LOCK.read_text(encoding='utf-8')).get('pid') == os.getpid():
            LOCK.unlink()
    except Exception:
        pass


# ---------------------------------------------------------------- verdicts and the ledger
def verdict(a, word, code, **kw):
    tail = kw.pop('tail', None)
    out = {'verdict': word, 'code': code, 'mode': a.mode, 'preset': getattr(a, 'preset', None),
           'when': time.strftime('%Y-%m-%d %H:%M:%S'), **kw}
    if RELEASED:
        out['ram_release'] = list(RELEASED)   # the easy button's before -> after, on the line every agent reads
    if getattr(a, 'marker', None):
        Path(a.marker).write_text(json.dumps(dict(out, tail=tail), indent=1), encoding='utf-8')
    if word != 'GENTLE-REFUSED':
        LEDGER.parent.mkdir(parents=True, exist_ok=True)
        with open(LEDGER, 'a', encoding='utf-8') as f:
            f.write(json.dumps(out) + '\n')
    if tail:
        print(tail)
    print(f"{word} " + json.dumps({k: v for k, v in out.items() if k != 'verdict'}), flush=True)
    drop_lock()
    sys.exit(code)


def settle(a):
    p = PRESETS.get(a.preset or '', {})
    a.cap_gb = a.cap_gb or p.get('cap', 6)
    a.floor_gb = a.floor_gb or p.get('floor', 3)
    a.eco = a.eco or p.get('eco', False)
    a.share = a.share or p.get('share', False)
    a.env_extra = dict(p.get('env', {}))
    for kv in a.env or []:
        k, _, v = kv.partition('='); a.env_extra[k] = v
    a.gpu_max_c = a.gpu_max_c or (88 if p.get('gpu') else None)


def gate(a, what, venv=None):
    f = free_gb()
    if f < a.floor_gb + 2 and getattr(a, 'release', False):
        f = release_ram(why=f'before a refusal: {what[:80]}')['after']   # the easy button, once (the floor does not move)
    if f < a.floor_gb + 2:
        verdict(a, 'GENTLE-REFUSED', 9, why=f'{f:.1f} GB free; heavy work wants the {a.floor_gb} GB floor plus 2', what=what)
    if not audio_running():
        verdict(a, 'GENTLE-REFUSED', 9, why='the Windows Audio service is not running; the host is already in trouble', what=what)
    ok, held = take_lock(what, a.share)
    if not ok:
        verdict(a, 'GENTLE-REFUSED', 9, why='another heavy job holds the lock', held=held, what=what)
    if venv:
        key = str(Path(venv)).lower()
        clash = [f'{pid} {cmd[:160]}' for pid, exe, cmd in processes()
                 if pid != os.getpid() and cmd and key in cmd.lower() and 'gentle.py' not in cmd]
        if clash:
            verdict(a, 'GENTLE-REFUSED', 9, why='something is already working in this venv', others=clash, what=what)
    if getattr(a, 'strict', False):
        hv = heavy_running()
        if hv:
            verdict(a, 'GENTLE-REFUSED', 9, why='heavy work is already running outside gentle', others=hv[:8], what=what)


# ---------------------------------------------------------------- run: any command
def venv_redirect(exe, env):
    """A venv made from the Microsoft Store Python has a launcher for python.exe whose real interpreter
    starts OUTSIDE any job (measured 2026-10-29: 300 MB allocated, 0.0 GB counted). Run the base
    interpreter directly as the venv instead, the way the launcher itself does (__PYVENV_LAUNCHER__),
    and the tree stays inside the guard."""
    p = Path(exe)
    cfg = p.parent.parent / 'pyvenv.cfg'
    if p.name.lower() not in ('python.exe', 'pythonw.exe') or not cfg.exists():
        return exe
    vals = dict(l.split('=', 1) for l in cfg.read_text(encoding='utf-8').splitlines() if '=' in l)
    vals = {k.strip(): v.strip() for k, v in vals.items()}
    base = vals.get('executable') or str(Path(vals.get('home', '')) / p.name)
    if not Path(base).exists():
        return exe
    if env is not None:
        env['__PYVENV_LAUNCHER__'] = str(p)
    return base


def spawn_in_job(job, cmd, cwd=None, env=None, log=None, append=False):
    exe = shutil.which(cmd[0]) or cmd[0]
    exe = venv_redirect(exe, env)
    # a log is this run's alone unless --log-append (2026-10-29: an appended log held two reports, and
    # the reader parsed the old one); the stamp line says which run it is either way
    out = open(log, 'ab' if append else 'wb') if log else None
    if out:
        out.write(f"=== GENTLE-RUN {time.strftime('%Y-%m-%d %H:%M:%S')} :: {' '.join(cmd)[:300]}\n".encode('utf-8')); out.flush()
    p = subprocess.Popen([exe] + list(cmd[1:]), cwd=cwd, env=env, stdout=out, stderr=subprocess.STDOUT if out else None,
                         creationflags=CREATE_SUSPENDED | BELOW_NORMAL_PRIORITY_CLASS)
    h = wt.HANDLE(int(p._handle))
    if not k32.AssignProcessToJobObject(job.h, h):
        p.kill(); raise OSError(ctypes.get_last_error(), 'AssignProcessToJobObject')
    job.soften()
    ntdll.NtResumeProcess(h)
    return p, out


def tail_of(log, n=15):
    if not log or not Path(log).exists():
        return None
    # progress bars (tqdm and friends redraw with \r) are noise in a verdict: keep the lines that say something
    data = [l.split('\r')[-1] for l in Path(log).read_bytes()[-20000:].decode('utf-8', errors='replace').split('\n')]
    data = [l for l in data if l.strip() and not re.search(r'\d+%\|', l)]
    return '\n'.join(data[-n:])


def do_run(a, cmd, what=None, venv=None):
    what = what or ' '.join(cmd)
    gate(a, what, venv)
    env = dict(os.environ, PYTHONUTF8='1', PIP_NO_INPUT='1', npm_config_progress='false',
               npm_config_fund='false', npm_config_audit='false', **a.env_extra)
    job = Job(a.cap_gb, a.eco)
    watch = Watch(job, a.floor_gb, a.deadline, a.gpu_max_c, release=getattr(a, 'release', False))
    t0 = time.time()
    p, out = spawn_in_job(job, cmd, a.cwd, env, a.log, a.log_append)
    print(f'GENTLE-START pid={p.pid} cap={a.cap_gb}GB floor={a.floor_gb}GB free={free_gb():.1f}GB :: {what[:200]}', flush=True)
    watch.start()
    rc = p.wait()
    watch.done = True
    if out:
        out.close()
    stats = dict(what=what[:300], cwd=a.cwd, seconds=round(time.time() - t0, 1), peak_job_gb=round(job.peak_gb(), 2),
                 min_free_gb=round(watch.min_free, 1), gpu_peak_c=watch.gpu_peak, rc=rc, log=a.log, tail=tail_of(a.log))
    if watch.why:
        verdict(a, 'GENTLE-DEADLINE' if watch.code == 4 else 'GENTLE-STOP', watch.code, why=watch.why, **stats)
    if rc != 0:
        verdict(a, 'GENTLE-FAIL', 1, **stats)
    verdict(a, 'GENTLE-OK', 0, **stats)


# ---------------------------------------------------------------- pip and wheel
PIP_BOOT = ("import ctypes,sys,runpy;k=ctypes.windll.kernel32;k.SetPriorityClass(k.GetCurrentProcess(),0x00100000);"
            "sys.argv=['pip']+sys.argv[1:];runpy.run_module('pip',run_name='__main__',alter_sys=True)")


def do_pip(a, venv, args):
    py = Path(venv) / 'Scripts' / 'python.exe'
    if not py.exists():
        verdict(a, 'GENTLE-REFUSED', 9, why=f'no venv python at {py}')
    cmd = [str(py), '-c', PIP_BOOT, 'install', '--no-cache-dir', '--no-compile', '--progress-bar', 'off',
           '--prefer-binary', '--disable-pip-version-check'] + args
    do_run(a, cmd, what='pip install ' + ' '.join(args), venv=venv)


def record_hash(digest):
    return 'sha256=' + base64.urlsafe_b64encode(digest).rstrip(b'=').decode()


def sha256_file(path):
    h = hashlib.sha256()
    with open(path, 'rb') as f:
        for chunk in iter(lambda: f.read(MB), b''):
            h.update(chunk)
    return h.hexdigest()


def do_wheel(a, venv, whl):
    venv = Path(venv); sp = venv / 'Lib' / 'site-packages'
    if not sp.is_dir():
        verdict(a, 'GENTLE-REFUSED', 9, why=f'not a venv (no {sp})')
    gate(a, f'wheel {Path(whl).name} -> {venv}', venv)
    job = Job(a.cap_gb, a.eco)
    k32.AssignProcessToJobObject(job.h, k32.GetCurrentProcess())
    k32.SetPriorityClass(k32.GetCurrentProcess(), PROCESS_MODE_BACKGROUND_BEGIN)
    watch = Watch(job, a.floor_gb, a.deadline, kill=False); watch.start()
    t0 = time.time()

    def stopped(**kw):
        verdict(a, 'GENTLE-STOP', 3, why=watch.why, seconds=round(time.time() - t0, 1),
                peak_job_gb=round(job.peak_gb(), 2), min_free_gb=round(watch.min_free, 1), **kw)
    try:
        if a.sha256:
            got = sha256_file(whl)
            if got != a.sha256.lower():
                verdict(a, 'GENTLE-FAIL', 1, why=f'wheel sha256 {got} != {a.sha256}')
            print('wheel sha256 ok', flush=True)
        z = zipfile.ZipFile(whl)
        dist = next(n.split('/')[0] for n in z.namelist() if n.endswith('.dist-info/WHEEL') and n.count('/') == 1)
        data = dist[:-len('.dist-info')] + '.data/'
        record = {}
        for row in csv.reader(io.TextIOWrapper(z.open(f'{dist}/RECORD'), encoding='utf-8')):
            if len(row) >= 2 and row[1]:
                record[row[0]] = row[1]
        roots = {'purelib': sp, 'platlib': sp, 'scripts': venv / 'Scripts', 'data': venv,
                 'headers': venv / 'Include' / 'site' / dist.split('-')[0]}
        print(f'GENTLE-START wheel {dist} cap={a.cap_gb}GB floor={a.floor_gb}GB free={free_gb():.1f}GB', flush=True)
        written = since_sync = files = 0; bad = []
        for info in z.infolist():
            if watch.why:
                stopped(files=files)
            if info.is_dir():
                continue
            name = info.filename
            if name.startswith(data):
                scheme, _, rest = name[len(data):].partition('/')
                dest = roots.get(scheme, venv) / rest
            else:
                dest = sp / name
            dest.parent.mkdir(parents=True, exist_ok=True)
            h = hashlib.sha256()
            with z.open(info) as src, open(dest, 'wb') as out:
                for chunk in iter(lambda: src.read(MB), b''):
                    h.update(chunk); out.write(chunk)
                    written += len(chunk); since_sync += len(chunk)
                    if since_sync >= 64 * MB:      # keep unwritten pages from piling up in RAM
                        out.flush(); os.fsync(out.fileno()); since_sync = 0
                if info.file_size >= 4 * MB:
                    out.flush(); os.fsync(out.fileno())
            files += 1
            if record.get(name) and record_hash(h.digest()) != record[name]:
                bad.append(name)
            if files % 1000 == 0:
                print(f'  {files} files, {written / GB:.2f} GB, free {free_gb():.1f} GB, peak {job.peak_gb():.2f} GB', flush=True)
        (sp / dist / 'INSTALLER').write_text('gentle.py\n', encoding='utf-8')
    except MemoryError:
        watch.why = f'hit the {a.cap_gb} GB job cap (MemoryError)'
        stopped()
    watch.done = True
    stats = dict(what=f'wheel {dist}', files=files, gb=round(written / GB, 2), seconds=round(time.time() - t0, 1),
                 peak_job_gb=round(job.peak_gb(), 2), min_free_gb=round(watch.min_free, 1))
    if bad:
        verdict(a, 'GENTLE-FAIL', 1, why=f'{len(bad)} files failed their RECORD hash', first=bad[:3], **stats)
    verdict(a, 'GENTLE-OK', 0, **stats)


# ---------------------------------------------------------------- fetch
def do_fetch(a, url, dest):
    dest = Path(dest); part = dest.with_name(dest.name + '.part')
    want = a.sha256
    if not want and a.sha256_from:
        page = urllib.request.urlopen(a.sha256_from, timeout=60).read().decode('utf-8', 'replace')
        fname = re.escape(url.rsplit('/', 1)[-1])
        m = re.search(fname + r'#sha256=([0-9a-f]{64})', page)
        want = m.group(1) if m else None
        print(f'index sha256: {want or "not listed"}', flush=True)
    gate(a, f'fetch {url}')
    job = Job(a.cap_gb, a.eco)
    k32.AssignProcessToJobObject(job.h, k32.GetCurrentProcess())
    watch = Watch(job, a.floor_gb, a.deadline, kill=False); watch.start()
    t0 = time.time(); total = None; tries = 0
    if dest.exists() and want and sha256_file(dest) == want:
        verdict(a, 'GENTLE-OK', 0, what=f'fetch {url}', note='already here, hash ok', bytes=dest.stat().st_size)
    while tries < a.tries:
        if watch.why:
            verdict(a, 'GENTLE-STOP', watch.code or 3, why=watch.why, what=f'fetch {url}')
        have = part.stat().st_size if part.exists() else 0
        if total is not None and have >= total:
            break
        tries += 1
        req = urllib.request.Request(url, headers={'Range': f'bytes={have}-', 'User-Agent': 'gentle.py'})
        try:
            with urllib.request.urlopen(req, timeout=60) as r:
                if r.status == 200 and have:      # the server ignored the range: start over
                    have = 0; part.unlink(missing_ok=True)
                cr = r.headers.get('Content-Range')
                total = int(cr.rsplit('/', 1)[-1]) if cr and '/' in cr else have + int(r.headers.get('Content-Length') or 0)
                with open(part, 'ab') as f:
                    for chunk in iter(lambda: r.read(MB), b''):
                        f.write(chunk)
                        if watch.why:
                            break
        except Exception as e:
            if '416' in str(e):           # range not satisfiable: we already have it all
                total = have
                break
            print(f'  try {tries}: {type(e).__name__}: {str(e)[:120]} (have {have / MB:.0f} MB)', flush=True)
            time.sleep(min(30, 2 * tries))
    have = part.stat().st_size if part.exists() else 0
    watch.done = True
    if not total or have < total:
        verdict(a, 'GENTLE-FAIL', 1, why=f'got {have} of {total} bytes after {tries} tries', what=f'fetch {url}')
    got = sha256_file(part)
    if want and got != want.lower():
        verdict(a, 'GENTLE-FAIL', 1, why=f'sha256 {got} != {want}', what=f'fetch {url}')
    part.replace(dest)
    verdict(a, 'GENTLE-OK', 0, what=f'fetch {url}', dest=str(dest), bytes=have, sha256=got,
            hash_checked=bool(want), tries=tries, seconds=round(time.time() - t0, 1))


# ---------------------------------------------------------------- preflight, ledger, postmortem
def disk_free(letter):
    try:
        return round(shutil.disk_usage(f'{letter}:\\').free / GB, 1)
    except Exception:
        return None


def do_preflight(a):
    m = mem()
    held = None
    if LOCK.exists():
        try:
            held = json.loads(LOCK.read_text(encoding='utf-8'))
            if not pid_alive(held.get('pid', 0)):
                held = dict(held, stale=True)
        except Exception:
            pass
    hv = heavy_running()
    c, used = gpu_temp()
    floor = a.floor_gb or PRESETS.get(a.preset or '', {}).get('floor', 3)
    rep = {'free_gb': round(m.ullAvailPhys / GB, 1), 'total_gb': round(m.ullTotalPhys / GB, 1),
           'commit_free_gb': round(m.ullAvailPageFile / GB, 1), 'audio': audio_running(),
           'disk_free_gb': {'C': disk_free('C'), 'D': disk_free('D')}, 'gpu_c': c, 'gpu_mem_mb': used,
           'lock': held, 'heavy_running': hv[:10]}
    why = []
    if rep['free_gb'] < floor + 2:
        why.append(f"{rep['free_gb']} GB free < {floor + 2}")
    if not rep['audio']:
        why.append('audio service down')
    if held and not held.get('stale'):
        why.append('lock held: ' + held.get('what', '')[:80])
    if hv:
        why.append(f'{len(hv)} heavy process(es) running')
    if (rep['disk_free_gb']['C'] or 999) < 150:
        why.append('C: under its 150 GB floor')
    print(json.dumps(rep, indent=1))
    print(('PREFLIGHT-WAIT ' + '; '.join(why)) if why else 'PREFLIGHT-GO', flush=True)
    sys.exit(1 if why else 0)


def do_ledger(a):
    if not LEDGER.exists():
        print('no ledger yet'); return
    rows = [json.loads(l) for l in LEDGER.read_text(encoding='utf-8').splitlines() if l.strip()]
    for r in rows[-a.last:]:
        print(f"{r.get('when')} {r.get('verdict'):16} peak={r.get('peak_job_gb')}GB minfree={r.get('min_free_gb')}GB "
              f"{r.get('seconds')}s :: {str(r.get('what'))[:110]}")
    peaks = {}
    for r in rows:
        if r.get('peak_job_gb') is None:
            continue
        key = re.sub(r'\d+(\.\d+)*', '#', str(r.get('what', '')))[:70]
        peaks[key] = max(peaks.get(key, 0), r['peak_job_gb'])
    print('\nworst measured peak per kind of job (choose --cap-gb about 1.5x this):')
    for k, v in sorted(peaks.items(), key=lambda kv: -kv[1])[:25]:
        print(f'  {v:6.2f} GB  {k}')


def do_postmortem(a):
    hrs = a.hours
    ps = (f"$s=(Get-Date).AddHours(-{hrs}); "
          "Get-WinEvent -FilterHashtable @{LogName='System','Application'; StartTime=$s} -ErrorAction SilentlyContinue | "
          "Where-Object { $_.Id -in 41,6008,1074,7031,7034,1002,1000,2004,129,153,157 -or $_.ProviderName -match 'Resource-Exhaustion|WHEA' } | "
          "Sort-Object TimeCreated | ForEach-Object { '{0:yyyy-MM-dd HH:mm:ss} {1,5} {2}: {3}' -f $_.TimeCreated, $_.Id, $_.ProviderName, "
          "(($_.Message -replace '\\s+',' ').Substring(0,[Math]::Min(150,($_.Message -replace '\\s+',' ').Length))) }")
    out = subprocess.run(['powershell', '-NoProfile', '-Command', ps], capture_output=True, text=True, timeout=120).stdout
    print(out.strip() or 'no freeze-shaped events in the window')
    boot = subprocess.run(['powershell', '-NoProfile', '-Command',
                           "(Get-CimInstance Win32_OperatingSystem).LastBootUpTime.ToString('yyyy-MM-dd HH:mm:ss')"],
                          capture_output=True, text=True).stdout.strip()
    print(f'\nlast boot: {boot}')
    tmp = Path(os.environ.get('TEMP', '.'))
    boot_t = time.mktime(time.strptime(boot, '%Y-%m-%d %H:%M:%S')) if boot else time.time()
    orphans = [d for d in tmp.glob('pip-*') if d.is_dir() and d.stat().st_mtime < boot_t]
    size = sum(f.stat().st_size for d in orphans for f in d.rglob('*') if f.is_file())
    print(f'pip temp dirs from before the boot (orphans): {len(orphans)}, {size / GB:.2f} GB')
    if a.clean_temp and orphans:
        for d in orphans:
            shutil.rmtree(d, ignore_errors=True)
        print('removed them')
    if LOCK.exists():
        held = json.loads(LOCK.read_text(encoding='utf-8'))
        print(f"lock: {held} {'(stale)' if not pid_alive(held.get('pid', 0)) else '(LIVE)'}")


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('mode', choices=['preflight', 'run', 'fetch', 'wheel', 'pip', 'ledger', 'postmortem', 'release', 'headroom'])
    ap.add_argument('--per-gb', type=float, default=2.0, help='headroom: GB one worker needs')
    ap.add_argument('--most', type=int, help='headroom: never more than this many workers')
    ap.add_argument('--release', action='store_true', help='the easy button: trim working sets once before a refusal or a floor stop')
    ap.add_argument('args', nargs='*')
    ap.add_argument('--preset', choices=sorted(PRESETS))
    ap.add_argument('--cap-gb', type=float); ap.add_argument('--floor-gb', type=float)
    ap.add_argument('--deadline', type=float, help='seconds')
    ap.add_argument('--gpu-max-c', type=int)
    ap.add_argument('--eco', action='store_true'); ap.add_argument('--share', action='store_true')
    ap.add_argument('--strict', action='store_true', help='refuse if heavy work is running outside gentle')
    ap.add_argument('--log'); ap.add_argument('--marker'); ap.add_argument('--cwd')
    ap.add_argument('--log-append', action='store_true', help='keep what the log already holds (default: this run only)')
    ap.add_argument('--env', action='append', help='K=V for the command')
    ap.add_argument('--sha256'); ap.add_argument('--sha256-from')
    ap.add_argument('--tries', type=int, default=80)
    ap.add_argument('--last', type=int, default=20); ap.add_argument('--hours', type=float, default=6)
    ap.add_argument('--clean-temp', action='store_true')
    argv = sys.argv[1:]
    cmd = []
    if '--' in argv:
        i = argv.index('--'); cmd = argv[i + 1:]; argv = argv[:i]
    a = ap.parse_args(argv)
    if a.mode in ('run', 'pip', 'wheel', 'fetch') and not a.preset:
        a.preset = {'pip': 'install', 'wheel': 'install', 'fetch': 'download'}.get(a.mode)
    settle(a)
    if a.mode == 'headroom':
        n, avail, cores = headroom(a.per_gb, a.floor_gb, a.most)
        print(f'GENTLE-HEADROOM {avail} GB available, floor {a.floor_gb} + 2 margin, {a.per_gb} GB a worker, {cores} cores -> {n} workers')
        print(n); return
    if a.mode == 'release':
        release_ram(why='the button, pressed by hand'); return
    if a.mode == 'preflight':
        do_preflight(a)
    elif a.mode == 'ledger':
        do_ledger(a)
    elif a.mode == 'postmortem':
        do_postmortem(a)
    elif a.mode == 'run':
        if not cmd:
            ap.error('run needs -- <command>')
        do_run(a, cmd)
    elif a.mode == 'pip':
        do_pip(a, a.args[0], cmd)
    elif a.mode == 'wheel':
        do_wheel(a, a.args[0], a.args[1])
    elif a.mode == 'fetch':
        do_fetch(a, a.args[0], a.args[1])


if __name__ == '__main__':
    main()
