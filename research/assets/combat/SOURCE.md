# Combat hit sounds and spark for the fightvox step

Embedded by `pipeline/add_fightvox.py` as `rasHit`: 10 punch impacts (mono 24 kHz Opus 32 kbit/s, first 0.4 s, peak -2 dB) and one 128 px spark sprite. The `.ogg`/`.png` outputs and the raw packs (`raw/`) are gitignored; `sh cut.sh raw` rebuilds them.

| file | source | author | licence |
|---|---|---|---|
| punch_heavy_0..4, punch_medium_0..4 | `impactPunch_heavy_000..004.ogg`, `impactPunch_medium_000..004.ogg` from Impact Sounds, https://kenney.nl/assets/impact-sounds | Kenney | CC0 (License.txt in the pack) |
| spark.png | `PNG (Black background)/star_01.png` (drawn additively, so black adds nothing) from Particle Pack, https://kenney.nl/assets/particle-pack | Kenney | CC0 |

Also downloaded and not used yet: Independent.nu "37 hits/punches" (https://opengameart.org/content/37-hitspunches, CC0) in `raw/oga_hits`.
