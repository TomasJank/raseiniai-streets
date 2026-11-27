# crashsnd: crashes that depend on speed, surface and mass

Built with `sh work/crashsnd/build.sh <abs path>/out.html` (v85 + the v86 order, `crashsnd` before `fixshader`) into `work/crashsnd/out.html`. Files: `pipeline/crashsnd.js`, `pipeline/add_crashsnd.py` (15 clips as one `rasCrash` block, 57 KB base64, 43 KB raw), `pipeline/crashsnd/` (clips, `make.py`, `SOURCE.md`), `work/test_crashsnd.mjs`, `work/crashsnd/{build.sh,measure.mjs,ana.py}`.

## What changed
Runtime wraps only; nothing renamed. Order matters: the step sits after gvpoker, so its `carImpact` and `runOver` wrappers run on top of gvpoker's.
- Folio's rule per type (`CX_T`): `volume = clamp((speed - vMin) * mult, volMin, volMax)^2 * g`, random variant never the same twice in a row, random playback rate in a per-type range (car and wall .9-1.15, pole .95-1.25, thud .85-1.1, body .9-1.1, glass .9-1.2), minimum gap per type (.1-.25 s) and one contact per object for .5 s.
- Types and clips: car (car vs car, parked cars, bus, police rams) 3 variants, wall (buildings, long wall pieces, fences, hedges) 3, pole (signs, lamp poles, bins, short wall pieces) 3, thud (speed-bump bottoming and unclassified sudden stops above 6 m/s) 2, body (runOver) 2, glass 2. The synthesised crunch and thunk are still hushed by carsound while its own recordings play; the new step silences carsound's `crash_big` and `crash_small` by wrapping `csShot` (its lamp glass stays), so one recorded crash plays per hit.
- Hooks: `carImpact` (player car, any hit at 2.5 m/s closing; the surface comes from `n.prop`: an object is a pole, a wall segment under 2.5 m is a pole, otherwise a wall; a parked car within 3.5 m or the bus means car), `crashFX` (parked cars, bus, and the same walls; deduplicated against `carImpact` by object or 8 m cell), `carHitCar` (new contact only, midpoint of both cars), `copRam`, `runOver` (only when the ped goes down), `carBumpSound` (strength above .3 adds the thud; returns the original's duration, `window.carBumpSound` updated).
- Glass is layered above 12 m/s on car and wall hits (own gap .25 s).
- Positional: every hit is placed by `StereoPanner` from the camera (same sign convention as `csPan`) and attenuated `(1 - d/140) / (1 + max(0, d-10)/14)`, so the player's own crash (about 8 m away) is at full level and a ram 40 m down the street is 12 dB down, silent past 140 m. Nothing in the game makes other cars crash into each other, so "other cars" means rams, traffic hit by the player and the bus.
- Mass: `m = clamp((kg/1300)^.4, .8, 1.8)` from `d3P(c).mass` (bus 12000 kg is 1.8, Sprinter 1.17, small cars .9): volume x m, rate / m^.8. Parked cars and the bus count 1.5x as the thing hit. There is no Kamaz in the game.
- Mute: V sets the master gain; `cxPlay` also returns early when muted. Decoding starts from `updateAudio` after the first gesture, like ambient.

## Loudness (audio2 method: mono tap at `snd.master`, ffmpeg ebur128, player on foot, ambient off, 4 takes per row, max momentary in LUFS)
Clips are cut at RMS -15 dBFS and limited at -1 dBFS (`make.py`), so a gain of 1 is about a voice line.

| Source (as mixed, 8 m from the camera, 1300 kg) | max M LUFS (mean, range) | peak dBFS |
|---|---|---|
| Voice line, grandma / drunk neighbour (reference) | -19.5 / -19.5 | -7.7 / -7.6 |
| Engine idle, player | -37.8 | -22.9 |
| Wall 20 / 30 / 50 / 80 km/h | -33.5 / -32.3 / -23.7 (-25.3..-22.0) / -20.6 | -23.7 / -19.2 / -9.8 / -6.4 |
| Car vs car 30 / 50 / 80 km/h | -34.7 / -23.5 / -19.9 | -23.3 / -9.5 / -6.5 |
| Car vs car 50 km/h, 40 m away | -35.9 | -21.7 |
| Bus into a wall, 50 km/h | -17.9 | -4.9 |
| Pole 10 / 20 / 50 km/h | -31.9 / -32.1 / -29.3 | -18.1 / -17.3 / -15.9 |
| Speed bump, soft (strength .4) / hard (1) | -41.2 / -24.3 | -23.8 / -9.4 |
| Body (runOver) 30 km/h | -35.5 | -18.4 |

A 50 km/h wall crash is 4 dB under the loudest momentary of a voice line, a pole tap 12 dB under it and 6 dB over the engine idle, a bus is as loud as the voice line. Nothing exceeds -4.9 dBFS at the master. The 10 and 20 km/h pole rows are equal because of `volMin`.

## Tests
`test_crashsnd`: PASS (clips decode; volume rises with speed and is 0 under vMin; pole under wall; variants never repeat across all 15 clips; rates inside the ranges; gap and per-object; glass only above 12 m/s and not on poles; pan sign, distance falloff, silence at 200 m; bus louder and lower than a small car; classification; each wrapper; old crash clips silenced; V; 0.027 ms a play). `test_policehit` PASS, `test_drive2` PASS (errors []). `test_carsound` 14 of 15: only "crash: recorded metal, synth hushed" fails, by design (it expects `crash_big`/`crash_small`, which are now silenced in favour of the new clips). `test_fight2` PASS.

## Not done, known limits
- Nobody has listened (no audio output): clips chosen from titles, envelopes and levels. `wall2` is a generic heavy impact and `thud1` a wrestler's fall used as a low thud.
- Fences and hedges are long wall segments, so they sound as wall, not pole; the game has no flag to tell them from building walls.
- Kerbs: the game has no kerb bump, so the heavy thud is on speed bumps (drive3) and on stops above 6 m/s that nothing else claims (trees, animals).
- Cops hitting the player on foot (policehit) and fight blows are not touched (fightvox owns them).

## Credits to add
"Crash sounds: qubodup, Logicogonist, NeoSpica, PauliusI, Nightflame, colorsCrimsonTears, Ev-Dawg, RoyalRose, Qvantor, kyles, unfa, LukaCafuka, insanity54, deoking on freesound.org (CC0)". None is required by the licence. Sources in `pipeline/crashsnd/SOURCE.md`.
