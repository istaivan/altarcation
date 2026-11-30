import re
from pathlib import Path
root = Path(__file__).resolve().parents[2]
# this file lives in tools/_pending, parents[1] is tools, parents[2] is project
root = Path(__file__).resolve().parents[2]
text = (root / "live" / "music-db.js").read_text(encoding="utf-8")
albums = {}
for m in re.finditer(r'"(title|hiscore|bgm\d+)"\s*:\s*\{([^}]+)\}', text):
    body = m.group(2)
    def g(k, body=body):
        mm = re.search(r'"%s"\s*:\s*"([^"]*)"' % k, body)
        return mm.group(1) if mm else ""
    albums.setdefault(g("album"), []).append((m.group(1), g("title"), g("catalogue"), g("release")))
print("ROOT", root)
print("SLOTS", sum(len(v) for v in albums.values()), "ALBUMS", len(albums))
for a, rows in albums.items():
    print("---", len(rows), a)
    for row in rows:
        print("   ", row)
