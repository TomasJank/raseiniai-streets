# partywall: blank walls where a building touches its neighbour (2026-11-26)

Files: `pipeline/partywall.js`, `pipeline/add_partywall.py` (inserts before `// ---------- boot ----------` and one call,
`pwPre(ways,P,inBox);`, just before buildWorld's building loop), `work/test_partywall.mjs`. Scratch in `work/partywall/`:
`build.sh out.html [nopw]` (v85 + the v86 order with `partywall` after `interiors`, before `credits2 fixshader`),
`list.mjs` (changed walls with neighbours and addresses, written to `list.json`), `shots.mjs` + `cases.json`, probes.
Technique from slop-newyork `js/building-footprints.js:5-21,50-52` (lot-line walls: blank up to the neighbour's height).

## What changed
- **Neighbour heights.** Before the building loop every footprint (each LiDAR part of a split outline separately) gets its
  roof height from the same `buildingSpec` the loop uses: wall top for flat roofs, the lowest corner for single-slope
  roofs, and for gable and hip roofs the height of the roof surface over the point (eave + rise, falling to the eave
  across the half-span). Roof-only buildings (fuel canopies) do not count. A 32 m grid holds them.
- **Detection.** For each wall a building draws, each window bay is sampled at 5 points 0.8 m outside the wall, so
  overlapping footprints and gaps under 0.6 m both count. A bay is covered when 3 of the 5 points are inside another
  building, which handles partial overlaps. The bay takes the lowest roof height among its covered samples.
- **Blanking.** In a covered bay, each storey that the neighbour's roof covers by more than about half gets the blank
  atlas tile of the same style (facades2's `sty+16`). The storeys above keep their windows. This happens per triangle, in
  atlas space: wall triangles are cut along bay and storey lines (Sutherland-Hodgman, all attributes interpolated). The
  first piece goes back into the triangle's own slot and the rest are appended inside the same top-level `addBuilding`
  call. So `tex` (`B.tx`), the two-tone `tone` runs, slim's per-building segments, kit's ranges and defaults' wall records
  all see the pieces as that building's. The merged mesh is still one mesh: draw calls do not change, and 920 triangles
  are added in the whole town.
- **What follows from the blank tile:** no glass, so no interior rooms (interiors only runs on glass pixels), no night
  glow (look2's `lkWin` is on glass), and no window casing. The wall colour, two-tone band and wall texture stay the same as
  the rest of that facade.
- **Attic windows** added by defaults once a house is complete are dropped (blank tile) when a corner sits under the
  neighbour's roof. Both triangles of a quad change together.
- **Balconies, shop fronts and doors:** facades2 already skips balconies and shop glazing whose spot 1.6 / 2.5 m out is
  inside a building, and defaults skips doors whose spot 1.2 m out is inside one. The test confirms that none of them, and
  none of the 13 OSM shop signs, sits on a blanked stretch.
- **Left alone:** landmark GLBs (their footprints only count as neighbours), sheds and churches without a window style
  (nothing to blank), and kit windows. A shed against a house blanks only the house bays it covers, up to the shed's roof.
- `window.__PW=false` turns the step off. `window.__PW='count'` computes the neighbours but changes nothing; the test uses
  it as the "before" page.

## Numbers (work/partywall/out.html)
- Changed: **373 walls on 271 buildings**, 124 walls on 86 buildings within 600 m of Žemaičių aikštė. By kind: house 158,
  shed 44 (greenhouses and garages with a window style), industrial 35, commercial 17, apartments 14, civic 3.
- **Windows removed: 1,201 atlas window cells** (windowed cells in the merged mesh: 209,584 before, 208,383 after).
  Window cells whose centre sits at least 1.5 m below a neighbour's roof: **1,121 before, 4 after**. The 4 are on one-bay
  walls where under 3 of the 5 samples were covered: c5181 (2), c2217, c8773.
- Compared with the integrator's count (367 walls on 297 buildings, 174 of them sheds): most of those sheds have no window
  style, so nothing changes on them. Partial overlaps and small gaps add walls that the three-point test missed. Every wall
  is counted only where it changes.
- Cost: build time +90 to 160 ms (the pre-pass computes each spec a second time; most of that is the pass itself), measured
  on a loaded machine. Frame cost: none expected. Nothing changes in shaders, textures, attributes or draw calls, and the
  triangles added are 0.02% of the building mesh. Page +9 KB.
- Geometry check: all non-wall triangles are identical (hash), total wall area is identical, and the blank area grows by
  12,792 m².

## Changed buildings near the centre (top 25 by window cells removed; distance from the square in m)
| id | kind | address / street | dist | walls | cells | neighbour |
|---|---|---|---|---|---|---|
| c2940 | commercial | Swedbank, Dominikonų g. | 82 | 2 | 21 | c2930 house, c2932 apartments |
| c2223 | industrial | by Sporto g. | 430 | 4 | 13 | c2249 shed, c2267 shed, c2268 house |
| c2927 | house | by Vytauto Didžiojo g. | 124 | 2 | 12 | c2928 industrial, c2933 commercial |
| c2933 | commercial | by Vytauto Didžiojo g. | 125 | 1 | 12 | c2927 house |
| c2222 | commercial | by Pasažo g. | 339 | 1 | 11 | c2181 commercial |
| c2792 | house | by T. Daugirdo g. | 319 | 2 | 10 | c2767 house |
| c3858 | commercial | by Pieninės g. | 433 | 1 | 10 | c5632 shed |
| c2932 | apartments | by Dominikonų g. | 82 | 1 | 9 | c2940 commercial |
| c2903 | apartments | by Maironio g. | 151 | 1 | 9 | c2921 apartments |
| c2485 | industrial | by Beržų g. | 444 | 3 | 9 | c7774, c7775 industrial |
| c2928 | industrial | by Vytauto Didžiojo g. | 141 | 1 | 8 | c2927 house |
| c2668 | commercial | by Dominikonų g. | 144 | 1 | 8 | c2678 house |
| c2664 | commercial | by Maironio g. | 164 | 2 | 8 | c2660 apartments |
| c2656 | industrial | by Vilniaus g. | 226 | 2 | 8 | c2653 commercial |
| c2653 | commercial | by Vilniaus g. | 235 | 1 | 8 | c2656 industrial |
| c2742 | house | by T. Daugirdo g. | 302 | 2 | 8 | c2768 house |
| c2555 | house | by Raseikos g. | 521 | 4 | 8 | c2538 house, c2561 shed |
| c2930 | house | by Dominikonų g. | 78 | 1 | 6 | c2940 commercial |
| c2678 | house | by Dominikonų g. | 144 | 1 | 6 | c2668 commercial |
| c2921 | apartments | by Dubysos g. | 150 | 1 | 6 | c2903 apartments |
| c2661 | industrial | by Tiesos g. | 190 | 1 | 6 | c2663 apartments |
| c2663 | apartments | by Dominikonų g. | 193 | 1 | 6 | c2661 industrial |
| c7774 | industrial | by Beržų g. | 447 | 1 | 6 | c2485 industrial |
| c3514 | apartments | by Vytauto Didžiojo g. | 248 | 1 | 5 | c3512 commercial |
| c2767 | house | by T. Daugirdo g. | 321 | 2 | 5 | c2744 commercial, c2792 house |

OSM has almost no `addr:*` tags here, so "by X g." is the nearest named street. The full list of 373 walls, with
neighbour ids and heights, is in `work/partywall/list.json`.

## Photo-matched houses
- **Kept and listed:** kit house **c1484** (Jurbarko g.). Some of its kit-drawn window quads, about 1.5 windows at
  y 13.7 to 19 against roofs at 19.4 to 20.6, sit under the roofs of c1491 and c1478. They come from its `win` description,
  so they stay.
- Kit houses whose automatic windows were blanked on walls that their kit file gives no windows: c1302 (shed c8276
  against it), c1484 (three walls, against c1498, c1491, c1478) and c3512. Walls with kit windows are masked by kit itself,
  as before.

## Shots
`work/partywall/shots/before/` (the same chain without the step, `nopw.html`) and `shots/after/`: 8 cases at 13:00 and
22:00. Night shots have every window switched on (`LKU.p.x=1`). Side by side: `shots/cmp/<case>.png`. Cases:
`square_c2939` (a three-storey house against the glass-front shop c7174 off Vytauto Didžiojo g. at the square),
`dominikonu_c2940` (Swedbank row), `kudirkos_shop_c3717` (block with an attached shop), `vytauto_c2933`, `shed_c2729`
(house with an attached shed, V. Kudirkos g.), `vilniaus_c2653`, `maironio_block_c2660` (block with an attached shop),
`dominikonu_c2668`. Each case has an `out` view from above the neighbour and an `xray` view with the camera inside the
neighbour 2.5 m from the party wall. The neighbour's own walls are back faces there, so the blanked wall is in plain view.
I looked at all of them:
- Before, the x-ray views show windows with shelves, curtains and rooms, which at night glow through the gap.
- After, the wall there is plain plaster, boards or block of the same colour, with no glow at night.
- From outside, the windows above a lower neighbour stay (c2939's upper storeys, c2660's upper storeys over the shop).
- The `kudirkos_shop_c3717` `out` camera landed inside another building, so only its x-ray view is useful.

## Tried and dropped
- Blanking any storey the neighbour's roof reaches into by 30% or more. On c2660 (Maironio g.) this blanked a row of
  windows that was 60% visible above the shop roof. Now a storey is blanked only when the neighbour covers more than
  about half of it (`ceil(v-.55)`).
- Grouping triangles by wall plane alone. Collinear walls of one outline start their bays at their own corner, so the bay
  mapping broke. Groups are now keyed by plane plus the u-along-wall mapping.

## Known limits
- A bay counts as covered only when at least 3 of its 5 samples are. A neighbour covering under about 60% of a bay leaves
  that bay's windows, which can leave a half-hidden window at the end of a short neighbour.
- Neighbour heights are spec heights. A landmark that a GLB replaces counts at its spec height, not the model's.
- A slope or stepped roof between the 5 samples is not seen. The lowest covered sample decides.
- Gable triangles carry no windows, so they are not touched. Kit `xg`/attic windows of kit houses are never touched.
- The step adds a second `buildingSpec` call per building at load (pure functions, same result). If a later step makes
  `buildingSpec` stateful, that wrapper must stay idempotent.

## Tests (all on `work/partywall/out.html`, one browser at a time)
- `node work/test_partywall.mjs work/partywall/out.html`: PASS. Checks: detected (373 walls / 271 buildings), geometry
  (non-wall hash equal, wall area equal, blank area up), same building meshes, windowsUnderNeighbour (1,121 to 4),
  detailsOffBlank (351 balconies, 4 shop fronts, 13 signs, none on a blank stretch), kit windows listed, xrayNight (0 warm
  pixels of 10,368 in the centre of the view through a blank wall at 22:00 with every window lit), no page errors.
- Regression (`work/partywall/regress.sh`, logs `work/partywall/log_*.txt`): `test_facades` PASS, `test_interiors` PASS
  (renderMs flats 3.80 on / 3.74 off, close 3.77 / 3.75), `test_look2` PASS (render median 9.5 ms), `test_housetypes noht.html
  out.html` PASS (`noht.html` = out.html with the housetypes splice cut back out, as fixshader did; specs unchanged although
  the pre-pass calls `buildingSpec` twice), `test_fight2` PASS, `test_policehit` PASS.
- `test_kit` was not run. It needs the same chain without the kit step, and kit's many in-place patches cannot be cut back
  out of a built page. Kit-described houses are covered above: their kit windows are kept and listed.
- Two builds are byte-identical (`cmp`).

## Credits to add
- Lot-line wall idea from slop-newyork `js/building-footprints.js` (mrdoob, MIT). The code was written fresh. Credit it as
  inspiration if the credits page lists such things.
