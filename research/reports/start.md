# start: first minutes on a first visit, and a fuller save (2026-11-26)

Files: `pipeline/start.js`, `pipeline/add_start.py` (inserted before `// ---------- boot ----------`), `work/test_start.mjs`,
`work/start/build.sh` (scratch build). Wraps at runtime: `store`, `makeCarMesh`, `frame`, `press`, `startWorld`.

## Build order
After every v86 step and **before fixshader**, which stays last:

```
look2 trees3 bushes water4 weather2 nature police2 carentry doors pad goals jobs ambient shopsigns interiors credits2 start fixshader
```

`add_start.py` asserts fixshader is not in the page yet. fixshader's `startWorld` wrapper then wraps start's, so the restore
runs inside the first `startWorld` call, before `fsWarm` starts, while the boot screen is held.

## Onboarding (first visit only)
- **When:** no save in `localStorage` at load. A save from before this step (no `save.v`) counts as a returning player and
  skips it. `save.tut=1` once it is finished or skipped; reloading mid-way starts it again.
- **Setup (at boot, behind the boot screen):** the start Audi is parked at the kerb of the road nearest Žemaičių aikštė
  (38 m from `CENTRE` on the real map; spots with a parked or traffic car within 6 m are skipped), the player stands on the
  pavement 5.7 m behind it, 16:00, clear weather held for 150 s (`weather.force`), no mission, the help panel closed, the
  mission box hidden until the delivery.
- **Chips** (the `#prompt` look: panel, amber `kbd`, amber left edge, `1/7` counter, "Esc · praleisti" button that also works
  by tap). Each disappears when done, the next appears 0.7 s later, never while the map is open:
  1. Paeik (W A S D / kairioji svirtelė / svirtelė kairėje) - done after 3 m.
  2. Prieik prie mašinos ir spausk E (B or Circle on a pad, Sėsti on a phone): durys atsidarys - carentry's walk-up and doors'
     door animation play as usual; done when in the car.
  3. Nuvežk siuntą iki geltono žiedo - a normal delivery to a named street about 300 m away (the node nearest 300 m), with
     d/4+60 s on the clock (135 s); paid by the game's own delivery code. Done when that mission ends.
  4. M - žemėlapis (D-pad up; on a phone the Map (M) chip).
  5. N - naujas užsakymas (D-pad down). Not on phones: they have no N button.
  6. P - pasiekimai ir dažai (on a phone or pad: the Pasiekimai (P) chip). Only when goals is in the page.
  7. H - visi mygtukai ir nustatymai (Menu or Options on a pad). Not on phones: `#help` is `display:none` on coarse pointers.
- **Reward:** +€50, toast "Pamoka baigta +€50", and achievement "Pirmieji žingsniai" (group `start`, "Pradžia") pushed into
  `ACH` when goals is present. Skipping gives no reward.
- **Wording:** pad wording while `PG.pad` is set (button names from `PAD_NAMES`, so Xbox or PlayStation), phone wording when
  `body.tf`. Welcome toast "Sveikas atvykęs į Raseinius" goes through goals' toast queue when the boot screen lifts.
- **Length:** a real player needs about 60-90 s (walk 3 s, walk-up and sit 2-3 s, 300 m drive 30-50 s, four key presses).
  The test runs it in 10 s of wall time with the car teleported to the ring.
- **Automated browsers:** under `navigator.webdriver` the onboarding stays off unless `window.__TUT` is set, so the existing
  suites (which start on a fresh storage and expect the player in the car) are unchanged. `test_start` sets `__TUT`.

## Fuller save (`save.v=2`)
`save.st`, written by every `store()` (the 5 s timer in `updateMore`, visibilitychange, and a new pagehide listener):

| What | Saved | Restored |
|---|---|---|
| position, heading, on foot or in a car | yes | exactly (test: < 0.05 m) |
| the car (driven now, or the one last left) | model key (`F.key`, or a `TRAFFIC_GEOS` index on phones, null for the start Audi), the colour it was made with, a respray on top (garage, goals' paint swatch, takepark's colour), hp | the start car is swapped for it; dents are not kept |
| time of day | yes | yes |
| weather | kind, amount, target, next change, force timer, the rules' noise clock `wxT`, lying snow `W2.cover` | yes |
| current mission | a plain delivery or a taxi with the passenger aboard (target, name, time left) | yes; races, story errands, pick-ups and odd jobs are dropped and a new job comes 0.5 s after load |
| story progress | already in `save.story`, `save.poker`, `save.gvpText` | unchanged |
| wanted level | no | always 0 on load |
| hidden spots | `save.hid` (jobs) | unchanged |
| settings | sound (`muted`), camera (`camMode`), quality override (`__GFX.level`) | yes; a `__GFX.level` set before load wins |

Time and weather are restored rather than left to run: the save is meant to read as a pause, so coming back at night in the
rain to the place you left is the same scene, and the hour drives lamps, windows, traffic of the jobs and crowd hotspots. The
real-month temperature still applies, so a November save opened in July melts its snow by the rules.

Custom OSM maps (not `world.meta.builtin`) do not write a position. A save with a position is only restored on the built-in map
(the first `startWorld`).

Controls panel (H): two rows at the top (the panel runs off a short window at the bottom): "Kokybė: auto / geriausia / 1-4 /
greičiausia" (cycles `__GFX.level`, saved), and "Naujas žaidimas": the first click turns it into "Ištrinti viską? Spausk dar
kartą" for 4 s; the second removes the save, stops every further write (including more.js's own pagehide listener) and reloads
into the onboarding. Phones have no H panel, so no new-game button there (known limit). Pad layout prefs (`raseiniai-pad`) are
kept.

## Measured
- `store()` with the snapshot: 0.004 ms per call (200-call mean in the page, JSON plus localStorage write); it runs every 5 s.
- Per frame: `tutTick` is a few property reads; no measurable cost.

## Tests
`node work/test_start.mjs work/start/out.html`: PASS. First visit shows the chip on foot next to the car near the square at
16:00, clear; W walks, E enters (door open shot), the ring is 300 m away, delivery pays, M/N/P/H advance, +€50 and the
achievement; a resprayed, dented Passat B3 at 21:30 with top-down camera, sound off, quality 3, a delivery and 3 stars saved;
a second page with the same storage puts the player back in that car at the same spot with the same mission, settings and 0
stars; getting out and reloading puts him on foot beside it; one click on new game only arms it, the second resets into the
onboarding; Esc skips it; phone wording and steps (5), PlayStation pad wording. Playwright's `storageState` does not carry
`file://` localStorage, so the second visit is a new page in the same context.

Regressions on `work/start/out.html` (log: `work/start/regress.log`): `test_goals`, `test_jobs`, `test_fight2`, `test_policehit`
PASS; `test_more` completes with `errors []` (its reload check still restores cash); `test_carentry` PASS on two reruns after
one run failed `legsTuckedWhileSeated` with "GY is not defined" inside the test's evaluate (not reproduced in three more runs;
`carentry.js`/`doors.js` were being edited by another session at the time).

Screenshots: `work/start/shots/01_walk.png` .. `09_phone.png`.

## Known limits
- The door opens on the side carentry picks; the onboarding only gets you next to the car.
- Restored cars lose dents (hp is kept, so the smoke and handling are).
- No new-game button on phones (no H panel there).
- Achievement count goes from 32 to 33 with goals, which shifts goals' paint unlock steps slightly.

## Credits to add
None.
