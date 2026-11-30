#!/usr/bin/env python3
"""The sung lines (v1.50): an ancient song's own words, sung by the NPC who plays it, on the melody the instrumental
plays (the same MIDI, the same tempo), so the two start together and keep together (MusicManager -> cueStarted).

HOW (a placeholder in the Voice Ledger's own house sound; Douglas's talent replaces it by id, as for any line):
  1. each syllable is spoken by eSpeak NG from phonemes ([[...]]: a lone Greek letter would be read out by its NAME);
  2. an LPC analysis of it (order 18, 30 ms frames every 5 ms) keeps the mouth (the vocal tract) and throws the
     speaking pitch away;
  3. it is sung again: a band-limited pulse train at the note's own pitch (a 40 ms glide between the notes of a
     melisma, a late 5 Hz vibrato, a little breath) through those filters; consonants keep their own length and the
     vowel is held to fill the notes;
  4. each syllable is placed at its first note's time in the MIDI, so the line is exactly as long as one pass.
This is a vocoder's chant (a Speak & Spell singing), on purpose: the game's voices are digitized.

  python tools/gen_song.py song_seikilos     (writes tools/_stage/voice/song_seikilos.sung.wav to listen to)
gen_voice.py calls sing(line_id, sr) for every ledger line whose fx is "sung".
"""
import os
import subprocess
import sys
import wave

import numpy as np
from scipy.signal import lfilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
STAGE = os.path.join(ROOT, 'tools', '_stage', 'voice')
ESPEAK_DIR = r"D:\toolchains\espeak-ng\eSpeak NG"
ESPEAK = os.path.join(ESPEAK_DIR, "espeak-ng.exe")
FS = 16000

# Seikilos (Koine of the 1st c. CE as West sings it: zeta z, phi p(h), ai E, ei i:, eta e:, upsilon y, ou u:),
# syllable by syllable, with the number of melody notes each one carries (the score's slurs; 37 notes in all)
SONGS = {
    'song_seikilos': {
        'midi': os.path.join(ROOT, 'live', 'assets', 'music', 'ancient', 'seikilos.mid'), 'tempo': 0.82, 'octave': -1, 'voice': 'de',
        'syll': [('ho:', 1), ('son', 1), ('ze:s', 1), ('pE', 3), ('nu:', 1),
                 ('me:', 1), ('den', 1), ('ho', 1), ('lo:s', 2), ('sy:', 1), ('ly', 1), ('pu:', 2),
                 ('pros', 1), ('o', 1), ('li', 1), ('gon', 1), ('es', 2), ('ti', 1), ('to', 1), ('ze:n', 2),
                 ('to', 1), ('te', 1), ('los', 1), ('ho', 1), ('kro', 1), ('nos', 1), ('ap', 1), ('E', 1), ('ti:', 3)],
    },
}


def midi_notes(path, tempo):
    """the melody's notes (seconds, at the instrumental's tempo), read by the game's own parser (node + mousike.js)"""
    js = ("import fs from 'node:fs'; import('file:///" + ROOT.replace('\\', '/') + "/live/src/mousike.js').then(m => {"
          " const sc = m.notesOf(m.parseSMF(fs.readFileSync(process.argv[1])), { tempo: " + str(tempo) + " });"
          " console.log(JSON.stringify(sc.notes.map(n => [n.t, n.d, n.key]))); });")
    out = subprocess.run(['node', '--input-type=module', '-e', js, path], capture_output=True, text=True, check=True)
    return [tuple(n) for n in __import__('json').loads(out.stdout.strip().splitlines()[-1])]


def speak(ph, voice):
    os.makedirs(STAGE, exist_ok=True)
    wav = os.path.join(STAGE, '_syl.wav')
    subprocess.run([ESPEAK, f"--path={ESPEAK_DIR}", "-v", voice, "-s", "110", "-p", "40", "-w", wav, "[[" + ph + "]]"],
                   check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    with wave.open(wav, 'rb') as w:
        sr, n = w.getframerate(), w.getnframes()
        x = np.frombuffer(w.readframes(n), dtype='<i2').astype(np.float64) / 32768
    x = np.interp(np.linspace(0, len(x) - 1, int(len(x) * FS / sr)), np.arange(len(x)), x)
    nz = np.nonzero(np.abs(x) > 0.01)[0]   # trim the silence eSpeak leaves round a word
    return x[max(0, nz[0] - 40):nz[-1] + 40] if len(nz) else x


def lpc(frame, order=18):
    r = np.correlate(frame, frame, 'full')[len(frame) - 1:len(frame) + order]
    if r[0] <= 1e-9:
        return np.r_[1.0, np.zeros(order)], 0.0
    r[0] *= 1.0001
    a = np.zeros(order + 1); a[0] = 1.0; e = r[0]
    for i in range(1, order + 1):
        k = -(r[i] + np.dot(a[1:i], r[i - 1:0:-1])) / e
        a[1:i + 1] = a[1:i + 1] + k * np.r_[a[i - 1:0:-1], 1.0]
        e *= (1 - k * k)
        if e <= 0:
            break
    return a, np.sqrt(max(e, 0))


def analyse(x, win=480, hop=80):
    # voicing is judged on the plain signal by PERIODICITY (the normalised autocorrelation peak in the singing range)
    # and loudness against the syllable's own loudest frame; zero crossings on the pre-emphasised signal called most
    # vowels unvoiced (measured 2026-11-05: 'ze:s' and 'pE' had no voiced frame at all, and were sung as a whisper)
    e = np.r_[x[0], x[1:] - 0.94 * x[:-1]]   # pre-emphasis, for the LPC only
    w = np.hanning(win)
    starts = list(range(0, max(1, len(x) - win), hop))
    rms = [np.sqrt(np.mean(x[s:s + win] ** 2)) for s in starts]
    top = max(rms) if rms else 1
    lo, hi = int(FS / 400), int(FS / 70)
    frames = []
    for s, r in zip(starts, rms):
        a, g = lpc(e[s:s + win] * w)
        seg = x[s:s + win] - np.mean(x[s:s + win])
        ac = np.correlate(seg, seg, 'full')[len(seg) - 1:]
        per = (np.max(ac[lo:hi]) / ac[0]) if ac[0] > 1e-9 and len(ac) > hi else 0
        frames.append((a, g, per > 0.45 and r > 0.12 * top))
    return frames


def sing_syllable(x, notes, voice_vib=True, hop=80):
    """x: the spoken syllable; notes: [(dur_s, f0)] it must fill. Returns the sung samples at FS."""
    fr = analyse(x)
    if not fr:
        return np.zeros(int(sum(d for d, _ in notes) * FS))
    voiced = [i for i, f in enumerate(fr) if f[2]]
    v0, v1 = (voiced[0], voiced[-1]) if voiced else (len(fr) // 3, 2 * len(fr) // 3)
    total = int(sum(d for d, _ in notes) * FS / hop)
    onset, coda = v0, len(fr) - 1 - v1
    if onset + coda + 4 > total:   # shorter than speech: squeeze the consonants too
        k = max(0.2, (total - 4) / max(1, onset + coda)); onset, coda = int(onset * k), int(coda * k)
    mid = max(4, total - onset - coda)
    # the frame each output hop reads
    idx = [int(i * v0 / max(1, onset)) for i in range(onset)] + [v0 + int(i * (v1 - v0 + 1) / mid) for i in range(mid)] + [v1 + 1 + int(i * (len(fr) - 1 - v1) / max(1, coda)) for i in range(coda)]
    idx = [min(len(fr) - 1, i) for i in idx]
    # the pitch at each output sample: the notes in turn, a 40 ms glide between, a late gentle vibrato
    n = len(idx) * hop
    f0 = np.zeros(n); pos = 0
    for k, (d, f) in enumerate(notes):
        m = int(d * FS) if k < len(notes) - 1 else n - pos
        f0[pos:pos + m] = f; pos += m
    g = int(0.04 * FS); f0s = np.copy(f0)
    for i in range(1, n):
        if f0[i] != f0[i - 1]:
            a0, b0 = f0[i - 1], f0[i]; j1 = min(n, i + g); f0s[i:j1] = a0 + (b0 - a0) * (np.arange(j1 - i) / max(1, j1 - i))
    t = np.arange(n) / FS
    if voice_vib:
        f0s *= 2 ** ((14 * np.sin(2 * np.pi * 5.0 * t) * np.clip((t - 0.35) / 0.4, 0, 1)) / 1200)
    ph = np.cumsum(f0s / FS)
    # a band-limited pulse: the sum of harmonics under 6 kHz (a glottal-ish tilt)
    exc = np.zeros(n)
    for h in range(1, 40):
        lim = (h * f0s) < 6000
        if not lim.any():
            break
        exc += lim * np.sin(2 * np.pi * h * ph) / (h ** 0.6)
    exc /= np.max(np.abs(exc)) or 1
    noise = np.random.default_rng(404).standard_normal(n) * 0.35
    out = np.zeros(n); zi = np.zeros(18)
    for b, fi in enumerate(idx):
        a, gain, v = fr[fi]
        s = slice(b * hop, (b + 1) * hop)
        src = exc[s] * 0.9 + noise[s] * 0.04 if v else noise[s]
        y, zi = lfilter([gain], a, src, zi=zi * 1.0)
        out[s] = y
    out = lfilter([1.0], [1.0, -0.94], out)   # de-emphasis
    fade = int(0.012 * FS)
    if len(out) > 2 * fade:
        out[:fade] *= np.linspace(0, 1, fade); out[-fade:] *= np.linspace(1, 0, fade)
    return out


def sing(line_id, sr_out):
    S = SONGS[line_id]
    notes = midi_notes(S['midi'], S['tempo'])
    need = sum(c for _, c in S['syll'])
    if need != len(notes):
        raise SystemExit(f"{line_id}: the syllables carry {need} notes but the MIDI has {len(notes)}")
    end = max(t + d for t, d, _ in notes)
    out = np.zeros(int((end + 0.6) * FS))
    k = 0
    for ph, c in S['syll']:
        grp = notes[k:k + c]; k += c
        t0 = grp[0][0]
        span = [(grp[i + 1][0] - grp[i][0]) if i < c - 1 else grp[i][1] * 0.96 for i in range(c)]
        y = sing_syllable(speak(ph, S['voice']), [(d, 440 * 2 ** ((key + 12 * S['octave'] - 69) / 12)) for d, (_, _, key) in zip(span, grp)])
        a = int(t0 * FS)
        out[a:a + len(y)] += y[:max(0, len(out) - a)]
    out /= np.max(np.abs(out)) or 1
    out *= 0.89
    if sr_out != FS:
        out = np.interp(np.linspace(0, len(out) - 1, int(len(out) * sr_out / FS)), np.arange(len(out)), out)
    return out


if __name__ == '__main__':
    lid = sys.argv[1] if len(sys.argv) > 1 else 'song_seikilos'
    y = sing(lid, 22050)
    p = os.path.join(STAGE, lid + '.sung.wav')
    with wave.open(p, 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(22050); w.writeframes((np.clip(y, -1, 1) * 32767).astype('<i2').tobytes())
    print(lid, round(len(y) / 22050, 2), 's ->', p)
