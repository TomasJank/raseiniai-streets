# Player looks: sources and licences

The player's bodies (`pipeline/add_mhchars.py` embeds them as `asset_ubc_<look>`, L cycles them in this order, the first is the default):

| File | Look | Made from |
|---|---|---|
| `m_track.glb` (364 KB, sha256 20fcd9ef99e2af7bc0321af8f780a4b38c36477c3eaeedfb48d6f639c371bb4b) | male tracksuit | UBC `Superhero_Male_FullBody` body, `Hair_Buzzed`, brows; Fantasy outfits `Male_Ranger_Legs` as the trousers; jacket, zip and stripes made in Blender; trainers |
| `f_crop_pink.glb` (457 KB, sha256 ae85c9e2f27b6b283e9e80561aee808177aaf772e0ce7b7d39e5f1cabc0a56b1) | pink crop top | UBC `Superhero_Female_FullBody` body, `Hair_Long`, brows; crop top and tights made in Blender from the body; trainers |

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
`gltfpack@0.25.0 -cc -km -kn`) and copy `glb/<look>.glb` here. The game reads the player's
maps once (`mhchars.js`), so after the lift `ubc_samples.py` applies to `T_Superhero_*_Dark` (the four `lin` lines, made for a texture
read twice) the skin texture's sRGB values are raised to the power 1.6 (`px[:, :3] = px[:, :3] ** 1.6`): the tone of the shading trial. Those scripts are in untracked trial folders; a fresh clone restores
these files from a shipped build with `python3 pipeline/extract_assets.py <page>`.
