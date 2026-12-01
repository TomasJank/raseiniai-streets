# Houses from photos

How to make a house in the game look like the real one from photographs. Read `LESSONS.md` first (rules 0, 7, 8, 16 matter here).
Everything below was read from the scripts. Where a script does not do a step, the text says "not there yet".

## 1. Two routes

| | Kit description (default) | Own Blender model |
|---|---|---|
| What | a few lines of data per house in `pipeline/kit/looks/<street>.json`, keyed by building id (`"c449"`) | `research/assets/houses/<name>/` with a build script, a glb, a step in the page |
| Size and position | from the map outline and LiDAR; the photos only give the look | modelled by hand |
| Cost | minutes of data, almost nothing in the page | a script of some 20 KB and hours of agent work per building, about 200 KB in the page |
| Today | 44 houses in six files (`gintaro`, `jurbarko`, `maironio`, `stonu`, `vilniaus`, `vytauto-didziojo`) | 18 folders under `research/assets/houses/` have a build script (the churches, iki, kultura, lidl, maxima, maximax, pastas, policija, savivaldybe, sportas, squares, stotis, vil1 to vil3, vysniu5a, zvyryno2 and gintaro_aivaras); for example Gintaro g. 18, `research/assets/houses/gintaro_aivaras/build_aivaras.py` with `research/assets/houses/blendkit.py`, game side `pipeline/aivhouse.js` and `pipeline/add_aivhouse.py` |

Use a model only for a building that matters to the story or has a shape the kit cannot make. This file does not cover the model route.

## 2. The kit route

1. **Input.** The owner pastes 2 to 4 photos into the chat, or names a house on a street that has Mapillary photos.
   The photos are `refs/mapillary/<street>/<date>_<id>.jpg`. `pipeline/kit/views/<street>.json` lists each one with `lat`, `lon`,
   `ang` (compass angle), `cam` (focal length as a fraction of the long side) and `w`, `h`.
   `python3 pipeline/kit/photo_views.py <street>` writes that file (needs `~/.mapillary_token` and network; panoramas are skipped).
2. **Find the building id.** Ids are `c` plus the index of the building in the page's map data.
   - `python3 pipeline/street_ids.py "Gintaro g."` lists every building within 45 m of the street: id, OSM kind, name, size, game `x z`
     (metres, x east, z south), `lat lon`, distance to the street, side of the street. A `*` after the id means another step already
     styles it; leave it alone.
   - Address to id: not there yet. `street_ids.py` says the data has no `addr:street` and prints no house numbers. Take the photo's `lat lon` and `ang` from the views
     file, pick the buildings in that direction 8 to 40 m ahead from the `street_ids.py` list, and check the pick by rendering it (step 5).
   - From a building to photos: `python3 pipeline/kit/sheets/owner/mly.py outdir c2514 ...` asks Mapillary for frames 8 to 30 m from the
     house that look at it 20 to 75 degrees off-axis. It writes `cand_<id>.json` and a contact sheet `cands_<id>.jpg`. Needs the token.
   - A photo pasted in the chat has no position: ask the owner for the street and the nearest corner.
   - The id must have a look (wall, roof, `sty`, `h`, ...) in `pipeline/streets/<street>.json`; `add_kit.py` skips it otherwise
     (`add_kit: skipped: ... has no look in streets/...`). A look in the street file is the base the kit builds on; see `pipeline/streets/README.md`.
   - `python3 pipeline/add_kit.py --sides c449` prints the house's walls: edge index, length, compass side, metres to the road, and the
     name the kit gives it. It also lists the rectangles ("wing 0, 1, ...") the game splits an 8-plus-corner outline into.
3. **Read the photos in kit terms.** For each visible wall: windows per storey, door, porch, chimney, plinth, extensions, dormers, roof
   material, wall material. Compare the compass side of each wall in `--sides` with the camera's `ang` (a camera looking SW sees walls
   that face NE). Write down what the table below cannot say. Not in the kit: roof direction of a four-corner house (the street look's
   `ridge`), per-window size or shape, frame colour per window, columns, solar panels, aerials, a close-board fence.
4. **Add the entry** to `pipeline/kit/looks/<street>.json` (see the vocabulary). Then
   `python3 pipeline/add_kit.py --check pipeline/kit/looks/<street>.json` (prints `ok: N houses` or each bad value; no browser).
   Files starting with `_` are skipped by the build; `_example.json` uses every key.
5. **Render from the photo's angle and put it next to the photo.** See "Renders" below.
6. **The owner looks at the pair** and says whether it looks alike. A change that alters what the player sees is the owner's call (rule 0).
7. **Check:** `sh work/runtests.sh <page> kit`. Rule 7 says how the kit suite runs (on HEAD's chain, not on the page given) and which of
   its checks flake or fail today. A bad value does not stop the build: it is ignored and the page logs `kit: ignored c1298.door; ...`.

A house with no entry still gets the kit's automatic doors, windows (one per 4.2 m of wall) and roof boards. An entry replaces them only
for what it names.

### Vocabulary

Every key is optional. Colours are `[r, g, b]` with each value 0 to 1. Unknown keys are errors in `add_kit.py`.

**Walls** are `front` (the wall nearest a named street, among walls of 2 m or more), `back` (opposite), `left` and `right` (as you
stand in the street facing the front wall, not as the photo shows them), or an edge index from `--sides` (a number, or a string like
`"3"` as a JSON key). `front` below can override which edge is the front. `at` is a fraction 0 to 1 along a wall from its left end as
you face that wall from outside.

| key | value | draws | real example |
|---|---|---|---|
| `front` | edge index | makes that edge the front | `"front": 0` (jurbarko c1298) |
| `win` | `{wall: [row, ...]}` | windows; the wall's automatic windows go, `[0]` leaves it blank | `{"front":[2,2,1],"left":[2,1]}` (gintaro c449) |
| `winShape` | `normal` `wide` `narrow`, or `{wall: shape}` | window width x1, x1.7, x0.7 | `{"front":"wide"}` (vilniaus c2022) |
| `winSize` | `small` `normal` `large`, or frame width in m 0.4 to 3, or `{wall: size}` | smaller or larger windows (.75, 1, 1.3 times); a wall with no `win` row keeps its automatic count | `{"front":1.1}` (vilniaus c2463) |
| `frame` | colour | window frame and door frame colour | `[0.95,0.95,0.95]` (jurbarko c1401) |
| `door` | object or list: `side` (front), `at` (0.5, or a list), `type` `single` `double` `glass` `garage`, `col`, `steps` true/false, `porch` `none` `canopy` `closed` `recess` | a door; `canopy` small roof, `closed` enclosed porch, `recess` dark opening with a brick pier | `{"side":"right","at":0.2,"type":"single","col":[0.6,0.12,0.1],"steps":true,"porch":"canopy"}` (maironio c2982) |
| `gable` | colour | both gable triangles | `[0.92,0.92,0.9]` (jurbarko c1401) |
| `gableSty` | material name | gable triangle material (names as `walls` `sty`) | `"planks"` (vilniaus c2466) |
| `plinth` | colour | foundation strip round the whole outline | `[0.4,0.4,0.4]` (gintaro c578) |
| `plinthH` | m, 0.1 to 1.5 (0.5) | its height | `0.4` (stonu c2332) |
| `ext` | object or list: `side`, `at` (0.5), `w` share of wall 0.1 to 1 (0.5), `d` m out 0.8 to 12 (3), `h` 2 to 8 (2.6), `roof` `flat` `lean` `gable` (lean), `wall`, `roofCol`, `glazed`, `sty` `plaster` `brick` `silicate` `plank` `panel` `corrugated` `sheet` `none`, `win` (one row), `door` (position), `doorCol` | an extension, lean-to, veranda or garage block | `{"side":"back","w":0.7,"d":2.5,"h":2.4,"roof":"flat"}` (gintaro c578) |
| `balc` | object or list: `side`, `at`, `w` share (0.35), `floor` 1 to 20, `col` railing | balcony slab and railing | `{"side":"right","at":0.5,"w":0.4}` (jurbarko c1484) |
| `chim` | count 1 to 4, or a list of up to 4 fractions | chimneys on the ridge, measured from the ridge end nearest the front wall's left corner; replaces the automatic one | `[0.85]` (gintaro c449) |
| `dorm` | object or list: `side` (an eaves wall), `n` 1 to 6, `type` `gable` `shed` | dormers; `shed` is one wide box with `n` windows | `{"side":"front","n":2,"type":"shed"}` (jurbarko c1298) |
| `xg` | object or list: `side` (eaves wall), `at`, `w` m 1 to 16, `d` m proud 0 to 12, `rise` 0.3 to 1.4, `wall`, `gable`, `roofCol`, `win` rows, `up` m 0.4 to 4, `size` | a cross gable; with `up`, a wall dormer from the eaves | `{"side":"right","at":0.7,"w":4,"rise":0.85,"win":[1,1]}` (maironio c2982) |
| `wings` | list, one entry per rectangle (`--sides` numbering), `null` skips: `ridge` `street` `across`, `rh` 0.5 to 8, `h` 2.2 to 30, `roof` `gable` `hip` `flat`, `d` m 1 to 40 | roof and height of each part of an L, T or stepped house; `d` cuts a part short, flat roof behind | `[{"roof":"gable"}]` (jurbarko c1624) |
| `roof2` | object or list: `at` `[from, to]` along the ridge, `side` `front` `back` `both`, `col`, `sty` `tiles` `sheet` `flat` `corrugated` `asbestos` | part of the roof re-covered; four-corner gable roofs only | `{"at":[0,0.5],"side":"both","col":[0.19,0.2,0.22],"sty":"tiles"}` (vilniaus c2465) |
| `walls` | `{wall: {col, sty, at: [from, to]}}`, `sty` one of `brick` `silicate` `plaster` `roughcast` `planks` `boards` `concrete` `corrugated` `asbestos` `tiles` `profile` `bitumen` | one wall, or the stretch `at`, in another colour or material | `{"front":{"col":[0.9,0.6,0.56],"at":[0,0.33]}}` (vilniaus c2466) |
| `shut` | colour | shutters beside every window the `win` rows draw | `[0.25,0.32,0.22]` (only in `_example.json`) |
| `halfHip` | `true` (0.35) or 0.15 to 0.6 | half-hipped gable ends; houses drawn as one rectangle | `0.35` (vilniaus c2022) |
| `noTree` | `true` (plot in front of the front wall), a wall, or m 0.5 to 30 round the house | removes generated trees there | `12` (vilniaus c2462) |
| `noFence` | `true` or a wall | removes the generated garden fence in front of that wall | `true` (maironio c2984) |

**`win` rows.** One entry per storey from the ground (storeys = height above base divided by 3 m, rounded, at least 1). A row is a
count (evenly spaced, 0 to 12) or a list of `at` positions. Windows are 1.92 m wide before `winShape` and `winSize` (a one-storey wall of a house without `winSize` takes the automatic one-storey size instead). On a gable end
(the triangle wall) the row after the last storey is the attic window and one more is a small loft window near the apex, so `[2, 1]` on a
one-storey gable end is two below and one in the gable. A row with no wall under it is dropped with a warning. A ground-row window whose
centre is within 0.75 m of a door's edge is not drawn. **Sunk windows:** a window whose sill the ground reaches (highest of three points
across it, 15 cm out, within 0.1 m) is not drawn; on a slope the row would sit in the ground (`kit.js`, near "sunk").

### Renders

All of these run the game in a browser. Rule 8: one browser at a time, so ask who has it first. Build "before" and "after" pages from
your own snapshot (rule 3, `sh pipeline/build.sh /abs/out.html`); "before" is the same tree without your entry. They use Playwright from
`/Users/tomasjankauskas/Desktop/Projects/career-ops/`. Write outputs to your scratch folder, never into tracked `pipeline/kit/sheets/`.

- `node pipeline/kit/shots.mjs page.html views.json outdir` writes 1024 px JPGs, sun at 13:00, cars and people hidden, page `kit:`
  warnings printed. Each view is a record from `pipeline/kit/views/<street>.json` (camera at the photo's position and compass angle,
  1.4 m up; optional `dx dz dy dang` to correct it, `snap` to put it on the nearest road), or `{"name": "c449_front.jpg", "bid": "c449",
  "edge": 1, "dist": 12}` for a square-on view of one wall (edge from `--sides`). Photo views are named `<file with / as _>`.
- `python3 pipeline/kit/sheet.py before_dir after_dir out_dir c449=gintaro/<photo>.jpg` writes `out_dir/c449.jpg`: photo, game before,
  game after from the photo's viewpoint, then the front, left, right and back views (`c449_front.jpg` ...) before and after.
- Same-angle crop: `node pipeline/kit/camshots.mjs page.html views.json outdir`, then
  `python3 pipeline/kit/camsheet.py views.json before_dir after_dir out.jpg`. A view is `{bid, frame, x, z, head, w, h, f, photo, box}`
  (game `x z`, heading in degrees clockwise from north, pixel size, focal in pixels, 0.75 x `w` fits Mapillary, photo path, crop box in
  photo pixels). The sheet is photo | before | after, cut to the box. `python3 pipeline/kit/sheets/owner/cam.py <frame id> ...` prints
  `x z head` for Mapillary frames, taking the heading from the next frame of the sequence (Mapillary's compass angle is often off); you add
  the rest by hand. Example: `pipeline/kit/sheets/owner/same_angle.json`.
- Five views of a house (four walls square-on plus the street side): `python3 pipeline/kit/sheets/owner/views.py out.json c2462:1 ...`,
  render with `pipeline/kit/sheets/owner/shots.mjs`, join with `pipeline/kit/sheets/owner/sheet.py`. Its label "v71" is hard-coded.
- Not there yet: one command from "building id + photo" to the side-by-side sheet; `camsheet.py` needs `x z head` and `box` made first.
- Not there yet: placing the camera for a photo pasted in the chat (no position, heading or focal length). Use square-on views and judge
  by eye, or set `x z head f` in a `camshots.mjs` view by hand.

## 3. Privacy and licence

- The repo and the game page are public (rule 16). Do not put the owner's own photos of private houses anywhere tracked; `refs/` is not
  git-ignored. Photos pasted in the chat stay in the chat, and a sheet that contains one stays in scratch.
- Mapillary photos are CC BY-SA 4.0. Each file in `refs/mapillary/` needs its row in `refs/mapillary/CREDITS.tsv` (`file`, `credit`,
  `source`, `note`, tab separated). Every one of the 510 photos there has one today.
- No photograph goes into a model's texture.

## 4. Not used

- Photogrammetry: needs dozens of overlapping photos from all round the house; street photos show one or two sides.
- AI image-to-3D generators: guess the unseen sides, wrong dimensions, messy meshes.
- Both bake the photos into textures: heavy, off-style, and they publish pictures of private houses.
