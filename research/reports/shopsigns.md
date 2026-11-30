# shopsigns: fascia signs from OpenStreetMap names (2026-11-26)

Files: `pipeline/geo/fetch_shops.py`, `pipeline/shopsigns/shops.json` + `SOURCE.md`, `pipeline/shopsigns.js`,
`pipeline/add_shopsigns.py` (inserts the data and the code before `// ---------- boot ----------`), `work/test_shopsigns.mjs`.
Scratch: `work/shopsigns/` (`views.mjs` makes the shots). Base: `work/round/base2.html`.

## What changed
- **Fetch (offline, stdlib).** One Overpass query for a box of x -2300..1800, z -1900..1500 m around the town:
  `nw["shop"]["name"]` plus `amenity` cafe/restaurant/fast_food/bank/pharmacy/bar/pub/post_office, `out center tags`.
  It rotates three endpoints with backoff, writes each answer to a temp file, and accepts it only if `elements` is a list and
  there is no `remark`; otherwise `shops.json` is left as it was. Output `[name, x, z, kind]`, `ensure_ascii=False`, same name
  within 4 m dropped. The projection is the game's own (`KX`/`KZ`/`LAT0`/`LON0` from `pipeline/geo/lks94.py`, the same
  equirectangular formula as `buildWorld`). Check: the OSM Norfa lands at (-93, -191) and the game's hand-built Norfa sign
  is at lat 55.37913, lon 23.11855 = (-92, -190); all 26 points fall inside a building footprint.
- **Runtime.** After `buildClub` (end of `buildWorld`) `ssBuild` makes one 2048 x 120 canvas atlas (8 columns of 256 x 40 cells,
  bold Arial, shrunk to fit; Arial covers ąčęėįšųūž), one `BufferGeometry` and one mesh, so one draw call. For each
  shop it takes the walls of the building the point is in (else buildings within 25 m, found through my own 32 m grid), the
  nearest wall at least 3 m long, checks the outward side with `W.inBuilding`, puts the quad 6 cm off the wall, width
  clamp(1.6+.32 len, .8, 5.5) and at most wall length - .8, height width x 40/256, 2.5 m apart. Height is 3.4 m above `GY`, lower
  under the eaves for buildings under 7 m (eaves taken as .6 of the building height, never under 2.3 m).
- **Skipped:** footprints of every landmark model (Lidl, IKI, Maxima XX, Maxima X, station, post, civic, public, church,
  sport; ids in `LM`) and the buildings within 8 m of the club's painted signs (Norfa/vaistinė, Autodalys, Baldų centras)
  and Gvidas's house and Baltic Petroleum's front. Shops named Baltic Petroleum are dropped.
- **Colours.** Plain wordmarks, no logos: Maxima (red on white), IKI, Norfa, Rimi, Lidl, Aibė, Circle K, Viada, Swedbank, SEB,
  Luminor, Eurovaistinė, Camelia, Gintarinė, Benu, Senukai, Topo, Lietuvos paštas, plus DNB, Bitė and Milda. Other names get a
  muted hashed background with light text. Emissive is `diffuse x uNight x k`, k .4 for chains, .25 for the rest of the
  brands and .22 for hashed ones; look2 multiplies by 2.5, so it stays a gentle glow with little bloom.
  Colours are authored as display values with `NoColorSpace`, as look2 requires.

## Numbers
- **26 shops** in OSM (that is all Raseiniai has named): Lidl, 2 Kebabai, Lafa pizza, IKI (x2), Euro Vaistinė, Maxima XX, Troliu,
  Bitė, Varle, Swedbank, Benu (x2), Raseinių paštas, DNB, Norfa, Optikos pasaulis, Milda, Picasa Pizza, Maxima X, Dubysa,
  Jozita, Baltic Petroleum, Skuba, Prabauda. Chains found: Maxima (2), IKI (2), Lidl, Norfa, Swedbank, Benu (2), Euro Vaistinė,
  DNB, Bitė, Milda, Baltic Petroleum, Lietuvos paštas (as Raseinių paštas). No Rimi, Aibė, Circle K, Viada, SEB, Luminor, Camelia,
  Gintarinė, Senukai or Topo Centras exist in OSM here; their colours are in the table for when they appear.
- **14 signs placed**; the other 12 sit on landmark or club footprints (Lidl, IKI, Maxima XX with Euro Vaistinė and Troliu in
  the same footprint, Maxima X, Swedbank, post, Norfa, Baltic Petroleum) or had no free wall: Lafa pizza and the second Kebabai
  (walls too short or blocked by the neighbour).
- **Render cost** (Metal, 1280x720 through `gfxRender`, machine shared with other agents, 12 interleaved A/B rounds of 8
  frames, median): 20.3 ms with the signs, 19.6 ms without, +0.7 ms (inside the noise; one draw call of 28 triangles).
  Atlas 2048 x 120 px, 0.3 MB of texture memory plus mipmaps.

## Shots (`work/shopsigns/shots/`, 1280x720)
`main.png` / `mainN.png` (Benu, Vilniaus g. side), `maxima.png` / `maximaN.png` (Bitė, by Maxima XX), `side.png` / `sideN.png`
(Picasa Pizza, a side street). Night shots show the glow; the muted signs read as dim boards, the yellow Bitė sign as lit.

## Tests
`node work/test_shopsigns.mjs page.html`: signs placed, one mesh, every sign 6 cm off a wall with free space in front, spacing
>= 2.5 m, size and height limits, none on landmark footprints, atlas size, Lithuanian glyphs measured, data shape, night render
shows the yellow sign, render ms. PASS. `test_look2`, `test_fight2`, `test_policehit` PASS on `work/shopsigns/out.html`.

## Tried and dropped / limits
- Unknown ground-floor level: in three-storey blocks (Benu, DNB) the 3.4 m sign sits at the first-floor window line, as in the
  source repo. The data has no floor information.
- Signs are on the wall nearest the OSM point, not necessarily the street side; a point inside a courtyard building may get
  a back wall.
- The game's own floating name labels (e.g. "Kebabai") still show on top of the signs.
- The base's generated shop fronts (fascia bands in `fdMat`) are not detected; they only exist on a few buildings and none of
  them is among the 14 placed.

## Credits to add
OpenStreetMap is already credited; shops.json is OSM data under ODbL and needs nothing more. Method follows slop-helsinki
and slop-newyork (MIT), nothing copied; list as inspiration if the credits page does that.

## Revision after integrator review
- Signs now sit in the band between ground-floor window tops and first-floor sills: 2.5 to 3.3 m above the lowest ground of
  the footprint (2.5 to 2.85 m on houses and sheds, whose upper windows start lower; under the eaves on buildings under 7 m).
  If the band is too thin the sign shrinks to fit, and below 2 m wide it is skipped.
- The wall is the one facing the nearest road (road grid, `roadD` of a point 2 m in front of the wall, plus half the distance
  to the OSM point). Signs are 20% larger (width up to 6.6 m).
- The club's buildings are skipped by containment of their sign points, so Norfa no longer gets a second sign. 13 signs
  placed (Lafa pizza now gets one). Windows are texture-based, so the clearance is by height only; it is not checked per bay.
- Re-shot all six views; test_shopsigns PASS.

## Placement rewrite after the owner's "labels are off" report (2026-11-28)
Audit of v89 (`work/shopsigns2/audit.mjs`, page-side checks in `work/shopsigns_audit.js`): 12 of the 13 signs were bad. Reasons
counted: sign inside the window rows (12), overhang of a wall end (6), overlapping a balcony, fascia or awning (3), floating
15 to 25 cm off the wall (3), above the roofline (2), on a side wall (2). Worst ten in v89: Benu c3512 (on a balcony row, 33 m wall,
sunk 0.84 m into balcony parapets), Dubysa c948 (inside the shop fascia), Skuba c758 (24 cm off the wall, side wall),
IKI Cento c2929 (above the roofline, 6.6 m on a 2.4 m storey), Kebabai c7195 (above the roofline, floating), Picasa Pizza c2957,
Benu c2932, Varle c2658, Bite c2220, Lafa pizza c2182 (all over windows).
The grey boxes beside Benu are balconies from the c3512 kit description (`balc`, floors 1 and 2) and the fascia boxes from
the base shop code, not signs; they sit on the wall as modelled.

Rules now (`ssBuild`, `ssScan` in `pipeline/shopsigns.js`):
- the building is the one the OSM point is in, else the nearest outline; no jumping to a neighbour; skipped landmarks stay skipped.
- of its walls (at least 3 m, free in front) the two facing the nearest road best are tried (road grid, 2 m in front of the wall).
- the storey grid is the one the facades use (`yb`, wall top, `round(h/3)` storeys, windows from .2 to .8 of a storey). The sign
  goes in the band between window rows, centred on the first floor line, or just under the wall top on a one-storey shop.
- one pass over the town's merged triangles and the `fx_*` shop details finds what stands more than 10 cm proud of each wall
  (balconies, porches, awnings, fascias, poles); the sign slides along the wall from the door (kit `door` entry) or the OSM
  point to the nearest clear span, with 30 cm margin from the wall ends, shrinking by 15% up to four times, else the next band, the
  next wall, else it is dropped. Kit doors are keep-out columns below the door head.
- a sign is flush: the wall plane is read from the wall's own triangles (median over the sign area, +6 cm), and on a shop with a
  fascia it is mounted on the fascia front (+4 cm), clipped to the wall top.
- the sign needs wall behind it (13 of 15 sample points on a wall face), so it can never hang past a corner.
- built after `landmarks2` (the shop details exist by then).
After: 13 signs, 0 bad by the same audit (raycast 5x3 samples per sign: all within +3 to +8 cm of the wall). Dropped: the second
Kebabai (c7195, too short to hold a sign inside the fascia/roofline) and Varle (no clear span within 4 m of the ground on its road
walls); Norfa and the club buildings stay skipped. Cost: `ssBuild` 82 ms once per world build (the triangle pass), render +0 ms.
Shots: `work/shopsigns2/shots/<name>_before.png` (v89) and `_after.png` (same camera), `shots_own/` (camera on the new sign),
`cmp/worst4.png`. Limit: window rows are placed by the storey grid, not read from the textures, so a house whose windows
follow another rhythm can still touch a sill; the test measures the grid, the raycast and the corners.
