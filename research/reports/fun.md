# fun: GPS route, stunt jumps, photo mode (2026-11-26)

Files: `pipeline/fun.js`, `pipeline/add_fun.py` (inserted before `// ---------- boot ----------`), `work/test_fun.mjs`, `work/fun/build.sh`
(v86 order with `fun` between `credits2` and `fixshader`). Output `work/fun/out.html`, shots in `work/fun/shots/`.
**Order: after every v86 step, before fixshader.** It needs `goals` (ACH, LIVE, GN, confetti are used if present) and `drive3` (world.surf chain, ride model).
Wrapped at runtime: `frame`, `camFeel`, `press`, `drawMini`, `drawBig`, `spawnCars`. Nothing renamed or replaced; the minimap and big map
are drawn by hooking `drawImage` of their 2D contexts, so the original draw code is untouched.

## 1. GPS route
- Target: waypoint (M, click), else the next race checkpoint, else the mission ring. Waypoint is cleared within 14 m ("Atvykote").
- A* on `world.graph` with segment lengths, directed through `node.out` (so `oneway` tags are respected: `gpsOneWayRespected` shows a route that
  does not use a one-way edge backwards). If no directed path exists it falls back to the undirected `roadAdj`. Start is the 6 nearest nodes within 50 m
  with their distance as start cost, so it does not matter which end of the street the player is on.
- Recompute: target changed, every 2 s, or the player is more than 25 m from the route polyline (checked every 0.2 s).
- Drawn as a cyan line under the dots on the minimap and the full map (`gps_bigmap.png`), and as six chevrons on the road 30 to 60 m ahead
  (`gps_world.png`), in a car only, off on PHONE, hidden in photo mode.
- Measured: A* 0.75 ms average over 25 routes of 0.5 to 2.7 km on 4,499 nodes (every route valid and directed, none needed the fallback);
  a forced follow plus minimap draw 0.65 ms (it runs at 30 Hz, normally the follow only runs every 0.2 s). Chevron update is six matrix writes.

## 2. Stunt jumps
- The car does fly: `ride()` is a four-wheel spring model with `ride.air`, and drive3's speed bumps already feed it through `world.surf`. So no
  hop code: a ramp is a height added to `world.surf` (same chain as drive3, re-applied after each `spawnCars` because drive3 rebuilds the chain).
- Terrain check (LiDAR `GY`, every straight chain of class 0-1 roads of 150 m or more, no junction 10 m before to 65 m after the lip): the DEM is
  smooth, the largest drop in 10 m on any straight is 1.2 to 1.3 m, with nothing like a cliff, crest-then-drop or valley edge you could jump. So
  all 8 sites are packed-gravel mounds (a smooth cosine hump 0.75 m high and 10.4 m long, feathered into the road at the sides, gravel colour with per-vertex noise, single top surface so no underside shows, snow-whitened by ENV.snow; symmetric so a wrong-way run is a bump and not a wall), placed where
  the ground also falls away after the lip (0.5 to 1.2 m): V. Kudirkos g., Gedimino g. (west and east), Rytu g., Stadiono g., Dubysos g.,
  Vilkupio g., Slabados g. Lat/lon and heading are in `SJ_SITES`; each is snapped to the nearest road segment at world build.
- Tuning with `ride()` (it kicks harder than ballistic: vy is about 1.35 times speed times slope): at 12 m/s air 0.3 to 0.4 s, at 21 m/s (75 km/h) 0.92 to 1.4 s. Success needs air of 0.8 s, 10 m forward, up-vector above 0.6 half a second after touch-down,
  a take-off within 3 m behind to 16 m past the centre, heading within about 37 degrees. Crashed landings toast "Šuolis nepavyko".
- Camera spot: per site, the first of left/right, 10 to 20 m off, 2.5 to 4.5 m up with a clear line (0.7 m steps, two heights, 7 points along the flight) past buildings, tree crowns and trunks (`world.treeData`), poles and terrain; none clear (V. Kudirkos g.) falls back to the chase camera. `shots/cam_sheet.png`, `ramp_sheet.png`.
- Camera and time: from 0.3 s of air the game runs at 0.3 speed (a time-scale in the `frame` wrapper, stacking with fightvox's own) and the camera cuts to a
  fixed side point 15 m off the road, looking at the car; it ends half a second after landing, with a hard cap of 3.2 s real time (`stunt_cam.png`).
- Reward: first time EUR 250 and confetti, repeats EUR 25; toast `Kaskadinis šuolis 3/8` with street, air time, length. `save.stunts` (array of ids,
  held as a `Set` in play). Achievements: group `stunt` in goals' `ACH` (Pirmas šuolis, Kaskadininkas at half, Visi šuoliai), using `LIVE.stunt`.
- Orange diamonds on the minimap and big map (grey when done); help row added.

## 3. Photo mode (K)
- K (or the "Foto (K)" chip) pauses the game (time scale 0 in the `frame` wrapper, so traffic, people and weather stand still), hides every HUD element
  (`body.fph`), opens a small panel with time of day (0 to 24, restored on exit), field of view (25 to 100), Save and Exit buttons.
- Camera: WASD (arrows) move, Space and C up and down, Shift fast, wheel dolly, drag to look; gamepad left stick move, right stick look, triggers up and
  down, A saves, B exits. Tab hides the panel. Keys are caught in the capture phase, so the game never sees them.
- Enter saves `raseiniai-YYYYMMDD-HHMMSS.png` (download, no server), the canvas at full size with "Raseiniai Streets" bottom right. Esc, K or B exits.
  No depth of field exists in the renderer, so there is no slider for it.
- Test: 1100 x 640 PNG, 1 MB, watermark found, scene variance high.

## Tests (work/fun/out.html, all steps through fixshader)
`test_fun` PASS (GPS validity, one-way, recompute, minimap and big map pixels, strip, 8 sites, air time by speed on all 8, pay once, reverse run and
off-site bumps do not count, flipped landing fails, real-frame slow-motion and camera, achievement, photo open, fly, sliders, PNG, exit, resume),
`test_goals` PASS, `test_fight2` PASS, `test_policehit` PASS, `test_drive2` no failed check, `test_pad` PASS (the bit-exact
`keyboardIdenticalToUnpatched` failed once on a 0.002 m difference between two page loads and passed on rerun, as on a clean v86),
`test_drive3` only the known `pedCrossesBumps`.

## Tried and dropped
- Natural jumps: none exist in the DEM (see above). Water-gap and stream-edge candidates were not used.
- A toggle key for the GPS: the line only exists while there is a target; N or clearing the waypoint removes it.
- Orbit mode in photo mode: free fly covers it.

## Known limits
- Photo mode on a phone has drag-to-look and the sliders, no movement. The chevrons need a waypoint, race or mission ring; a one-way trap forces the undirected fallback.
- Traffic cars drive over the kickers too and hop.
- Mission ring and waypoint routes end on the nearest graph node (class 0 to 2 roads), the last stretch is a straight line.

## Credits to add
None (ideas only: GTA stunt jumps, standard photo-mode conventions).
