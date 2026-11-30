#!/usr/bin/env python3
"""The ancient scores (v1.50): genuine surviving ancient melodies as MIDI, from Wikimedia Commons, by NAME, with their
licence read from Commons itself (never assumed). Public domain / CC0 / CC BY only; anything else is refused.

  python tools/fetch_ancient_music.py      -> assets_src/music_ancient/<file> + PROVENANCE.json
                                             -> live/assets/music/ancient/<id>.mid (lowercase, itch-clean)

The melodies are ancient (public domain everywhere); a transcription file is someone's work, so its own Commons
licence is what is checked. Slow on purpose (Wikimedia rate limits): one request, then a pause.
"""
import json
import os
import re
import sys
import time
import urllib.parse
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'assets_src', 'music_ancient')
LIVE = os.path.join(ROOT, 'live', 'assets', 'music', 'ancient')
UA = 'ALTARCATION-asset-fetch/1.50 (DPS game jam; provenance kept; no login)'
API = 'https://commons.wikimedia.org/w/api.php'
OK = re.compile(r'^(public domain|pd\b|pd-|cc0|cc by(?!-sa)(?!-nc)(?!-nd)[ -]?\d)', re.I)

# id -> Commons file. Chosen by reading each file's description page (2026-11-05 survey).
PIN = {
    'seikilos': 'File:Seikilos.mid',
    'delphic1': 'File:1st delphic hymn.mid',
    'delphic1b': 'File:Primeiro Hino Délfico.mid',
}


def get(params, tries=6):
    params = {**params, 'format': 'json', 'formatversion': '2', 'maxlag': '5'}
    req = urllib.request.Request(API + '?' + urllib.parse.urlencode(params), headers={'User-Agent': UA})
    for k in range(tries):
        try:
            with urllib.request.urlopen(req, timeout=40) as r:
                return json.load(r)
        except urllib.error.HTTPError as e:
            time.sleep(20 * (k + 1) if e.code == 429 else 4)
        except Exception:
            time.sleep(4)
    return {}


def main():
    os.makedirs(SRC, exist_ok=True)
    os.makedirs(LIVE, exist_ok=True)
    prov_path = os.path.join(SRC, 'PROVENANCE.json')
    prov = json.load(open(prov_path, encoding='utf-8')) if os.path.exists(prov_path) else {}
    only = set(sys.argv[1:])
    for pid, title in PIN.items():
        if only and pid not in only:
            continue
        d = get({'action': 'query', 'titles': title, 'prop': 'imageinfo', 'iiprop': 'url|extmetadata|size|sha1'})
        pg = (d.get('query') or {}).get('pages') or [{}]
        ii = (pg[0].get('imageinfo') or [{}])[0]
        em = ii.get('extmetadata') or {}
        val = lambda k: re.sub(r'<[^>]+>', '', (em.get(k) or {}).get('value', '')).strip()
        lic = val('LicenseShortName')
        if not ii.get('url') or not OK.match(lic):
            print('REFUSED', pid, title, repr(lic))
            continue
        req = urllib.request.Request(ii['url'], headers={'User-Agent': UA})
        data = urllib.request.urlopen(req, timeout=60).read()
        if data[:4] != b'MThd':
            print('NOT A MIDI', pid, title)
            continue
        fn = re.sub(r'[^a-z0-9._-]+', '_', title[5:].lower())
        open(os.path.join(SRC, fn), 'wb').write(data)
        open(os.path.join(LIVE, pid + '.mid'), 'wb').write(data)
        prov[pid] = {'commons': title, 'page': 'https://commons.wikimedia.org/wiki/' + urllib.parse.quote(title.replace(' ', '_')),
                     'url': ii['url'], 'licence': lic, 'author': val('Artist'), 'description': val('ImageDescription')[:600],
                     'bytes': len(data), 'sha1': ii.get('sha1'), 'fetched': time.strftime('%Y-%m-%d')}
        print('OK', pid, lic, len(data), 'bytes')
        json.dump(prov, open(prov_path, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)   # kept after every file
        time.sleep(4)
    json.dump(prov, open(prov_path, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8', errors='replace')
    main()
