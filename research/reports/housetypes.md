# housetypes: rule-based local building types (analysis and prototype, 2026-11-25)

This is an offline analysis for deep-research item §1.1 ("classify every building into a local type"). Nothing in `pipeline/`,
`work/`, `build.sh` or `index.html` was changed. All files are under `research/housetypes/`, plus this report.

| File | What it does |
|---|---|
| `research/housetypes/features.py` | Computes per-building features and writes `features.json` (8,323 buildings, keyed by rasData way index). Reads `index.html` by default, or any page passed as an argument. v75 and v76 share an identical rasData and BLD2D. |
| `research/housetypes/classify.py` | The rules, the validation and an assert self-check. Writes `types.json` as `{way index: type}`. |
| `research/housetypes/features.json`, `types.json` | The outputs (4.1 MB and 174 KB). |

To reproduce: `python3 research/housetypes/features.py && python3 research/housetypes/classify.py` (about 3 s in total).
Both scripts use only the standard library, because numpy and scipy are not installed in any Python on this machine. They
follow the same approach as `pipeline/geo/bld2_build.py`.

## 1. Bottom line

- **Building use and form can be recovered; wall material cannot.** The rules place buildings in the right family (house /
  flats / outbuilding / retail / public / industrial) **87.1%** of the time. Today's `buildingSpec` kind manages **77.9%** on
  the same 466 photo-matched buildings. The whole gain comes from non-houses:

  | Family | Today | Types |
  |---|---|---|
  | Flats | 0.33 | 0.81 |
  | Public | 0.44 | 0.94 |
  | Retail | 0.31 | 0.66 |
  | Industrial | 0.18 | 0.53 |
  | Outbuilding | 0.73 | 0.85 |
  | House | 0.93 | 0.92 |

- **9-type accuracy is 66.2%** on the 328 labelled buildings whose type is unambiguous. Houses drag it down: Soviet house,
  wooden house and post-2000 house look the same to every input.
- **Wall material does not improve.** Against the photo-matched `sty`, the expected match is 0.355 with typed mixes and 0.347
  with today's random picks (0.338 when the mixes are fitted on half the data and tested on the other half). A
  neighbour prior (photo-matched houses within 50–200 m) gets only 0.36–0.38. Wall material is effectively invisible in
  LiDAR, the orthophoto, OSM and GRPK. The only fix is a per-building wall-material field from the Registrų centras cadastre
  (lead §1.3 of the deep-research report).
- **What the step should therefore do:** fix the things that are measurable and consistently wrong today:
  - apartment blocks rendered as shops or houses (the coin flip for 260–900 m² buildings)
  - schools, offices and the police building rendered as random houses
  - workshops and farm halls rendered with house facades
  - garage rows rendered as houses

  Inside each house type the wall material stays a weighted pick (the `MIX` table), with the weights fitted to the labels.

## 2. What the data holds

- **Buildings.** 8,323 closed building ways (9 degenerate ways skipped). 6,675 come from OSM and 1,657 were added by bld2
  from GRPK (tag `bld2`). OSM tags carry almost nothing: 7,121 are `building=yes`.
- **LiDAR.** Sources, in the order `features.py` reads them:

  | Source | Buildings |
  |---|---|
  | `lr` (4-corner roof fit) | 3,092 |
  | `lp` (fitted parts) | 3,023 |
  | `sk` (straight skeleton) | 135 |
  | `lh` (top/median only) | 54 |
  | GBA height only | 235 |
  | Nothing | 1,784 (mostly bld2-added) |

  `wall` is the fitted wall height. `roof` is flat, gable, hip or mono, or "pitched" when only `lh` exists. `rise` is the
  roof rise.
- **Orthophoto roof.** Comes from `research/geodata/roofs.json`: rgb, class and confidence for 6,666 OSM buildings. For
  bld2-added buildings the BLD2D colour is used, divided back by the bld2 gain. `features.json` stores hue, saturation and
  luminance as well.
- **Cadastre (GRPK).** Every building is matched to the GRPK footprint that covers at least 50% of 0.4 m-or-coarser sample
  points:

  | Result | Buildings |
  |---|---|
  | Matched with a use code (PASK) | 3,982 |
  | Matched to a footprint with no PASK (`pa0`) | 3,731 |
  | No match | 610 |

  The PASK meanings were not published (bld2_build.py notes that the classifier page was blocked), so they were inferred
  from the named buildings each code covers:

  | PASK | n | Read as | Evidence |
  |---|---|---|---|
  | 110 / 120 | 2,752 / 20 | single / two-family house | median 119 m², 4.9 m wall |
  | 140 / 150 | 141 / 13 | apartment building | median 328 m², 10.1 m |
  | 210 | 43 | administration | court, police, municipality, Swedbank (also company yards outside the centre) |
  | 212 / 214 / 216 | 57 / 14 / 4 | trade / services | Maxima X, XX, IKI, Norfa, Dubysa, Prabauda |
  | 218 | 3 | transport | bus station |
  | 220, pa23 | 102, 14 | garages | garage rows, median 278 m² |
  | 222 / 224 | 60 / 47 | production / storage | boiler house; halls of about 500 m² |
  | 225 / 228 / 234 / 292 | 7 / 6 / 3 / 13 | culture / health / religion / school and sport | culture centre; PSPC; both churches and the chapel; Kalno school and the sports centre |
  | 240 / 264 / 294 / 296 | 250 / 12 / 10 / 17 | auxiliary farm / farm | `farm_auxiliary` |
  | 266 | 372 | garden house | 49 m² |
  | 590, pa58, pa6 | 8, 9, 1 | structures, greenhouses, towers | |

- **Labels.** `pipeline/streets/*.json` has 457 looks across 13 streets. Each look carries the photo `sty`; 47 also carry a
  `roofSty`. All 44 kit buildings (`pipeline/kit/looks`) are among these looks. The landmark steps add 18 more buildings.
  Two looks whose `h` disagrees with LiDAR by more than 4 m (c2928, c3589) are left out. The street *reports* are not used
  as labels: they contradict the JSON in places, for example `maironio` calls c3059/c3060/c3120 "5-storey silicate
  blocks" when they are 75–110 m² houses.

## 3. The typology (9 types)

Counts are over all 8,323 buildings. "Free" means the building is not guarded (see §6) and is therefore what a
`housetypes` step would restyle: 5,905 buildings in total.

| Type | What it is in Raseiniai | Count | Free |
|---|---|---|---|
| `block` | Soviet 4–5-storey apartment block: silicate brick, or renovated with insulation and plaster; 1980s large-panel variant. 11–17 m walls, 300–1,100 m², flat or low hip roof | 59 | 47 |
| `midrise` | 2–3-storey apartment or town building from the 1950s–70s: centre streets, Maironio/Vilniaus/Dominikonų, hip or gable roof, often a shop on the ground floor | 69 | 45 |
| `house_soviet` | 1960s–80s single-family house: brick, silicate or rough-cast plaster, 1–1.5 storeys, 90–200 m², grey asbestos-slate gable or hip roof. This is the default house | 3,304 | 3,059 |
| `house_wood` | Pre-war or early post-war small house in the old core: under 120 m², walls up to 5 m, within 1 km of Žemaičio aikštė, simple outline, no tile or seam roof | 742 | 665 |
| `house_new` | Post-1995 house: clay-tile, painted standing-seam or dark roof, together with a complex outline, an outer location or more than 150 m² | 437 | 402 |
| `outbuilding` | Garage row, shed, barn, garden house, greenhouse, kiosk-sized box | 3,285 | 1,479 |
| `retail` | Shop or service building (PASK 212/214/216, `shop=*`): a single-storey box, or a 2-storey building with a shop floor in the centre | 74 | 42 |
| `public` | Administration, school, culture, health, church, station | 59 | 35 |
| `industrial` | Workshop, storage hall, boiler house, farm hall, company yard | 294 | 131 |

The panel variant of `block` is decided by `panel(f)`: a 4-corner outline, a flat roof, short side 13.5 m or less and long
side 40 m or more. It covers 8 of the 59 blocks. Both labelled panel blocks (c3731, c3736) pass the rule, and none of the
10 labelled silicate or plaster blocks do. That is only 12 examples, so treat the rule as a guess.

## 4. The rules (`classify()` in classify.py, first match wins)

1. **Garage rows and outbuildings.** bld2 class g/h/f/a, or OSM shed/garage(s)/farm_auxiliary/greenhouse/roof/carport/barn/hut/ruins,
   or PASK 220/240/266/590/pa23/pa58/pa6, with a wall under 5 m. These become `outbuilding`. The exception is a
   non-garage at 250 m² or more, which becomes `industrial` (barn or hall). The 5 m cut copies bld2Look's "a measured
   two-storey stays".
2. **PASK 210 more than 900 m from the centre.** Becomes `industrial` (at least 120 m²) or `outbuilding`.
3. **Public.** A civic name (mokykl, ligonin, savivaldyb, bažnyč, stotis, ...), a civic OSM value, or a PASK in the public
   set. Becomes `public` at 60 m² or more.
4. **Retail.** A `shop=*` tag, a retail OSM value, or PASK 212/214/216. Becomes `retail` at 25 m² or more.
5. **Industrial.** An industrial OSM value or PASK 222/224/264/294/296. Becomes `industrial` at 60 m² or more.
6. **Small buildings.** Any of the following becomes `outbuilding`:
   - under 40 m²
   - under 60 m² with a wall under 2.8 m
   - bld2 class `s`
   - no PASK, under 120 m², wall under 2.6 m
7. **Block.** Wall at least 11 m (default 4 m without LiDAR) and at least 250 m², and either PASK 140/150 or
   `building=apartments`, or no PASK with rectangularity ≥ 0.9 and aspect ≥ 2.
8. **Tall large non-residential.** Wall at least 6.5 m and at least 500 m², not flats, not PASK 110/120. Becomes `industrial`.
9. **Midrise.** Flats with a wall of at least 5.5 m and at least 120 m², or a wall of at least 6.5 m and at least 200 m² that
   is not a registered house.
10. **Large leftovers.** At least 500 m² and not a registered house. Becomes `industrial`.
11. **Unregistered additions.** A bld2-added building that is not a dwelling becomes `outbuilding`.
12. **House split.**
    - `house_new` if the roof is clay tile or standing seam (orthophoto confidence ≥ 0.5) or dark (luminance < 105), **and**
      the outline has 6+ corners, or the building is more than 1.5 km out, or it is at least 150 m².
    - Otherwise `house_wood` if it is 120 m² or less, the wall is 5 m or less, it is within 1 km, it has 8 corners or fewer,
      and the roof is not tile or seam.
    - Otherwise `house_soviet`.

The thresholds are round numbers. The house-split cut-offs come from a small grid search (area, wall, distance, corners)
that maximised balanced recall over the three house types. Every option scored between 0.43 and 0.45 balanced, where
chance is 0.33. No ML is used, because more flexibility cannot help when the inputs do not hold the answer.

## 5. Facade, roof and window rules per type (existing spec fields)

These are written for a wrapper that runs after `buildingSpec`/`bld2Look`.

- **Fields it must not touch:** `h`, `rh`, `pitched`, `hip`, `ridge`, `tops`, `skel`, `chim` when LiDAR is present. Roof
  colour always stays with `roofsApply` (the orthophoto).
- **Defaults for buildings without LiDAR:** the `h` value given in each row below.
- **Material picks:** `hash(w.id+'ht')` picks `sty` from the type's `MIX`.
- **Wall colours:** taken from the labelled looks (p10–p90 per channel):

  | Material | Range |
  |---|---|
  | silicate | [.80–.93, .75–.90, .52–.87], cream to light yellow |
  | brick | 38% red [.62, .34, .24]; the rest are BRICK light |
  | plaster | [.78–.93, .73–.91, .54–.87] |
  | plank | the WOOD palette, which spans p10 [.30, .22, .19] to p90 [.88, .89, .82] |
  | sheet | [.60–.78] grey |

| Type | `sty` mix (fitted) | Wall colour | Roof (`roofSty`) | Windows / extras | `h` when no LiDAR |
|---|---|---|---|---|---|
| block | silicate .45, panel .30 (forced when `panel()`), plaster .25 (renovated: PASTEL light, `wall2` + `band` ≈ h−3 for the two-tone insulated look, as on c2909/c3512) | silicate [.84,.82,.76] / [.80,.77,.70] / [.86,.83,.72]; panel [.78,.77,.74] or peach [.89,.78,.65] | flat → `flat`; LiDAR hip → `asbestos` | `windows:true`, `balcony:true` (loggias; 5 looks set it), `chimney:false`, `dormer:false`, `kind:'apartments'` | 15 |
| midrise | plaster .55, masonry .20 (yellow silicate or red brick), shop .15 (centre, ground floor: `sty:'shop'` + `wall2` plaster, `band` 3.5), plank .10 | plaster [.78–.93, .73–.91, .54–.87] incl. salmon/ochre | keep LiDAR hip/gable; `asbestos` if the ortho roof is grey (sat < .1), `sheet` if painted | `windows:true`, `balcony:true` only for PASK 140/150, `chimney:false` | 7.5 |
| house_soviet | plaster .43, masonry .42 (silicate cream or yellow 60%, red brick 40%), plank .12, sheet .03 | plaster or BRICK as above | `asbestos` unless the roofs step gave `t`/`s`; keep LiDAR gable/hip | `windows:true`, `chimney:true`, `dormer` automatic, `balcony:false` | 4.6 |
| house_wood | plaster .36, masonry .30, plank .26, sheet .08 (plank is twice as likely as in house_soviet) | WOOD palette for plank; plaster light | `asbestos` (grey) or `sheet`; prefer steep gable `rh` ≥ 3 when no LiDAR | `windows:true` (the WIN_FIX small window applies), `chimney:true`, `blankGable:false` | 3.0 |
| house_new | plaster .60 (white, light grey, beige), masonry .28 (clinker or red), plank .12 (dark cladding) | plaster [.88–.95] near-white; dark plank [.30, .22, .19] | `tiles` if the ortho class is tile, else `sheet` | `windows:true`, `chimney` .5, `dormer` automatic | 4.4 |
| outbuilding | sheet/corrugated .42, plank .26, masonry .15, plaster .10, shop .07 (kiosks) | B2_METAL, B2_BOARD, B2_BLOCK (as bld2Look) | `corrugated` or `asbestos`; flat if over 30 m² and not 4-corner | `windows:true` with `faces` all 0 on garages and on plank sheds under 30 m², `chimney:false`, `dormer:false`, `kind:'shed'` | 2.6 |
| retail | plaster .50, shop .25, masonry .10, sheet .10, panel .05. 1 storey: `sty:'shop'` + `wall2` sheet grey [.56,.57,.58], `band` 3.2; 2+ storeys: plaster with a shop floor | shop [.90,.87,.80]; plaster light | `flat` when flat, else from the ortho | `windows:true`, no balcony, chimney or dormer, `kind:'commercial'` | 4.5 |
| public | plaster .75, masonry .15, shop .10 | white or cream plaster [.90–.93] | from the ortho; hip stays | `windows:true`, `balcony:false`, `chimney:false`, `kind:'civic'` | 9 |
| industrial | corrugated .60, plaster .30, panel .05, plank .05 | B2_METAL / B2_BLOCK | `corrugated` or `asbestos`; flat or low gable from LiDAR | `windows:false` on halls; `faces` with windows on the road-facing edge only for workshops under 300 m²; `kind:'industrial'` | 5.5 |

`MIX` in classify.py is the machine-readable version of the `sty` column, grouped by material family
(masonry = brick/silicate, wood = plank, metal = sheet/corrugated/none, shop = shop/glass, panel = panel/block).

## 6. Validation

**How the reference labels were built** (`gold()` in classify.py).

- **Photo material decides most of them:** `shop` → retail, `industrial`/`corrugated` → industrial (or outbuilding under
  120 m²), `sheet`/`none` → outbuilding, `panel`/`block` → block, `wood`/`plank` → house_wood, brick/silicate house →
  house_soviet.
- **Data decides the rest, which makes those classes optimistic:**
  - Size and use come from LiDAR, the look `h` and PASK (public, retail, midrise, block).
  - Landmarks come from their step reports (`LM_GOLD`).
- **Plastered houses get no fine-level label.** 138 of them are labelled only as family "house". The street-file roof
  colours are palette guesses (for example `[0.62,0.25,0.17]` and `[0.24,0.25,0.27]` repeat dozens of times) and the 2024
  orthophoto often contradicts them, so they cannot date a house.
- **The Soviet/post-2000 split is unvalidated.** No reliable label separates `house_soviet` from `house_new`.

Results: 468 labelled buildings, 2 dropped as height-noisy, 328 with a fine label and 466 with a family label.

```
gold \ pred     block midrise house_s house_w house_n outbuil  retail  public industr   n  recall
block              12       0       0       0       0       0       1       0       0  13   0.92
midrise             0      17       2       0       0       0       0       1       3  23   0.74
house_soviet        0       0      87      24       7       6       0       0       0 124   0.70
house_wood          0       3      25      18       3       8       1       0       0  58   0.31
outbuilding         0       0       2       5       0      41       0       0       0  48   0.85
retail              0       0       3       0       0       5      18       2       0  28   0.64
public              0       0       0       0       0       0       0      17       1  18   0.94
industrial          0       1       5       0       0       1       2       0       7  16   0.44
accuracy (9 types) 0.662 on 328   family accuracy 0.871 on 466 (today's kind: 0.779)
wall material odds on 457 looks: today 0.347, typed MIX 0.355, typed refitted 2-fold 0.338
```

The self-check covers:
- synthetic buildings for every rule branch
- the panel rule on a known panel block and a known silicate block
- MIX rows that sum to 1
- one type for every building
- accuracy of at least 0.6, family accuracy of at least 0.8, and typed odds above today's

## 7. Weak spots

1. **Wall material is invisible.** Wooden versus brick versus plastered, and Soviet versus post-2000, are priors, not
   observations. House_wood recall is 0.31, and the material odds are no better than today. The visible gain is in form
   and use; house facades will be about as often wrong as now, though better calibrated per type. Getting this right
   needs the Registrų centras wall-material and construction-year fields (§1.3).
2. **The labels are thin and biased.**
   - All 13 photo-matched streets lie within about 1 km of the centre, plus the Jurbarko/Kalno edges. Rural Raseiniai has
     almost no labels.
   - Blocks (13), industrial (16) and public (18) have few examples. The panel variant rests on 2 buildings.
   - Use and size labels share inputs (PASK, LiDAR height) with the rules, so recall for retail, public, midrise and block
     is optimistic.
   - Street-file roof colours and some report descriptions are stale.
3. **The cadastre and the thresholds are brittle.**
   - PASK meanings are inferred, not read from a classifier.
   - 4,341 buildings (52%) have no use code (`pa0` or no match), so their type rests on size and height alone. The
     `pa0` / under 120 m² / wall under 2.6 m → outbuilding rule will catch some real low houses.
   - The "PASK 210 more than 900 m out → industrial" rule rests on 4 labels.
   - Kiosks under 40 m² come out as outbuildings, which costs 5 of the retail misses.
   - 1,784 buildings have no LiDAR, and for them the type rests on area and cadastre only.

## 8. Integration plan for a later `housetypes` step

**Files.**
- `pipeline/housetypes/build.py` holds features.py and classify.py, unchanged except for paths. It runs offline on a
  pre-step page, like `bld2_build.py`, and writes `pipeline/housetypes/data.json`. Its output is committed so that
  `build.sh` never recomputes it.
- `pipeline/add_housetypes.py` splices `housetypes.js` and a blob `HTD="idx:code;..."`. Each code is one letter, and
  `house_soviet` is the default and is left out. That makes the blob about 20 KB (19.7 KB measured).

**Where it goes in `build.sh`.** Directly after `bld2` and before `trees2`. Any position after `bld2` and `roofs` works,
because the wrapper runs at spec time.

**The wrapper.** It follows the same pattern as bld2 and kit:

```js
{const bs=buildingSpec;buildingSpec=(w,pts,area)=>htLook(bs(w,pts,area),w,pts,area);}
```

So `htLook` sees the finished spec after `facadeRefine`, `roofsApply`, `facade2` and `bld2Look`. The kit wrapper later only
adds `sp.gar`.

**`htLook` must return the spec untouched for any of these** (the offline step also leaves them out of `HTD`):
- `LOOK[w.id]`: all 457 street looks and the 44 kit buildings inside them, plus the 22 v37 looks, landmarks2 (c2475, c92),
  club, gvhouse, house5a and maxima.
- `KIT[w.id]`, as a belt and braces check.
- Landmark footprints replaced by GLBs: c92, c219, c171, c2159, c3293, c2134, c2683, c2940, c170, c2158, c2181, c8100,
  c19, c5290, c7167, c2910, c2911, c2904, c2909, c1525, c2467, c1583, c1826, c4779. features.py's `LANDMARKS` is the list.
- `BLD2` classes g/h/f/a/s/m and every `t.bld2` building except class `r`. bld2Look already styles those, and `r` dwellings
  may take a house type.
- `t.facade` (the 18 tour-video colours), `kind==='church'`, and FX.over.

In total that leaves 5,905 buildings to restyle.

**What `htLook` sets.**
- From the §5 table: `sty`, `wall`, `wall2`/`band` (two-tone blocks and shop floors), `windows`, `faces` (windowless garages
  and halls), `balcony`, `chimney`, `dormer`, and `roofSty`, but only when `ROOFS` gave no `t`/`s` class.
- `h` only when the building has none of `t.lidar`, `t.roof`, `t.parts`, `t.skel` or `gba:height`.
- It never sets `roof`, `pitched`, `rh`, `hip`, `tops` or `skel` on a measured building.
- `blk` stays: the old block rule already picks silicate for 4-corner blocks. Set `sp.blk=false` when the type is not
  block or midrise, so the 22 m rectangle rule cannot turn a hall into a block.

**Phase 2: changing `kind`.** Changing `kind` (house, shed, apartments, commercial, civic, industrial) is the biggest
visible win, because it fixes the 260–900 m² coin flip. It also moves gameplay and props:
- `world.buildings[].kind` drives garden fences (line ~1247), mailboxes, wells and doghouses (props2), and wall logs and
  bales.
- `winFix` and the 75% chimney rule depend on `kind==='house'`.

Put the kind change behind its own flag and diff the prop counts.

**Tests.** `work/test_housetypes.mjs`:
- type counts in `W.buildings` match `data.json`
- every guarded id has a byte-identical spec with and without the step (stub `htLook` to the identity)
- the build is deterministic
- `test_streets`, `test_kit`, `test_bld2`, `test_facades`, `test_roofs` and `test_props2` still pass
- `views.mjs` and `imgdiff.mjs` over the 7 views; `fps.mjs` (merged geometry is unchanged in size, so fps should not move)
