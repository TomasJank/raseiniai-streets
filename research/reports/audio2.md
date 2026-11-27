# audio2: odd-job voices and ambient loudness

Built with `sh work/v86/build86.sh ../work/audio2/out.html` (v85 + v86 order). Tests on it: test_jobs (now also `jobLinesVoiced`), test_ambient, test_dialog, test_fight2, test_policehit PASS. test_voice fails only `sfxAnimal makes nodes and returns a duration` (random bark length), and fails the same way on `work/round/base3.html`. test_ambient `blobsPhoneEverywhere` failed once and passed on rerun (random parked-car pick).

## 1. Odd-job voices
`edge-tts` was already at `~/.local/bin/edge-tts` (the CLI voice.py's `backend()` looks for on PATH); nothing was installed. It needs network and worked.

`add_jobs.py --voice` makes 18 clips into `work/voice` (same trim, mono 24 kHz Opus 12k as `voice.make`; the cache name hashes voice, rate, pitch and text). `add_jobs.py page.html` adds them to the page's `rasVoice` block as `clips` plus a new `jobs` map (line text -> clip id), about 60 KB. `jobs.js` `jVoice(text)` plays the clip when the line's toast shows (call, pick-up, drop-off, complaints, bus fail/hurry), straight into `snd.master` at gain 1.2 (a talk line at 3 m is 1.16), one at a time, silent when muted. The dog's "Au! Au!" narration is not voiced.

| Character | Lines | Voice | Rate | Pitch |
|---|---|---|---|---|
| Antanas (firewood customer) | call, load | Leonas | -4% | 0 |
| Onute (firewood drop-off, old woman) | thanks | Ona | -12% | -2 Hz |
| Janina (neighbour's wife) | call | Ona | 0 | 0 |
| Vytas (drunk neighbour) | 8 lines | Leonas | -12% | -20 Hz |
| Birute (dog owner) | call, thanks | Ona | 0 | 0 |
| Senele (grandma) | 5 lines | Ona | -15% | -3 Hz |

## 2. Ambient loudness
Measured at `snd.master` (post master gain .6) in the page itself, mono tap, ffmpeg ebur128, player on foot so the engine does not contaminate (the player starts in a car with the idle engine running at -38.9 LUFS). `work/audio2/measure.mjs out.html tag` + `ana.py tag`. Gain constants are now `AMB_G` in ambient.js. Birds are measured at mean (.35) and max (.5) of the random volume.

| Source (as mixed) | before I / max M LUFS | after I / max M LUFS | peak after dBFS |
|---|---|---|---|
| Voice line, grandma (reference) | -22.6 / -19.5 | same | -7.9 |
| Voice line, drunk neighbour | -24.5 / -19.6 | same | -8.0 |
| Engine idle, player | -38.8 / -37.6 | same | -22.9 |
| Dog bark at 8 m (game) | -24.4 / -22.3 | same | -12.7 |
| Cat meow 5 m / crow 15 m (game) | -40.4 / -33.2, -40.7 / -32.4 | same | -19, -22 |
| Distant dog (ambient, 40 m) | -51.0 / -46.4 | same | -28.0 |
| Birds mean (gain 1.4 -> .7) | -39.5 / -34.9 | -42.9 / -39.8 | -26.8 |
| Birds max | -36.1 / -31.2 | -40.7 / -36.6 | -23.8 |
| Rooster (.5 -> .18) | -37.7 / -34.2 | -43.0 / -40.7 | -30.0 |
| Crickets (.5 -> .22) | -37.7 / -36.5 | -42.7 / -38.5 | -22.4 |
| Stream (.55 -> .24, 0 m from water) | -36.5 / -35.2 | -42.6 / -41.8 | -28.3 |

Result: birds sit 17-20 dB under a voice line (momentary), and 3 dB or more under the engine idle; rooster 21 dB under; crickets and stream are beds 4 dB under the engine, above the -48 LUFS floor. Before, birds were only 13-15 dB under speech, louder than the engine; the rooster and bed loops were as loud as the engine. Not measured: owl (reuses `hoot` at .25-.5), storm gusts, moving-car engines.

Clipping: highest peak in any ambient recording is -22 dBFS; clip peaks are -7 to -15 dBFS, so nothing clips even summed with speech (-7.9).

Loop seams: wrap-point jump is about the size of the signal's own sample steps (crickets .08, stream .016, no click). The real defect was a level pulse: `make.py`'s linear crossfade of two uncorrelated parts dips 2.6-3.7 dB over the 0.8 s (crickets) and 1.5 s (stream) of the loop head, once per loop. Fixed by dividing the crossfade by sqrt(a^2+(1-a)^2): `make.py` now does that, and `pipeline/ambient/seam.py` applied it to the existing crickets/stream clips (the raw downloads are not on disk), re-encoded at 24k; stream now stays within 1.5 dB over the seam, crickets within its own chirp variation. The re-encode made both clips about 2 dB quieter, already included in the table. Originals are in `work/audio2/oldclips/`.

## Files
`pipeline/jobs.js`, `add_jobs.py` (voice + embed), `pipeline/ambient.js` (AMB_G), `pipeline/ambient/{crickets,stream}.ogg, make.py, seam.py`, `work/test_jobs.mjs`, `work/test_ambient.mjs` (crickets check scales with AMB_G), `work/audio2/{measure.mjs,ana.py,out.html}`. Rebuild must run `python3 pipeline/add_jobs.py --voice` once if the cache is empty. Nobody has listened yet: levels are from measurements, voices chosen by parameters.
