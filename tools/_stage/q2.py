from pathlib import Path
p = Path("tools/fetch_papers2.py"); s = p.read_text(encoding="utf-8")
add = '''
# 2026-11-04: targeted top-ups for the thin works (NAMED reports, field-qualified), after the keyword crawl was
# read and pruned (tools/prune_papers.py). Run with --extra.
Q2 = {
    "bassae": ["title:(Apollotempel) AND title:(Bassae)", "title:(Phigaleian)", "title:(Phigalian)", "title:(Jupiter Panhellenius)", "title:(Phigalia)"],
    "numantia": ["title:(Numantia) AND creator:(Schulten)", "title:(Keltiberer)", "title:(Iberische Landeskunde)", "title:(Numancia) AND title:(excavaciones)"],
    "jericho": ["title:(Jericho) AND creator:(Sellin)", "title:(Recovery of Jerusalem)", "title:(Jericho) AND title:(excavation)", "title:(Jericho) AND title:(Ausgrabungen)"],
    "babylon": ["creator:(Koldewey)", "title:(ruins of Babylon) AND creator:(Rich)", "title:(Tempel von Babylon)", "title:(wieder erstehende Babylon)"],
    "cashtal": ["title:(Monumenta de insula Manniae)", "title:(Manx) AND title:(antiquities)", "title:(Isle of Man) AND title:(archaeolog*)", "title:(Manks)"],
    "ur": ["title:(Al-Ubaid)", "title:(Ur) AND title:(excavations)", "title:(Muqayyar)", "title:(Chaldaea) AND creator:(Loftus)"],
    "persepolis": ["title:(Persepolis) AND creator:(Stolze)", "title:(Persepolis) AND title:(Denkmäler)", "title:(Perse) AND creator:(Coste)", "title:(Persepolis) AND creator:(Texier)"],
    "kizil": ["title:(Bilderatlas) AND title:(Mittel-Asiens)", "title:(Hellas Spuren) AND title:(Ostturkistan)", "title:(Turfan) AND title:(Expedition)", "title:(Kultstätten) AND title:(Turkistan)"],
    "knossos": ["title:(Scripta Minoa)", "title:(Prehistoric tombs of Knossos)", "title:(Cretan pictographs)", "title:(Knossos) AND title:(excavations)"],
    "gobekli": ["title:(Urfa) AND title:(travels)", "title:(Edessa) AND title:(antiquities)"],
}
if "--extra" in sys.argv:
    Q = Q2
'''
anchor = "OPEN = {"
s = s.replace(anchor, add + "\n" + anchor, 1)
p.write_text(s, encoding="utf-8", newline="\n"); print("Q2 added")
