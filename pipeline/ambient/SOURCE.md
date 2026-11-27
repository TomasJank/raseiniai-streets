# Ambient clips for the ambient step

Nine mono 24 kHz Opus clips (about 20-26 kbit/s), 100 KB raw, 131 KB base64 in the page (`rasAmbient`). `make.py RAW_DIR` rebuilds them from the downloads below (kept in RAW_DIR under the names shown); the `.ogg` files are tracked, the raw downloads are not. All pages checked on 2026-11-26: every file downloads without login and the page lists CC0 (OpenGameArt) or Public domain (Wikimedia Commons). No attribution is required for any of them; the authors are named anyway.

| clip | what | source file, URL | author | licence | sha256 of the download |
|---|---|---|---|---|---|
| bird0..bird5 (2.0 s each, cut at 24.8, 2.6, 14.9, 11.4, 8.2, 18.6 s) | six bird phrases | `birds-isaiah658_0.ogg`, https://opengameart.org/content/ambient-bird-sounds | isaiah658 (page asks for credit) | CC0 | 359e4e3f9da9d75aac64cede511c7e3ef8b461f9d9f8c230f8f80e44c4b3e35f |
| crickets (10.6 s loop, 0.8 s crossfade) | summer night loop | `crickets_1.mp3`, https://opengameart.org/content/crickets-ambient-noise-loopable | Wolfgang_ (page's optional credit line: Ted Kerr) | CC0 | 5b5bd1f744087888c5623543c3ff80be9c2ce106093993e7c8a8492b0280b2c0 |
| stream (8.5 s loop, 1.5 s crossfade, from 300 s in) | water over a low step | `park_ambience_river.wav`, https://opengameart.org/content/park-ambiences | Thimras | CC0 | da0c0c9b1249a83a1611cc116d5737b0864a8db9f45f1ae8dcc079d0f7c0bbbf |
| rooster (3.2 s, from 2.7 s) | dawn crow | `Medium_rooster_crowing.ogg`, https://commons.wikimedia.org/wiki/File:Medium_rooster_crowing.ogg (original: pdsounds.org 539) | alys | Public domain | 318baa8a707dec66af08b6b7a4ed6b1a418cd792d1b4f52e7bf2cd502ee5befb |

Not embedded, reused from the game: the owl is the existing `hoot` clip of `rasAnim` (see research/assets/sounds/SOURCE.md), and distant dogs call the game's `sfxAnimal('bark')`.

## Honest gaps

- No audio output on this machine: the clips were chosen from loudness and spectrum, not by ear. The six bird cuts come from one 30 s field recording (the quietest windows were skipped), so they share a background; a listen is worth it.
- The rooster file is a different bird from the dawn crow in the game's other sounds; there is no real tawny owl in CC0 (same gap as in the sounds step).
- `park_ambience_river` has faint frogs and bird calls in it; the 8.5 s window was picked for a steady level (RMS within 5% over the whole file), not checked for a single call repeating on the loop.
