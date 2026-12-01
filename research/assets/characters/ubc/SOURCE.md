# Player looks: sources and licences

The player's bodies (`pipeline/add_mhchars.py` embeds them as `asset_ubc_<look>`, L cycles them in this order, the first is the default):

| File | Look | Made from |
|---|---|---|
| `m_track.glb` (361 KB, sha256 2550a52b5ab842a0663ffada3f92eaa0f405409e5f24393489e324252fc49b2d) | male tracksuit | UBC `Superhero_Male_FullBody` body, `Hair_Buzzed`, brows; Fantasy outfits `Male_Ranger_Legs` as the trousers; jacket, zip and stripes made in Blender; trainers |
| `f_crop_pink.glb` (453 KB, sha256 9fed70f60fbe1f1b40c762acab882bf9437e4ee7d28edbe30a2b6715f0f4a867) | pink crop top | UBC `Superhero_Female_FullBody` body, `Hair_Long`, brows; crop top and tights made in Blender from the body; trainers |

The `.json` beside each is the metadata `mhchars.js` reads (sex, height, credits).

| Source | URL | Author | Licence | Downloaded file (sha256) |
|---|---|---|---|---|
| Universal Base Characters [Standard] | https://quaternius.com/packs/universalbasecharacters.html | Quaternius | pack `License_Standard.txt` and pack page: CC0 1.0. Quaternius site: **Quaternius Asset License v1.0** (quaternius.com/license.html, 2026-08-28) | `Universal Base Characters[Standard].zip` (fdbf1804c90dfc1ea03e992bff7da2dfd1a79318e13270a660180f9308455f40) |
| Modular Character Outfits - Fantasy [Standard] | https://quaternius.com (works with the Universal Base Characters) | Quaternius | same as above | `Modular Character Outfits - Fantasy[Standard].zip` (c3468b18871cc8c8f05ab14df7712baf22cb9f389cbd870babf130e595187f70) |
| punkduck_tennis_shoes (MakeHuman community asset, from the MPFB asset library) | MPFB asset library | punkduck | **CC BY 3.0**, credited in the page's townsfolk line | exported by `research/mh/samples/shoes_export.py` |

Licence handling as for the other Quaternius characters (`../SOURCE.md`): treated as QAL v1.0, so embedding in the built page is
allowed and the raw and processed files stay out of git (only this file and the `.json` files are tracked). No credit is required
for Quaternius; punkduck's credit comes from the `.json` credits.

Rebuild: unzip both packs into `research/mh/samples/ubc/` and `research/mh/samples/ubc_outfits/`, then
`sh research/mh/trial/ubc/export.sh m_track f_crop_pink` (Blender with MPFB, `research/mh/samples/ubc_samples.py`, then
`gltfpack@0.25.0 -cc -km -kn`) and copy `glb/<look>.glb` here. Those scripts are in untracked trial folders; a fresh clone restores
these files from a shipped build with `python3 pipeline/extract_assets.py <page>`.
