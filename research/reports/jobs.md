# jobs: hidden spots, local odd jobs, crowd hotspots

Files: `pipeline/jobs.js`, `pipeline/add_jobs.py`, `work/test_jobs.mjs`. Spliced before `// ---------- boot ----------`; built on `work/round/base2.html`. Ideas: A Short Hike / Helsinki Online (hidden finds that pull you into streets you never visit), slop-newyork `pedestrian-system.js` (crowd hotspots).

## Hidden spots
- 16 finds, placed at world-build time by a heat map: every road edge within 2.3 km of the square is a candidate; a candidate must be at least 130 m from every garage, landmark token, race, story ring, label (shops, civic), the club and the bus stops. Score: distance from anything (capped at 320 m), plus bonuses for a garage row (3+ small sheds within 40 m), the stream (waterLines within 50 m), the hillfort (1311,1082; within 300 m) and the town edge (more than 1.3 km from the square), plus noise. Greedy pick with 240 m spacing (relaxes to 170 m if fewer than 16 fit). Built lazily on the first `updateMore` after `buildMore`, so the club, bus and story rings already exist (36 ms once).
- Seven kinds, all low-poly boxes (7 materials, shared unit geometry): cat on a garage roof, old Moskvich under a tarp behind a shed, stork nest on a pole, crate with a bottle behind the garages, carved wooden Rūpintojėlis post, bench facing the valley (turned towards the steepest drop), well. The type follows the place (hillfort: bench or stork; stream: bench, well, figure; garage row: cat, crate, Moskvich; edge: stork, figure, Moskvich, well).
- No marker until close: a gold octahedron appears within 16 m, finding it needs 3.5 m (on foot or in a car). Toast in Lithuanian ("Radinys 3 / 16: Garažų sargas"), +€40 each, +€500 for the last, `save.hid` (array on disk, `HID` Set in memory) keyed by rounded x_z so ids survive rebuilds. Props are only visible within 240 m.
- Goals: if `ACH`/`LIVE`/`GN` exist (checked at runtime, so the order does not matter) two achievements are added: "Slapti kampeliai" (10 finds) and "Visos paslaptys" (all), read live from `HID.size`. Without goals nothing changes.

Spots on base2 (kind, rounded x_z), deterministic: bench 445_-83, moskvich 966_1333, crate 67_-2425, stork 1163_1138, bench 1160_894, moskvich -802_-1208, crate -113_-1463, moskvich 1017_93, figure -1671_355, figure 1095_519, bench -2008_707, bench -506_1700, figure 1678_-325, well -422_-2168, figure -349_-2404, cat 103_186.

## Odd jobs (N key and auto offers)
They are `mission.kind==='job'` missions: the usual yellow beam and ring, HUD label, distance and countdown, streak and `jobPay` (times 2.2 to 3). After a delivery or on N (35 % each) a job is offered instead of a delivery when one fits; a toast "Skambutis: ..." is the phone call. The same job is never offered twice in a row. N during a job cancels it like any mission.

| Job | When | Flow |
|---|---|---|
| Malkos | 08:00-16:30 | yard on the town edge (1.0-1.7 km from the square) with a log pile; load by stopping in the ring; the car gets 12 %/s drag and a 15 m/s cap and a log load on the boot; deliver to a house in town; fails when it gets dark |
| Parvežk kaimyną | 21:00-03:30, needs the club | pick up at the club; hard braking (11 m/s2 or more) or a crash calls `hurtCargo` (pay falls with cargo) and he complains; a second crash and he gets out and walks off, job lost |
| Grąžink šunį | 07:00-20:00 | a stray `dog_stray` (new species, shiba model through `AG.MAP`) 200-420 m from its yard, wandering. Within 10 m it follows (foot or car), sits and waits if left more than 40 m behind (the beam moves to the dog), lead it within 12 m of the yard. Run over and the job fails |
| Močiutė į autobusą | bus 90-480 s from leaving the station | the pick-up is chosen so the trip fits 30-80 % of the real bus time (`busLeft()` predicts arrival at 6.5 m/s plus 8 s per stop plus the 8 s wait); the countdown is the live bus estimate, the job fails the moment the bus has been at the station and leaves; arriving before it counts |

NPC lines (Lithuanian, toasts): 2-4 each, in `JT` in `jobs.js`. Text only: `edge_tts` is not installed on this machine and the brief said to ship text-only if clips need network, so no voice clips were made (voice.py and Gvidas' files untouched). To voice them later, add the strings to `voice.py`'s line list.

## Crowd hotspots
`pedDens` only scales a pool of 40 people that is already full in daytime, so density cannot rise. Instead `pedPlace` is wrapped: when the player is within 150 m + radius of an active hotspot, a new person is placed inside the hotspot with probability k (60 % of them standing about for 25-70 s, the rest walking). Hotspots: Žemaičių aikštė 07:30-21:00; every Maxima 08:00-21:30; the bus station 06:00-20:00; churches on Sunday 09:00-11:30 (not the cemetery chapel); school and kindergarten gates on weekdays 07:36-08:24 and 12:54-14:06. The game has no calendar, so the real date is used (`new Date().getDay()`), the hour is the game clock.

## Numbers
- `jobsInit` 36 ms once; `updateAnimals + updateMore + updateMission` with the new code 18 us per call.
- Crowd (test, player 95 m from the square at 13:30 on a weekday, people within 40 m of it, mean over 25 s): 10.8 with hotspots, 5.9 without.

## Tests
`work/test_jobs.mjs` (PASS): spot count/ids/gaps/kinds, distance from attractions, marker hidden/near/found, cash, save, ids survive a rebuild; each job end to end (loaded car capped at 15 m/s and pays, neighbour complains then walks, rough ride lowers cargo, dog spawns, follows and is returned, grandma succeeds before departure and fails when the bus has left); N offers jobs; N cancels; hotspot windows by weekday and hour; crowd with and without hotspots; no page errors. Also run: `test_people`, `test_dialog`, `test_fight2`, `test_policehit` PASS on the spliced page. `test_more` completes with `errors []` (it needs its shots directory to exist: `mkdir work/jobs/shots_more` first, otherwise it dies on the first screenshot; it took about 5 minutes on Metal).

Screenshots: `work/jobs/shots/spot_*.png` (one per kind; cat on the shed roof, stork pole, Rūpintojėlis with the gold marker, bench, well, crate, Moskvich). No before shots: the step adds scenery only.

## Known limits
- The tarp Moskvich and crate are behind sheds, so they only show from one side. Props are boxes, the stork and cat are small.
- Standing crowd people share the normal idle pose; no special dress for Sunday.
- The grandma job is rare (the bus is 13 km round the town and only two stops are the station): about one N press in five at the right moment.
- Neighbour hard-braking threshold (11 m/s2) was not tuned by feel.

## Integrator notes
- Place after `goals`, `gvpoker`, `dialog` (it only wraps by assignment: `pedPlace`, `buildMore`, `updateMore`, `updateMission`, `newMission`, `press`, `hurtCargo`, `endRace`). `press` is wrapped only for KeyN. Not using key P or any new key.
- `save.hid` must survive any save restore.
- Credits to add: none (no external assets; ideas only from A Short Hike and slop-newyork pedestrian-system, no code copied).
