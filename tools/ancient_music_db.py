#!/usr/bin/env python3
"""The ancient pieces' entries for the DPS Music System (v1.50): live/music-ancient.js (window.ALTAR_ANCIENT_DB).

  python tools/ancient_music_db.py

Each piece: what it is, where and when it was made, where the stone or papyrus is now, who made the MIDI and under
what licence (read from assets_src/music_ancient/PROVENANCE.json, never hand-typed), and how it is ARRANGED for the
ancient instruments (live/src/mousike.js). MusicManager.js shuffles them among the catalogue and puts the credits on the
hover label; the game cues them at their plot moments (game.js musicCue).
"""
import json
import os
import struct

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PROV = os.path.join(ROOT, 'assets_src', 'music_ancient', 'PROVENANCE.json')
OUT = os.path.join(ROOT, 'live', 'music-ancient.js')

PIECES = {
    'seikilos': {
        'title': 'Epitaph of Seikilos',
        'maker': 'Seikilos, for Euterpe',
        'made': 'Tralles, Asia Minor; 1st c. CE (dating debated)',
        'object': 'marble grave stele, National Museum of Denmark, Copenhagen (inv. 14897)',
        'words': 'Ὅσον ζῇς, φαίνου· μηδὲν ὅλως σὺ λυποῦ· πρὸς ὀλίγον ἐστὶ τὸ ζῆν, τὸ τέλος ὁ χρόνος ἀπαιτεῖ.',
        'played': 'lyra, then aulos, then both over the drone',
        'arr': {'tempo': 0.82, 'gap': 1.4, 'room': {'rt60': 1.6, 'wet': 0.2}, 'passes': [
            {'parts': [{'instr': 'lyra', 'gain': 1.0, 'pan': -0.1}]},
            {'parts': [{'instr': 'lyra', 'gain': 0.8, 'pan': -0.3}, {'instr': 'aulos', 'gain': 0.62, 'pan': 0.3}]},
            {'parts': [{'instr': 'aulos', 'gain': 0.7, 'pan': 0.15}, {'instr': 'lyra', 'gain': 0.7, 'pan': -0.35, 'oct': -1}], 'drone': {'gain': 0.22}},
        ]},
    },
    'delphic1': {
        'title': 'First Delphic Hymn to Apollo (paean)',
        'maker': 'Athenaios son of Athenaios ("an Athenian, son of an Athenian": name or ethnic, the scholars still argue)',
        'made': 'Delphi, 128 BCE, for the Athenian Pythaïs',
        'object': 'inscribed on the south wall of the Athenian Treasury at Delphi (Delphi Archaeological Museum)',
        'words': '',
        'played': 'kithara and aulos together (heterophony), the drone beneath',
        'arr': {'tempo': 0.9, 'gap': 1.6, 'room': {'rt60': 2.2, 'wet': 0.24}, 'passes': [
            {'parts': [{'instr': 'kithara', 'chs': [0], 'gain': 1.0, 'pan': -0.25}, {'instr': 'aulos', 'chs': [1], 'gain': 0.55, 'pan': 0.3}], 'drone': {'gain': 0.18}},
            {'parts': [{'instr': 'aulos', 'chs': [1], 'gain': 0.75, 'pan': 0.2}, {'instr': 'kithara', 'chs': [0], 'gain': 0.8, 'pan': -0.3, 'oct': -1}], 'drone': {'gain': 0.24}},
        ]},
    },
    'delphic1b': {
        'title': 'First Delphic Hymn, on the hydraulis',
        'maker': 'Athenaios son of Athenaios; the water organ after Ktesibios of Alexandria',
        'made': 'Delphi, 128 BCE (in 90 BCE Antipatros of Eleutherna won at Delphi on the hydraulis: an inscription)',
        'object': 'the hymn: the Athenian Treasury, Delphi; the organ: Hero, Pneumatica 1.42; the Aquincum organ (228 CE)',
        'words': '',
        'played': 'hydraulis (three ranks), krotala',
        'arr': {'tempo': 0.95, 'gap': 1.2, 'room': {'rt60': 2.6, 'wet': 0.28}, 'passes': [
            {'parts': [{'instr': 'hydraulis', 'gain': 1.0, 'pan': 0}]},
            {'parts': [{'instr': 'hydraulis', 'gain': 0.9, 'pan': -0.1}, {'instr': 'syrinx', 'tracks': [1], 'oct': 1, 'gain': 0.35, 'pan': 0.35}], 'beat': {'instr': 'krotala', 'every': 0.77, 'accent': 5, 'gain': 0.35}},
        ]},
    },
    # No Gothic notation survives. The shape is the one the old writers leave room for: Tacitus, Germania 3,
    # a low roar that swells (the barditus, shields at the mouth), and Jordanes saying the Goths sang their
    # ancestors. The pitches are ours. A minor third is the whole tune. It is not a recovered score.
    'gutthiuda': {
        'composed': True,
        'title': 'A Gothic drone',
        'maker': 'composed for ALTARCATION',
        'made': 'no Gothic notation survives; the shape is Tacitus, Germania 3, and Jordanes on ancestral song',
        'object': 'none. There is no stone and no score.',
        'words': 'saggws. saggws. sa þiudans standiþ.',
        'played': 'a drone under four notes, slow, on the lyre this game already has',
        'source': 'Tacitus, Germania 3 (the barditus); Jordanes, Getica (ancestral song). The notes were written here.',
        'arr': {'tempo': 0.72, 'gap': 0.8, 'seed': 16, 'room': {'rt60': 2.4, 'wet': 0.22}, 'passes': [
            {'parts': [{'instr': 'aulos', 'chs': [1], 'gain': 0.55, 'pan': 0}], 'drone': {'instr': 'aulos', 'gain': 0.2}},
            {'parts': [{'instr': 'lyra', 'chs': [0], 'gain': 0.85, 'pan': -0.15}, {'instr': 'aulos', 'chs': [1], 'gain': 0.4, 'pan': 0.2}], 'drone': {'instr': 'aulos', 'gain': 0.28}},
        ]},
    },
    'limenios': {
        'read': True,
        'title': "Limenios, the opening",
        'maker': 'Jan, Musici scriptores graeci, supplement 1899, p. 23',
        'made': '128 BCE, the second Delphic hymn. The opening bars, read twice from that page.',
        'object': 'the Athenian Treasury at Delphi',
        'words': "Ἴτ' ἐπὶ τηλέσκοπον τάνδε Παρνασίαν, δικώρυφον κλειτύν.",
        'played': 'the vocal line on the lyre. No piano part.',
        'source': 'Jan, supplement 1899, p. 23. Vocal line only. The 1897 piano accompaniment was not used.',
        'arr': {'tempo': 0.85, 'gap': 0.3, 'seed': 23, 'room': {'rt60': 2.2, 'wet': 0.18}, 'passes': [
            {'parts': [{'instr': 'lyra', 'chs': [0], 'gain': 0.9, 'pan': 0}]},
        ]},
    },
    'sun': {
        'read': True,
        'title': 'Mesomedes, Hymn to the Sun, lines 7 and 8',
        'maker': 'Jan, Musici scriptores graeci, supplement 1899, p. 49',
        'made': "Hadrian's time. Later than 404. The staff on that page begins at line 7.",
        'object': 'none. The hymn is from the manuscripts.',
        'words': 'Χιονοβλεφάρου πάτερ Ἀοῦς, ῥοδόεσσαν ὃς ἄντυγα πώλων.',
        'played': 'the vocal line on the lyre',
        'source': 'Jan, supplement 1899, p. 49, lines 7 and 8, read twice.',
        'arr': {'tempo': 0.8, 'gap': 0.3, 'seed': 7, 'room': {'rt60': 2.6, 'wet': 0.22}, 'passes': [
            {'parts': [{'instr': 'lyra', 'chs': [0], 'gain': 0.9, 'pan': 0}]},
        ]},
    },
    'nikkal': {
        'composed': True,
        'title': 'A guess toward Nikkal',
        'maker': 'composed for ALTARCATION',
        'made': 'the Hurrian hymn h.6 has no agreed pitches. This line is ours.',
        'object': 'a clay tablet from Ugarit. Its notes are not these.',
        'words': '',
        'played': 'four short phrases on the lyre',
        'source': 'No pitch reading was copied. The voice says it is a guess.',
        'arr': {'tempo': 0.7, 'gap': 0.4, 'seed': 6, 'room': {'rt60': 1.8, 'wet': 0.16}, 'passes': [
            {'parts': [{'instr': 'lyra', 'chs': [0], 'gain': 0.85, 'pan': 0}]},
        ]},
    },
}


# Jan, supplement 1899, p. 23. 5/8, one flat. The opening bars two readings agreed on.
# Each group is one slip: (midi note or 0 for a rest, eighths).
LIMENIOS = [
    [(70, 2), (69, 1), (67, 2), (69, 1), (0, 4)],
    [(67, 2), (64, 1), (64, 2), (0, 5)],
    [(64, 2), (62, 1), (64, 2), (62, 1), (0, 4)],
    [(64, 2), (67, 1), (64, 2), (67, 1), (0, 4)],
]
# Jan, supplement 1899, p. 49, lines 7-8. 6/8, one flat. One bar to a slip.
SUN = [
    [(69, 1), (69, 1), (69, 2), (0, 2)],
    [(74, 1), (72, 1), (70, 2), (69, 1), (0, 1)],
    [(67, 1), (69, 1), (70, 2), (67, 1), (0, 1)],
    [(67, 3), (69, 2), (0, 1)],
]
# A guess. Not a reading of the Hurrian tablet. Four equal phrases.
NIKKAL = [
    [(62, 2), (64, 2), (65, 2), (64, 2)],
    [(62, 2), (60, 2), (62, 2), (58, 2)],
    [(57, 2), (58, 2), (60, 2), (62, 2)],
    [(60, 2), (58, 2), (57, 2), (55, 2)],
]


def melody_midi(groups):
    """One vocal line, channel 0. Equal groups, so four slips cut the file in four."""
    div = 96
    eighth = div // 2
    ev = [(0, -1, bytes([0xff, 0x51, 0x03, 0x0b, 0x71, 0xb0]))]  # quarter = 80
    tick = 0
    for group in groups:
        for key, eighths in group:
            dur = eighths * eighth
            if key:
                ev.append((tick, 1, bytes([0x90, key, 76])))
                ev.append((tick + dur, 0, bytes([0x80, key, 0])))
            tick += dur
    ev.append((tick, 2, bytes([0xff, 0x2f, 0x00])))
    ev.sort()
    body = bytearray()
    at = 0
    for t, _ord, data in ev:
        body += _vlq(t - at) + data
        at = t
    return b'MThd' + struct.pack('>IHHH', 6, 0, 1, div) + b'MTrk' + struct.pack('>I', len(body)) + bytes(body)


def _vlq(n):
    out = [n & 0x7f]
    n >>= 7
    while n:
        out.append((n & 0x7f) | 0x80)
        n >>= 7
    return bytes(reversed(out))


def gothic_midi():
    """A slow chant on D, up a minor third, and back, over a held D. One track, two channels."""
    div = 96
    notes = [(62, 4), (65, 2), (64, 2), (62, 4), (65, 2), (64, 2), (62, 8)]
    ev = [(0, 0, bytes([0xff, 0x51, 0x03, 0x0f, 0x42, 0x40]))]  # 60 bpm, and meta sorts first
    tick = 0
    for key, beats in notes:
        ev.append((tick, 1, bytes([0x90, key, 78])))
        ev.append((tick + beats * div, 1, bytes([0x80, key, 0])))
        tick += beats * div
    ev.append((0, 1, bytes([0x91, 50, 64])))
    ev.append((tick, 1, bytes([0x81, 50, 0])))
    ev.append((tick, 0, bytes([0xff, 0x2f, 0x00])))
    ev.sort()
    body = bytearray()
    at = 0
    for t, _ord, data in ev:
        body += _vlq(t - at) + data
        at = t
    trk = b'MTrk' + struct.pack('>I', len(body)) + bytes(body)
    hdr = b'MThd' + struct.pack('>IHHH', 6, 0, 1, div)
    return hdr + trk


def main():
    live = os.path.join(ROOT, 'live', 'assets', 'music', 'ancient')
    os.makedirs(live, exist_ok=True)
    raw = gothic_midi()
    melodies = {'gutthiuda': raw, 'limenios': melody_midi(LIMENIOS), 'sun': melody_midi(SUN), 'nikkal': melody_midi(NIKKAL)}
    for folder in (os.path.join(ROOT, 'assets_src', 'music_ancient'), live):
        os.makedirs(folder, exist_ok=True)
        for name, data in melodies.items():
            open(os.path.join(folder, name + '.mid'), 'wb').write(data)
    prov = json.load(open(PROV, encoding='utf-8')) if os.path.exists(PROV) else {}
    db = {}
    for pid, p in PIECES.items():
        if p.get('composed'):
            score = {'source': p['source'], 'page': '', 'licence': 'composed for ALTARCATION', 'author': 'ALTARCATION'}
            cue_only = True
        elif p.get('read'):
            score = {'source': p['source'], 'page': '', 'licence': 'public-domain edition, pitches read into our MIDI', 'author': p['maker']}
            cue_only = True
        else:
            pr = prov.get(pid)
            if not pr:
                print('no provenance for', pid, '(fetch it first): left out')
                continue
            score = {'source': 'Wikimedia Commons, ' + pr['commons'].replace('File:', ''), 'page': pr['page'], 'licence': pr['licence'],
                     'author': pr.get('author') or 'anonymous Commons contributor'}
            cue_only = False
        db['anc_' + pid] = {
            'ancient': True, 'cueOnly': cue_only, 'midi': 'assets/music/ancient/%s.mid' % pid,
            'title': p['title'], 'maker': p['maker'], 'made': p['made'], 'object': p['object'], 'words': p['words'], 'played': p['played'],
            'score': score, 'arr': p['arr'],
        }
    head = ('// ALTARCATION: the ancient pieces (v1.50). Written by tools/ancient_music_db.py from\n'
            '// assets_src/music_ancient/PROVENANCE.json. Do not hand-type a link or a licence.\n')
    with open(OUT, 'w', encoding='utf-8', newline='\n') as f:
        f.write(head + 'window.ALTAR_ANCIENT_DB = ' + json.dumps(db, ensure_ascii=False, indent=1) + ';\n')
    print('ancient pieces', len(db), '->', os.path.relpath(OUT, ROOT))


if __name__ == '__main__':
    main()
