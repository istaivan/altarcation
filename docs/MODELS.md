# Ready-made 3D models of the three works (licence-checked candidates)

Douglas, 2026-11-03: "remember 3D models if they're ready-made would save us time", and licensed fan
interpretations are fine. Sketchfab and MyMiniFactory both need a logged-in account to download, so these
wait for Douglas's own login (no credential is ever stored in this project). Drop a downloaded `.glb` into
`live/assets/models/` with a `.provenance.json` beside it; the vendored loaders (`live/vendor/jsm/GLTFLoader.js`,
`STLLoader.js`, three r160) are already in the tree.

| Work | Model | Licence (as read 2026-11-03) | Use | Status |
|---|---|---|---|---|
| Lion Hunt | "The royal Lion Hunt of Ashurbanipal", danielpett (Sketchfab 883f5e7e…) | **CC BY 4.0**, downloadable | a real photogrammetry slab as wall geometry in the RELIEF look | needs Douglas's Sketchfab login |
| Lion Hunt | "The royal Lion Hunt of Ashurbanipal" (Sketchfab 3dc72e28…) | listed CC0 in a search snapshot: re-check on the page | same | check licence |
| Lion Hunt | "Hunting lions" (Sketchfab dbdcc721…) | unread | creature relief | check licence |
| Lion Hunt | Scan the World: "Lion is released from a cage", "Ashurbanipal hunting donkeys" (MyMiniFactory 282434, 282987) | unread (STW is usually free; check each) | onager/lion figures | check licence |
| Pergamon | Scan the World × SMK: Athena group | unread | the Athena group as a 3D frieze piece | check licence |
| Pergamon | Ancient World 3D (SMK Copenhagen cast) | CC BY-NC-SA | — | **excluded** (NC/SA) |
| Pergamon | SMB / Fraunhofer high-res altar scan (3d.smb.museum/pergamonaltar) | not stated | reference only | ask SMB |
| Olympia | West pediment (Sketchfab be713219…), Digital Sculpture Project (digitalsculpture.org/olympia) | unread | pediment figures | check licence |
| Olympia | the temple itself | none clean found | **built here instead** from Curtius & Adler's measured plan (`tools/gen_cad.py`, `live/src/scene.js`) | done (procedural, measured) |

Rule: a model enters the game only with its licence read on its own page (POLYASSET "Closer to real" MUST 1).
CC BY needs the credit on the itch page and in the credits; NC / SA / ND are out (Steam uplift).

## Modular animal references (2026-11-04, the cortex sitting; licences read on their own pages)

These are NOT end-states and never reach the glass as themselves: the game's figures stay cut from the
eighteen works. They are proportion/skeleton references for DPS Cortex (`body3d` joint graphs,
`primitives`), composited into plot-specific bodies. No login is needed for any of them, which keeps
ask 27 intact. Meaty Tesseract's own documentation was checked first: it scraped **no** 3D repository —
its animals began as Rosebud 2D reference pictures and were rebuilt in code as extruded primitive
composites (`Meaty Tesseract/live/MeatAnimals.js`, `MeatPedia.js`); the README there says 100%
procedural. What Meaty actually supplies is that in-code proportion table and its context (animals
bouncing and colliding inside the game's cube, title and play alike), both now in Cortex 2.00.

| Source | Licence (read 2026-11-04) | Worth pulling, and for what | Status |
|---|---|---|---|
| Quaternius **Ultimate Animated Animal Pack** (quaternius.com/packs/ultimateanimatedanimals.html) | **CC0** on the pack page; 12 animals, FBX/OBJ/glTF/Blend, Walk/Gallop/Attack/Death clips | the best modular set: real skeletons to measure joint inter-relations against | **Eight pulled** to `assets_src/models_cc0/` by `tools/harvest_cc0.py` (gentle, one at a time, 2026-11-04): Wolf (986,712 B, 51 joints), Bull (42), Horse (50), Deer (46), Stag (38), Donkey (50), Cow (42), Fox (51) — every one with a `.provenance.json` (sha256, CC0, pack page) and a `.measure.json` from `tools/measure_glb.py`; integrity re-verified 8/8 (glTF magic + sha). Wanted-for map lives in `harvest_index.json` (aurochs/lamassu body, quadriga/centaur, Ceryneian hind, Irish elk antlers, onager, Geryon's cattle, foxes). Measurement-only: proportions feed DPS Cortex primitives/composites; no harvested model reaches the glass as itself |
| Kenney **Cube Pets** + Animal Pack (kenney.nl/assets/cube-pets) | **CC0** on the asset page; GLB, animated | blocky proportions at exactly the game's voxel grade; a second opinion on part sizes | candidate, not pulled (Meaty's table already covers this register) |
| Smithsonian Open Access 3D (si.edu) | **CC0** per model | real scanned animals and antiquities; heavy museum meshes, so reference only | candidate for a specific work's figure when no honest cut-out exists |
| three.js example birds (Parrot/Flamingo/Stork.glb, mirada) + morph Horse | three.js repo (MIT library; models long shipped with the examples) | wing proportions and a morph-target gallop cycle to compare phase offsets | candidate; read the repo licence file at pull time |
| Poly Pizza mirrors of Quaternius | per-model page licence (the Quaternius ones are CC0) | one-model direct GLB links without a pack download | used for the Wolf above; always re-read the model page licence |
