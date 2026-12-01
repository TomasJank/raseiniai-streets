# New picks: how 5004 Golf R32 and 5021 Lada 2107 were converted (2026-12-01), for the next ten

Commands, in order (C = research/assets/vehicles/cars4, S = your scratch folder, absolute paths for node):
1. `node $C/inspect.mjs glb/N.glb > S/insp.txt` and `node $C/view.mjs glb/N.glb S/v.jpg`: mesh names, materials, file units, which way the nose points (lamp/grille meshes), wheels one per mesh or both sides in one.
2. Add the entry to models.json (copy golf4_r32 / lada2107 / w201), then `OUT=S/conv/ node $C/convert.mjs key` (15 s). Never convert straight into pipeline/cars4 while iterating. `DEBUG=1` lists every part and lamp candidate (grep `cand`, `lamp`).
3. Snapshot: `git archive HEAD pipeline | tar -x -C S/trial`, `ln -s` research, refs into it, work/voice and work/build/v37.html into S/trial/work/. Copy S/conv/key* into S/trial/pipeline/cars4, merge fleet.json (keep convert.mjs's format: `JSON.stringify(sorted,null,1)+'\n'`), add `"key": 1` to that copy's mix.json, regenerate the credit line on the copy (credit.py resolves pipeline/ next to research/ by its own path, so run a copy of it whose ../../../../pipeline points at the snapshot, or add the author by hand: add_cars4.py asserts it), `sh S/trial/pipeline/build.sh S/trial.html`.
4. Sheets: `python3 $C/review_heads.py S/conv S/h.json key` then `node $C/review_newcars.mjs S/trial.html S/rev S/h.json` (16 views, ~10 s per car on the GPU; add e46_roh to h.json for a reference sheet). `sheet.mjs` gives every palette colour.
5. Not-in-the-page state = files in pipeline/cars4 + entry in fleet.json, key NOT in mix.json (as corolla_e100). Check: HEAD snapshot + those files built must `cmp` equal to a HEAD snapshot build (it did: 57,151,466 B both).
6. `sh work/runtests.sh S/trial.html cars4 cars2 carentry doors carpaint takepark fixcar perf3` (~12 min), and the same on the HEAD build. cars4 (allWheelsTurnAndSteer, wheelsStraight, detailedModelsSwitchByDistance, undersideClosed, undersideHiddenFromChase) and carentry (driverPoseEveryModelMH) loop over every model in the page: they are the ones that judge a new car.

Settings that mattered:
- Golf: paint is a flat material (`paintMat ^Paint2$`; `^Paint$` is the wheel centre caps); one mesh holds both tyres of an axle -> `split Tyre_low` (rims, brakes in other two-sided meshes are pulled into the wheel by the cylinder test without split).
- Lada: long axis on x with the nose at +x -> `flip 1` (check: fleet lamps with d=1 sit at +z). Textured lenses named *Glass* are forced to dark glass and then dropped as "clear lens over a light reflector", so the tail lamps came out white (reverse): `drop Rear_Reflector|Rear_Ligts` makes the lens a red tail lamp. Look at the rear by day for this on every car.
- Distant wheels at the default 100 triangles were broken polygons with black wedges at 60 m on both cars (worse than e46_roh's): `lod [11000, 1900], wheelLo 170` stays inside test_cars4's 2,600 cap and is visibly rounder.
- Lada: test_cars4 `allWheelsTurnAndSteer` failed with 20 body triangles left inside the wheel disc (brake/suspension parts only partly inside the tyre): `hub 1` fixed it. Read `wheelTrisLeftInBody` for your key in cars4.log.
- Interiors: `INT=4000 OUT=S/conv/ node convert.mjs key` writes only key_int.bin; view with work/cabin/intview.mjs (it reads the repo fleet.json; point it at yours). The Lada's cabin was real but its seats sit high: test_carentry `driverPoseEveryModelMH` failed (driver 13.1 cm into the cushion), so it is not shipped (fixing it is carentry code). Golf has two seats only. An INT run rewrites fleet.json from OUT: do it after the normal convert.
- Mercedes 5028 (w201) failed: one textured mesh with many UV islands; meshopt cannot reach 11,000 without large error (.015 = 6 cm dents; 12,600 + 700-tri wheels .004 still creased; 16,000 cleaner but over the 15,500 close-up cap). Its tow hitch stretched the length: `crop` on the file-unit z cut it. Watch the `reduce ... error` line: the fleet's bodies are .0007-.0014; above ~.003 look for dents before anything else.

What took time: the review script (a sheet tool that places a car, sets near/far geometry and lamps; `userData.base` is the base geometry, not a flag), finding why the Lada tail lamps were white, the W201 budget tries. Each convert is 15 s, each trial build 20 s, each sheet run 30-40 s.
Avoid: editing the shared pipeline/cars4/mix.json or running credit.py --write against the repo for a trial; enabling a car in the real mix; judging paint or dents from the 640 px sheet.mjs cells (crop the full-size images).

## Second batch (2026-12-01): W140, E36 M3, A8, Octavia I, Mazda 626 converted; both E39s and the Laguna III dropped

Triage of the ten: 5007 (Astra G, 225 MB) cannot go through inspect.mjs (the base64 file is too big for page.evaluate and the
browser closes); read its GLB JSON chunk in Python instead (1.5M of its 2.57M triangles are the steel wheels). 5003 is a B6
Variant scan, not a B5.

What decided each car:
- Read the method in the `reduce` line, not only the error. When the close-up needs `e0.04 Prune+Permissive`, the panels dent
  even at a reported error of .0007 (both E39s: doors, rear quarter, black trim showing through on the distant version). The
  floor without Permissive was 15,800 / 17,900 triangles at error .02; dropping trim parts raised it (more of the paint shell is
  then seen from inside). At 39-40k (no Permissive) both were clean. The four kept cars all reduce at `e0.01`.
- Glass is kept as it is wound (no flip), and the game draws one side: the Laguna's hatch glass faces inward in the file (all
  536 triangles), so the rear window is a hole into the game's cabin. Look at every car from behind and above at close range.
  Winding against normals per mesh: read the GLB's POSITION/NORMAL/indices in Python (no numpy here). Dropping the glass shows
  the download's interior and dents the quarter (error .0082), so the Laguna is dropped.
- Strays set the height or scale: Laguna Object_183 (8 triangles at 3.4 m) and Object_400 (9,225 triangles squashed at the
  origin); the E36's 54 m ground plane `Scene`. Drop them; compare `dims` height with the real car.
- A black flat paint is `own: 0`: review_heads.py now says "flat (paintMat)" for it (the game reads `own != null`).
- The Mazda's panels each have a blue flat companion material (shut lines, fuel flap): `glass` on it draws it as dark gaps.
- Mazda: test_cars4 `allWheelsTurnAndSteer` failed on one distant body triangle inside the wheel disc (14 on the close-up);
  `hub 1` fixed it, as on the Lada.
- test_doors fits the game's own cabin to each shell (doors.js `DOOR_TUNE`, game code; unlisted models get `DOOR_DEF`). On
  the trial page `cabinHiddenByShell` failed for w140, e36_m3 and octavia1u (the built dash and steering wheel poke through the
  windscreen or bonnet: 3,348 / 213 / 488 blob pixels), `cardsInsideDoorSkin` for e36_m3 and octavia1u (2.7 / 4.2 cm), and
  `driverNumbersAndWheel` for e36_m3. Golf, Lada, A8 and Mazda pass on the defaults. Those three need DOOR_TUNE rows before they
  go into traffic; settings cannot fix it. Run test_doors on every trial, not only cars4/carentry.
- `octavia1` already existed (an old dropped legacy entry): check models.json for the key before adding one.
- W140: the file's wheelbase is .603 of its length (real SWB .576, LWB .583); converted as the LWB (5.213 m, wheelbase 3.143
  against 3.040).

The Lada touch-up found no mesh to drop: the "striped coil" behind the front wheel is a townsperson in a striped tracksuit
standing beside the car (gone in a render with everything but the car hidden, and in the same screen spot under the E39
Touring), and the black block under the front bumper is the game's own engine box from cars4Under (zf-.3 to zf+.42, bottom at
yF-dd = .125 m on the Lada, whose body ahead of the axle is at .30 m): game code, not the model.

Near textures: every model with hiTex swaps its 2048x1024 texture and 1024x512 mask in at boot (not by distance), about 13 MB
of GPU memory per model with mipmaps.
