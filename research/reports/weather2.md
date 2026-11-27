# weather2: lying snow, ruts and footprints, frozen ponds, rain rings (2026-11-26)

## What changed
Files: `pipeline/weather2.js`, `pipeline/add_weather2.py`, `work/test_weather2.mjs`. Base `work/round/base.html`
(v85 + water4 + credits2). Page grows by about 10.6 KB.

- **Snow cover.** `ENV.snow` now means the snow *lying* on the ground (0..1). `updateEnv` still writes the falling
  intensity into it; a wrapper moves that to the new `ENV.fall` and writes the cover back. The cover integrates
  `fall/150` per second, so heavy snow whitens the town in about 2.5 minutes. It melts at `max(0,weather.temp)/600` per
  second plus `ENV.wet/300` (rain). At +5 C a full cover is gone in about 2.9 game hours, and below 0 it stays. Falling
  flakes still follow `weather.kind/amt` and are unchanged. Every existing snow consumer reads `ENV.snow`, so it now shows
  the cover: ground and groundtex (grainShader), tree crowns, grass blade height, car grip, and look2/trees3/nature when
  they land. Roofs get `ENV.roof = min(1, 1.6*cover)` (thicker); this is one uniform swap in `facadeShader`, and the
  formula text that houseshade anchors on is untouched.
- **Patchy.** grainShader's snow line is replaced: `smoothstep(pt*.7, pt*.7+.3, cover*k)`, where `pt` is two octaves of
  the existing `gn()`. `k` is 0.75 on asphalt (traffic, thinner), 0.95 on light paving and 1.25 on grass and soil
  (thicker). So the cover starts in hollows and spreads instead of fading in uniformly. groundtex's tile detail no longer
  drops with `uSnow` (the patch mix covers it locally). The hand-made squares (`lmsDrape` sheets of lmsquare, outside
  grainShader) get the same cover: they had no snow before.
- **Ruts and footprints.** A 256x256 R8 `DataTexture` of 0.5 m texels, addressed by world position mod 128 m
  (RepeatWrapping). It is recentred on the player, and rows and columns that wrap into the window are cleared, so no
  ghosts. Each car within 60 m (player, traffic, police) stamps its 4 wheels every frame, filled along the path in
  0.35 m steps with a bilinear splat. The player on foot and pedestrians within 60 m stamp a footprint every 0.7 m. It
  decays by 1/255 every 0.5 s (about 2 minutes), faster while snow falls. Snow reads it (ruts cut the cover and darken
  it a little, like slush). Grass reads it for flattening, which replaces the `uTrail[48]` loop per grass vertex with
  one texture fetch. The old trail code in `updateGrass` is removed. Grass now also flattens on road verges and under
  every nearby car, not just the player's car on grass.
- **Frozen ponds.** Every water vertex gets `aShore`, its distance to its pond's bank (1e4 for streams and draped
  sheets, which never freeze). The ice reaches `W4.ice.value * R * (0.4..1.6)` from the shore, with the factor fixed per
  3 m Voronoi cell, so the edge is a ragged line of plates. `R` covers the deepest pond vertex when the factor is lowest.
  `W4.ice.value` grows at `(-3-T)/480` per second below -3 C (the biggest pond closes in about 2.3 game hours at -6 C;
  small ponds close sooner) and shrinks at `T/400` above 0. The look: plates of slightly different tone, dark cracks,
  darker new ice at the edge, sky gloss, and snow settling on it by cover and noise. water4's whole-surface ice blend is
  replaced by this per-fragment mask. water4's ripple damping by `W4.ice` stays, so a partly frozen pond is calmer.
  - Gameplay: `inWater` is wrapped (`inWater0 -> inWater`) to return false on ice. water3's sinking cars, drowning,
    traffic sinking and `w3Home` all route through it. The same JS Voronoi decides it, so you fall through where the
    picture shows open water. `world.surf` puts cars and people on the pond level. `world.ground` returns 3 on ice and
    `SURF[3] = {max:.9, acc:.3, grip:.1, drag:0}`. The existing tyre squeal (slip based, full volume on surface 3) is the
    skid sound. A thaw under a parked car or a walker sinks or drowns them as before.
- **Rain rings.** Voronoi cells of 0.8 m, each with its own phase. Every cycle a cell's drop moves and is kept only if
  its hash is below `rain^2`. A ring expands to 0.56 m and fades. On ponds it bends the Seascape normal within 35 m. On
  grainShader paving it brightens the ring within 30 m, mostly inside new noise-shaped puddles, which darken wet paving
  by up to 22%. Phones (`W2_LITE`) skip rings and puddles; ice and snow stay (cheap, branch on uniform).

## Numbers (Metal, 1280x720, median; base and out alternated in the order base, out, base, out)
| | base | out |
|---|---|---|
| whole frame, snowy town (full cover + falling) | 19.3 / 18.4 ms | 19.3 / 21.3 ms |
| whole frame, frozen pond filling the screen | 19.5 / 17.0 | 18.2 / 18.7 |
| whole frame, rain on the pond | 20.7 / 18.0 | 18.7 / 20.7 |
| whole frame, wet street at driver height | 18.3 / 17.4 | 19.7 / 19.3 |
| water meshes alone, frozen | 0.87 / 1.43 | 1.00 / 1.10 |
| water meshes alone, rain | 0.67 / 1.20 | 0.87 / 1.05 |
| grass blades alone (60k) | 0.17 / 0.26 | 0.13 / 0.17 |
| `updateEnv` JS per call (traffic and peds near, snowing) | 0.117 / 0.118 | 0.107 / 0.110 |

Other agents shared the GPU, so the whole-frame differences are inside the noise (±2 ms between identical runs). The
water shader costs about 0.1–0.2 ms more (Voronoi ice and rings, both behind uniform branches). Grass is about
0.05–0.1 ms cheaper without the 48-uniform loop. The rut texture upload (64 KB when it changes) and the decay loop
(65k bytes every 0.5 s) do not show in `updateEnv`. Splice-time cost: the shore distance per water vertex is computed
once at build.

## Tests
`node work/test_weather2.mjs work/weather2/out.html work/weather2/base.html`: PASS (18 checks). It checks:
- cover timing: about 143 s to 0.95 under heavy snow; 0.95 still after 2 cold minutes; a thaw takes 2.86 game hours;
- the town stays white after the snow stops (before: it vanishes);
- the cover is patchy: share of white pixels 0.04/0.04/0.16/0.29/0.32 at cover 0/.25/.45/.7/1;
- ruts: stamps, 15 levels of pixel change, and grass uses the texture with no loop;
- footprints;
- the toroidal window clears;
- no ice at -1 C;
- freezing from the shore with the centre still open;
- on the ice `inWater` is false, ground is 3 and grip is .1; a car drives without sinking at the pond level and slides;
- a walker does not drown;
- a thaw brings the water back;
- rain rings change the pond;
- the phone path is lite.

### Other suites, run on out.html
| Suite | Result | Note |
|---|---|---|
| `test_water3` | PASS 13/13 | |
| `test_water4` | PASS | |
| `test_groundtex` | PASS | Against `work/build/v84.html` as before: round/base already contains groundtex. Its "detail up" check needs a pre-groundtex base. |
| `test_fight2` | PASS | |
| `test_policehit` | PASS | |
| `test_ground` | PASS | Includes "snow whitens the mapped ground". |
| `test_feel` | no errors | Descriptive suite. |
| `test_fixground` | 1 fail | The same stadium flicker check fails on base. Not mine. |
| `test_world2` 'tracks' | fails by design | It reads `grass.U.uTrail.value`, which is replaced by the rut texture. `test_weather2` covers it now. |
| `test_trees2` 'snow whitens the crowns' | fails by design | Its `env('snow')` runs 2 s of `updateEnv`, so the cover is about 0.013. To test the look, set `W2.cover=1` and call `updateEnv(0)`. |
| `test_houseshade` | not applicable | It splices houseshade itself and asserts "already added" on any build that has it. The roof formula it anchors on is unchanged. |

## Shots (`work/weather2/shots/`)
`before_/after_`: `town_snow_noon`, `town_snow_dusk` (falling snow; after = full cover), `town_snow_stopped` (snowfall
over at -2 C: before bare, after white), `town_clear`, `pond_frozen` (car on the ice), `pond_frozen_edge` (ice reaching
40% of the way in), `pond_rain`, `pond_rain_close`. After only: `after_town_cover_half` (patchy), `after_ruts`.

## Tried and dropped
- One texel per stamp: diagonal ruts became staircases. Bilinear splat fixed it.
- A separate `ENV.cover` uniform with every consumer re-pointed. This would have broken `test_ground` and the parallel
  steps (look2, trees3, nature), which all read `ENV.snow` meaning "how snowy it looks". Aliasing the meaning is one line.
- water4's ice colour as the snow-on-ice light: it came out a flat grey. It is now lit as `.62+.5*sun.y`.

## Known limits
- Ruts exist only in the 128 m window around the player, and they are not saved.
- No ruts on the ice (the water shader does not read the texture).
- Snow on cars is not done.
- Roofs and crowns still whiten uniformly, as before; only the ground and the squares are patchy.
- `test_world2` 'trail' reads `grass.U.uTrail`, which is gone by design (see Tests run).
- Tests that set `weather.kind='snow'` and run `updateEnv` for a second or two now see almost no whitening, because
  the cover needs minutes. Set `W2.cover` directly instead.
- Ice: braking is not reduced (only grip and acceleration). The JS and GLSL Voronoi use float64 and float32, so they can
  disagree by one cell exactly on a threshold.

## Integrator
- Run `add_weather2.py` after `water4` and `groundtex` (and after `lmsquare`, `world2`, `feel`). Anchors:
  - `function inWater(x,z){`;
  - facadeShader's `sh.uniforms.uNight=ENV.night;sh.uniforms.uSnow=ENV.snow;`;
  - the grass `uTrail` lines and trail block in `updateGrass`;
  - `// ---------- boot ----------`.
- Runtime anchors, which throw if missing:
  - groundtex's `uWet*.3+uSnow`;
  - grainShader's snow line;
  - water4's `vec3 n=normalize(...),l=uW4Sun;` and its ice `outgoingLight=mix(...)` line.
- New globals: `ENV.fall`, `ENV.roof`, `W2`, `W2T`, `w2Ice(x,z)`, `inWater0`.

## Credits to add
- Snow accumulation, wheel tracks, ice and rain splash ideas after Bruno Simon's folio-2025 (`Snow.js`, `Tracks.js`,
  `WaterSurface.js`, MIT). Rewritten in GLSL, no code copied verbatim.
