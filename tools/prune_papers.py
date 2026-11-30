#!/usr/bin/env python3
"""Papers reviewed by READING THEIR TITLES (2026-11-04): what fetch_papers2.py's title search swept in that is not about
the work's architecture or excavation is removed (its PDF deleted), and misfiled ones are moved.
  python tools/prune_papers.py
Removed, with the reason recorded in assets_src/papers/PRUNED.json (so a later crawl does not bring them back):
a 1924 eugenics tract ('Racial Realities in Europe'), Cervantes' Numancia plays and a Spanish ironclad called Numancia,
'Ireland: Ur of the Chaldees', a Javanese scripture, anti-papal polemic, Penn's Nippur tablets filed under Babylon,
Manx coinage filed under a Neolithic cairn, Raleigh's History of the World, an Old Masters exhibition catalogue...
"""
import json
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
P = os.path.join(ROOT, "assets_src", "papers")
OFF = {
    "The early renaissance": "art essays, not Pergamon", "The two Babylons": "anti-papal polemic", "History, prophecy and the monuments": "general Bible history",
    "Surat brasih": "a Javanese scripture, not Bassae", "Religion & Art": "general art history", "Connection Of The Old And New Testaments": "Bible history",
    "Met Original Wilkinson Album": "unidentified album", "An Universal History": "18th-c. world history", "The History Of The World": "Raleigh's world history",
    "Babylonian Expedition of the University of Pennsylvania": "Nippur, not Babylon", "Babylonian expedition of the University of Pennsylvania": "Nippur, not Babylon",
    "fragata Numancia": "a ship", "La vuelta al mundo en La Numancia": "a ship", "Novelas y teatro": "fiction", "Comedias y entremeses": "Cervantes' plays",
    "Episodios nacionales": "a novel", "Sermons of Isaiah": "sermon illustration", "CABOUN": "unidentified", "Le Népal": "Nepal, not Kizil",
    "Exhibition of works by the old masters": "an exhibition catalogue", "Ireland": "Ireland, not Ur", "The Bible and the spade": "general",
    "Kir = Ur": "a Bible-geography tract", "Asia v27": "a magazine issue", "Currency Of The Isle Of Man": "coinage, not the cairn",
    "mound of Gezer": "Gezer, not Jericho", "Racial Realities": "a eugenics tract", "Ancient Life in Kentucky": "Kentucky",
}
# 2026-11-04, the --extra top-up read the same way: namesakes and off-topic hits of field-qualified queries
OFF.update({
    "Godfrey of Bulloigne": "Tasso's poem ('The Recovery of Jerusalem'), not Jericho", "Nordpolfahrt": "Karl Koldewey's Arctic voyage (the namesake)",
    "Nordpolarfahrt": "Karl Koldewey's Arctic voyage (the namesake)", "German Arctic expedition": "Karl Koldewey's Arctic voyage (the namesake)",
    "Streitgedichte": "sixteenth-century polemic verse", "Itinerare auf der insel Lesbos": "Robert Koldewey on Lesbos, not Babylon",
    "Monumenta de insula": "charters and chronicles of the Isle of Man, not the cairn", "Monuments modernes de la Perse": "Islamic-era monuments, not Persepolis",
    "Ur Excavations texts": "tablet copies (UET), and every volume is after 1928 whatever archive.org's year says",
})
# a volume whose true date is after 1928 (archive.org's year field was wrong): not public domain in the US
AFTER_1928 = {
    "urexcavations186385join": "Ur Excavations II, the Royal Cemetery text (1934)", "ur-excavations-ii.-the-royal-cemetery-plates": "Ur Excavations II, plates (1934)",
    "ur-excavations-ii.-the-royal-cemetery-": "Ur Excavations II (1934)", "ur-excavations-iv.-the-early-periods": "Ur Excavations IV (1956)",
    "ur-excavations-vii.-the-old-babylonian-period": "Ur Excavations VII (1976)", "scriptaminoawrit02evanuoft": "Scripta Minoa II (1952)",
}
# second copies of ONE-volume books, by id (2026-11-04). A title rule is not enough: Olympia, the Antiquities of Athens,
# the Palace of Minos and Dennis's Etruria are multi-volume and share one title (an automatic title+year rule removed
# their volumes once; tools/_stage/restore_papers.py put them back).
DUPLICATE = {i: "another copy of a one-volume book already kept" for i in (
    "jstor-105348", "paper-doi-10_1098_rstl_1759_0004", "recoveryjerusal00fundgoog", "buriedcityofeast00buckrich", "buriedcityeastn00buckgoog",
    "ancientcrossesa00bliggoog", "bub_gb_ulqHQOdklNMC", "illustratednote00kermgoog", "bub_gb_NTmFAAAAIAAJ", "excavationsatbab0000robe",
    "bwb_KV-541-759", "adictionarymank01creggoog")}
# sitting 4 (the 1930 window, --extra3), read title by title; PEF volumes judged by counting Jericho in their full text
DUPLICATE.update({i: "another copy of a one-volume book already kept" for i in (
    "in.gov.ignca.33908", "in.ernet.dli.2015.175502", "in.ernet.dli.2015.529792", "dli.ernet.107191", "urofchaldees0000cleo_v0v6",
    "urofchaldeesreco0000cleo", "urofchaldees0000cleo_n6e6", "historyofbabylon00king", "in.ernet.dli.2015.32180", "historyofbabylon0000king",
    "in.ernet.dli.2015.183308", "in.ernet.dli.2015.279346", "bub_gb_IuxtAAAAMAAJ", "in.ernet.dli.2015.286323")})
DUPLICATE.update({
    "in.gov.ignca.11918": "Curzon's volume 1 (northern Persia); Persepolis is in volume 2, kept",
    "in.ernet.dli.2015.69515": "Curzon's volume 1 (northern Persia); Persepolis is in volume 2, kept",
    "paper-doi-10_1038_007378a0": "a short review of Naenia Cornubiae in Nature, not the book (kept)",
    "paper-doi-10_1038_007337b0": "a short review of Naenia Cornubiae in Nature, not the book (kept)",
    **{f"quarterlystateme{n}pale": "a general Palestine quarterly: Jericho only in passing (full text counted, 2026-11-04)" for n in ("19", "32", "33", "37", "38")},
})
MOVE = {"Die Akropolis von Athen": "parthenon"}


def norm(t):
    return "".join(ch for ch in (t or "").lower() if ch.isalnum())[:48]


def main():
    f = os.path.join(P, "PAPERS2.json")
    rows = json.load(open(f, encoding="utf-8"))
    keep, pruned = [], []
    for r in rows:
        t = r.get("title") or ""
        why = next((v for k, v in OFF.items() if k.lower() in t.lower()), None)
        why = why or next((v for k, v in AFTER_1928.items() if r["id"].startswith(k)), None)
        why = why or DUPLICATE.get(r["id"])
        if why:
            pruned.append({"work": r["work"], "id": r["id"], "title": t, "why": why})
            if r.get("pdf") and os.path.exists(os.path.join(ROOT, r["pdf"])):
                os.remove(os.path.join(ROOT, r["pdf"]))
            continue
        for k, w in MOVE.items():
            if k.lower() in t.lower() and r["work"] != w:
                old = r.get("pdf")
                r["work"] = w
                if old and os.path.exists(os.path.join(ROOT, old)):
                    new = f"assets_src/papers/{w}/{os.path.basename(old)}"
                    os.makedirs(os.path.dirname(os.path.join(ROOT, new)), exist_ok=True)
                    os.replace(os.path.join(ROOT, old), os.path.join(ROOT, new)); r["pdf"] = new
        keep.append(r)
    json.dump(keep, open(f, "w", encoding="utf-8"), indent=1, ensure_ascii=False)
    old = json.load(open(os.path.join(P, "PRUNED.json"), encoding="utf-8")) if os.path.exists(os.path.join(P, "PRUNED.json")) else []
    json.dump(old + pruned, open(os.path.join(P, "PRUNED.json"), "w", encoding="utf-8"), indent=1, ensure_ascii=False)
    print("kept", len(keep), "pruned", len(pruned))


if __name__ == "__main__":
    main()
