# ambient: birds, owl, rooster, crickets, stream, dogs, gusts, and blob shadows under cars

Built on `work/round/base.html` (v85 + water4 + credits2) alone. Files: `pipeline/ambient.js`, `pipeline/add_ambient.py`, `pipeline/ambient/` (9 clips, `make.py`, `SOURCE.md`), `work/test_ambient.mjs`. The splice wraps `updateEnv` at run time and adds a `rasAmbient` JSON block.

## What changed

Sound (all into `snd.master`, so V mute and the tab-hidden suspend work with no extra code; nothing plays before the first key press or click):
- Birds by day: every 0.5-5.5 s a 50% chance (times a density factor), one of 6 phrases, volume .2-.5, rate 1-1.7, placed +-30 m on both axes around the camera with a StereoPannerNode. Never the same phrase twice in a row (`id=(last+1+floor(rand*(n-2)))%n`). Density rises with trees within about 48 m (grid of `world.trees`) and x1.4 inside a green polygon. None at night or in rain above 55%, half in snow, few in winter (month factors .2 Dec-Feb, .5 Mar and Nov), 40% while driving above 14 m/s.
- Owl: every 30-90 s at night (`ENV.night>.8`), 50%, reusing the game's existing `hoot` clip (decoded by `sndAnimInit`), rate 1-1.3.
- Rooster: once when `tod` crosses 5.4, at the farthest of 12 random spots 90-150 m from the camera that is farthest from the town centre, low-passed at 2.8 kHz.
- Crickets: loop on summer nights (May-Sep, night > .7, temp > 8, no rain). Gain is smoothed in JS with a 5 s time constant (95% in 15 s) and the source stops when it has faded.
- Stream: loop whose gain is `(1 - smooth(0,75,d)) * .55`, from the nearest of 11.8k sample points along every pond outline and stream line (12 m spacing, built once from `w3Bodies`/`world.waterLines`, nearest point every 0.4 s), panned toward the water, reduced by `W4.ice`.
- Distant dogs: every 20-60 s, 60%, at a spot 22-55 m away that lies inside a building (needs 2 of 12 random samples in a building, so only built-up streets), through the game's `sfxAnimal('bark',...,{sp:'dog_yard',vol:2.2})`; no new clip.
- Storm gusts: one looped noise source (the existing `snd.buf`) through a bandpass, gain retargeted every 3-9 s to .03-.12 x amount when rain or snow is above 60%, else 0. About 8 lines.

Blob shadows: one `InstancedMesh` (1400 instances, one draw call) of soft rounded-rectangle quads (canvas texture, black, `depthWrite` off, polygon offset, lifted 2 cm), 3.0 x 5.9 m, yawed with the car, at the car's own height (parked `c.y`, traffic `c.g.position.y`, so they follow the terrain), shifted away from the sun by `.55/tan(elevation)` capped at 2.2 m. Opacity `.14 + (1-night)*(.1+.36*sunY)`, times `1-.55*weather`: .49 at noon, .31 at dusk, .14 at night, .22 in rain. Parked cars refresh every 0.5 s, traffic every frame.
- Desktop: only cars more than 90 m from the player (the shadow box is +-95 m), up to 230 m.
- PHONE: every parked car within 140 m (they cast no shadow there); traffic cars only beyond 90 m, because they do cast a shadow on a phone (`makeCarMesh0` sets `castShadow=true`).

## Numbers (Metal, headless, 1100x640)

- JS: `ambUpdate` 0.005 ms a call, `ambShadow` 0.001-0.004 ms (61 blobs; phone 48, 0.002 ms). Nothing to show next to a 16 ms frame.
- Render: 5.2 ms with the blob mesh on vs 5.4 ms off (61 blobs in view, mean of 3 x 40 renders, `gl.finish`): inside the noise.
- Payload: clips 100 KB raw, 131 KB base64 (budget 400 KB), plus 8.5 KB of JS. Whole page +142 KB.
- `test_ambient.mjs`: PASS (clips decode, never-twice, winter/night/heavy-rain gates, owl, rooster once, dogs, crickets fade, stream by distance, gusts, V mute, blobs beyond the box, on the ground, opacity by time and weather, moving car follows, phone everywhere).
- On the same out.html: `test_fight2` PASS, `test_policehit` PASS, `test_takepark` PASS, `test_carsound` all checks ok (its "failing" line is a passing check), `test_parked2` fails only `parkedCount` because it needs a baseline file, and fails the same way on base.html.

## Shots (`work/ambient/shots/`)

- `before_street_desktop.png` / `after_street_desktop.png`: same camera, cars 110-150 m from the player; the after shot has the soft dark patches under each car.
- `after_street_phone.png`: phone viewport, the player stands in the parked street.

## Tried and dropped

- A 16-layer texture with a pyramid falloff: the dark part ended inside the car footprint, so nothing showed. Now a plateau under the car with a short falloff.
- `setTargetAtTime` plus a read-back of `gain.value` to decide when to stop the crickets: the read-back lags, so the stop was unreliable. JS-side smoothing and a plain `gain.value` set replaced it.
- `soundAt` for birds: its 1/(1+d/8) rolloff leaves a bird 42 m away at 7% volume. Birds use their own panner and a flat gain.
- A new owl and a new dog bark: the game already has both (`hoot`, `sfxAnimal('bark')`).

## Known limits

- Nobody could listen (no audio output here): clip choice and gains are from levels and spectra. The six bird phrases come from one field recording, so they share a background. Worth a listen, and the gain constants (`*1.4` birds, `.5` crickets, `.55` stream) are the knobs.
- The rooster is a public-domain recording by "alys", not a Lithuanian one; the owl is still the pitched-down dove.
- Blobs are flat quads at car height: on a steep street the quad can clip the slope by a few cm. Cars past 400 m are hidden by `perfTick`, the blobs stop at 230 m anyway.
- Crickets and gusts gate on the real month and on `weather.temp`; tests override with `AMB.month` and `AMB.temp`.
- `soundAt`-based barks are quiet at 55 m by design ("distant").

## Integrator notes

- No anchor beyond `// ---------- boot ----------` and `</body>`. `add_ambient.py` asserts 9 clips. Run after `water4` (uses `w3Bodies`, `W4`, `sfxAnimal`, `sndAnimInit`, `PARKED`, `world.cars`); it wraps `updateEnv` once, so later wrappers of `updateEnv` run on top.
- The blob mesh is added to `scene`, not `worldGroup`, so it survives a world rebuild.
- If `look2` or `fixshader` replace materials globally, the blob material is a plain `MeshBasicMaterial` with `fog` on.
- Re-run `add_ambient.py` only on a fresh copy of the base (it is not idempotent).

## Credits to add

"Ambient sound: isaiah658 (birds), Wolfgang_ (crickets), Thimras (stream) on OpenGameArt, CC0; rooster by alys (Wikimedia Commons, public domain)". None is required by the licences.
