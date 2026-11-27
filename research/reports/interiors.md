# interiors: fake rooms behind windows and in shop fronts (2026-11-26)

Files: `pipeline/interiors.js`, `pipeline/add_interiors.py` (inserts before `// ---------- boot ----------`; asserts look2
is already in), `work/test_interiors.mjs`. Base `work/round/base2.html`; scratch, shots and the views tool
(`views.mjs page outdir [W H]`) are in `work/interiors/`.

## What changed
**Building windows** (merged building mesh and the kit mesh, done by wrapping `hsShader` at runtime). Every glass pixel
(`hsG`, styles plaster/old/shop/block/brick/wood/silicate/panel/plank) within 120 m runs interior mapping:
- The tangent frame comes from `dFdx/dFdy(vViewPosition)` and `dFdx/dFdy(vMapUv)` (the same quantities WIN_GLSL uses),
  computed outside the glass branch so the derivatives stay valid. This gives metres per bay and per storey and the view
  ray in wall space with no new attribute.
- The room is one atlas cell (bay x storey, about 3.2 x 3 m), 1.5x the storey height deep (capped at 5 m). A cell
  smaller than 3 x 2.7 m (kit window quads) sits in a room of that size. Box intersection picks the wall, floor or
  ceiling. Rooms are picked per window by hash: six pale wallpapers (green, beige, cream, blue, pink, yellow) with faint
  stripes; boards, linoleum check or red carpet on the floor; a ceiling lamp; on the back wall a dark Soviet wall unit
  (sekcija) with a glass shelf band, a wall carpet with a border, or a framed picture; sometimes a wall carpet on a side
  wall. The room darkens with depth.
- Curtains are on a plane 6 cm behind the glass with their own parallax: 12% none, 30% net curtain (tiulis) only, 38%
  net curtain with side drapes, 10% drawn heavy curtains, 10% roller blinds part-way down. The net curtain is
  translucent white with folds and a faint lace pattern.
- The glass mixes with the sky of the hour (`lkSky` of the reflected ray, a darkened horizon below it) by Fresnel
  `pow(1-|v.n|,2)*.65+.10`. This replaces the fixed, painted daytime sky that houseshade/gfx mixed in. Past 120 m the
  old line applies unchanged.
- On the ground floor, the `shop` style shows a shop room 2.2 m deep (see below).

**Shop fronts** (`fx_shop`, through `fdMat(true)`). The front face of the glass box runs a shop room. The vertex shader
passes the local position in metres and the local view vector (no derivatives needed). The room spans the whole
frontage, 2.4 m deep and 2.9 m high. It has shelving on the back and side walls with boards at a 0.55 m pitch and goods
blocks (varied colour and height, with gaps), a tiled floor, fluorescent strips on the ceiling, and on about 45% of the
3 m bays a counter 1.1 m in (wood or white). Shops are self-lit by day as well (+0.3 x room colour as emissive).

**Night.** The room is lit when look2's lit test says so. The building windows use the same hash (`hh`) and `lkWin`, so
the tint, the per-window brightness, the hour-by-hour share and the TV flicker all carry over unchanged. Lit-room
emission is `lkWin x (room colour x lamp falloff, or the backlit curtain) x 1.7`, which keeps the old average
brightness, so bloom still catches lit windows. Unlit rooms get only the night lighting: dark, with the white curtain
just visible. On shop fronts the whole shop now lights as one, using one hash per shop instead of one per 3 m bay. This
also changes look2's per-bay glow beyond 120 m.

**Distance.** Pixel footprint `m = max|dFdx(vViewPosition)|, |dFdy|` (metres per pixel). Fine detail (lace, stripes,
boards, goods colours) fades out over m = 0.012-0.035. The whole room fades to the window's mean colour (per-window
wall and curtain mix, so distant facades keep their variety) over m = 0.08-0.2. From 100 to 120 m it fades back to the
old glass, and past 120 m nothing runs.

**Off:** `PHONE` (not patched at all), perf2 level >= 3 (uniform `inQ`, a uniform branch), `window.__INT=false`, or
look2 off (it needs `lkWin`/`lkSky`).

Landmark atlas windows and industrial (6) and curtain-wall (7) glass are unchanged. Glass detection, the kit frame
colours and the WIN_FIX one-storey window warp are unchanged: the room uses the unwarped cell.

**Maxima `atlas_glow`/`atlas_sign` bug:** not touched here. `pipeline/fixshader.js` already fixes it, for Maxima and for
every landmark `mk` closure.

## Numbers (Metal, M5 Pro, machine shared with other agents)
`test_interiors` renderMs: GPU time with 10 frames per sync, 30 interleaved on/off rounds in one page (on/off = the
`inQ` uniform, so derivatives and Fresnel are always paid).

| view | 720p on / off | added | 1440p on / off | added |
|---|---|---|---|---|
| block of flats at 14 m (facade-heavy) | 8.72 / 8.69 | +0.03 ms | 15.89 / 15.85 | +0.04 ms |
| same block at 5 m (windows fill the frame) | 8.60 / 8.62 | 0 | 15.38 / 15.03 | +0.35 ms |

An earlier run gave +0.04/+0.08 at 720p and +0.21/+0.28 at 1440p. The added cost is under 0.1 ms at 720p and under
0.4 ms at 1440p. Page size grows by about 7 KB of code, with no data, textures, attributes or draw calls added.

No twinkle (`noTwinkle50m`): at 50 m, a sideways camera step of 3 cm changes the window pixels by a mean of 14.1 with
interiors against 19.4 for the old glass at 720p, and 19.1 against 23.0 at 1440p. The mean colour is calmer than the old
painted glass.

## Shots (`work/interiors/shots/before/` = base2, `after/` = this step, 1280x720 through `gfxRender`)
`flats`/`flatsN` (block of flats at 14 m, 13:00 / 21:30), `flatsClose`/`flatsCloseN` (5 m), `wooden`/`woodenN` (wooden
house), `shop`/`shopN` (fx shop front), `street50`/`street50N` (flats at 50 m), `vilniaus` (street), `kitw1` (kit house
window). I looked at all of them. In the night close-up you can see lamps, drapes, net curtains and side walls in the
lit rooms; by day the windows read as dark rooms behind net curtains instead of flat blue.

## Tried and dropped
- An 0.8 albedo with 0.55 cover on the curtains: every window read as a white sheet by day. Now 0.6 with 0.4 cover.
- A sin x sin lace pattern at 160 rad/m: it gave a moiré checkerboard close up. Now a warped, much fainter pattern.
- Lit-room emission at room colour x 1: lit windows came out at half the old brightness, look2's `windowsOneByOne` and
  `bloomNight` failed, and nothing bloomed. Now x 1.7.
- Per-bay lighting inside shops (look2's hash): one shop came out half dark, half lit in three tints.

## Known limits
- The derivative frame is noisy for one pixel at triangle edges that cross a wall corner. These pixels are almost never
  glass.
- The room fills the whole cell, so the side walls sit at the bay edges, not at the window reveal. Next-door windows of
  the same storey do not share walls, so you could see "through" a party wall at a steep angle (rare, as the room is
  deep).
- At night, unlit rooms show only the curtain under the night ambient. Street lamps do not reach into rooms.
- Shop interiors on atlas shop cells get side walls at every bay. On `fx_shop` the room spans the frontage.
- `test_houseshade`/`test_housetypes` were not run (they re-splice their own step onto a base that already has it; see
  look2.md).

## Tests (all on `work/interiors/out.html`)
- `node work/test_interiors.mjs page.html [W H]`: shaders patched (building, kit, shop, Fresnel), rooms change the close
  view by day and night, shop interior, lit share drives the lit rooms (warm pixels 97 at share 0 against 133,820 at
  0.9), no twinkle at 50 m, off at level 3, render ms. PASS at 1280x720 and 2560x1440.
- `test_look2` PASS (the glass line is kept, so `shadersPatched` still finds it; warm 38/5329/10529; bloom 13.9 against
  11.8). `test_facades` PASS, `test_fixgfx` PASS (smokeNoBlackQuads 0.41%, limit 0.5%), `test_fight2` PASS,
  `test_policehit` PASS.

## Credits to add
- Interior mapping is from Joost van Dongen, "Interior Mapping" (CGI 2008). It follows the slop-newyork
  `js/tsl-materials.js` apartment and storefront nodes (mrdoob, MIT) and the Forza Horizon 4 window write-up (Game
  Developer). The code was written fresh in GLSL and nothing was copied, so credit it as inspiration if the credits page
  lists such things.
