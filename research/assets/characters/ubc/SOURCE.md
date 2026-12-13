# Player looks: sources and licences

The player's bodies (`pipeline/add_mhchars.py` embeds them as `asset_ubc_<look>`, L cycles them in this order, the first is the default):

| File | Look | Made from |
|---|---|---|
| `m_track.glb` (364 KB, sha256 20fcd9ef99e2af7bc0321af8f780a4b38c36477c3eaeedfb48d6f639c371bb4b) | male tracksuit | UBC `Superhero_Male_FullBody` body, `Hair_Buzzed`, brows; Fantasy outfits `Male_Ranger_Legs` as the trousers; jacket, zip and stripes made in Blender; trainers |
| `f_crop_pink.glb` (399 KB, sha256 ecdbd04987e2e05fc4440c605c0457d395c4465879b02e0939eae0b0c1e7ef3f) | pink crop top | UBC `Superhero_Female_FullBody` body made fuller in Blender (hips +6 %, bust +1.5 cm), `Hair_Long`, brows; crop top and tights made in Blender from the body; trainers |
| `m_tank.glb` (371 KB, sha256 e69f37182fe8b4d2eff3c436fd87c88ecfb560fc10889aeb9cf1dd27fc3318f2) | male tank top | the tracksuit's body, hair, brows and trainers; tank top made in Blender from the body; Fantasy outfits `Male_Ranger_Legs` as the light blue trousers (the game draws their stripes) |
| `f_gym.glb` (396 KB, sha256 86c264a9b709604fc97bfd2123b1fcb570b6bc7db6e0a22b29fb79d83c435a42) | gym set | the pink crop top's fuller body, hair and brows; sports top, under-band, cycling shorts and waistband made in Blender from the body; trainers |

The `.json` beside each is the metadata `mhchars.js` reads (sex, height, credits; `stripes` sets the grey and width of a look's drawn stripes).

| Source | URL | Author | Licence | Downloaded file (sha256) |
|---|---|---|---|---|
| Universal Base Characters [Standard] | https://quaternius.com/packs/universalbasecharacters.html | Quaternius | pack `License_Standard.txt` and pack page: CC0 1.0. Quaternius site: **Quaternius Asset License v1.0** (quaternius.com/license.html, 2026-08-28) | `Universal Base Characters[Standard].zip` (fdbf1804c90dfc1ea03e992bff7da2dfd1a79318e13270a660180f9308455f40) |
| Modular Character Outfits - Fantasy [Standard] | https://quaternius.com (works with the Universal Base Characters) | Quaternius | same as above | `Modular Character Outfits - Fantasy[Standard].zip` (c3468b18871cc8c8f05ab14df7712baf22cb9f389cbd870babf130e595187f70) |
| punkduck_tennis_shoes (MakeHuman community asset, from the MPFB asset library) | MPFB asset library | punkduck | **CC BY 3.0**, credited in the page's townsfolk line | exported by `research/mh/samples/shoes_export.py` |

Licence handling as for the other Quaternius characters (`../SOURCE.md`): treated as QAL v1.0, so embedding in the built page is
allowed and the raw and processed files stay out of git (only this file and the `.json` files are tracked). No credit is required
for Quaternius; punkduck's credit comes from the `.json` credits.

Rebuild: unzip both packs into `research/mh/samples/ubc/` and `research/mh/samples/ubc_outfits/`, then
`sh research/mh/trial/ubc/export.sh m_track` (Blender with MPFB, `research/mh/samples/ubc_samples.py`, then
`gltfpack@0.25.0 -cc -km -kn`) and copy `glb/<look>.glb` here; the other looks are `ubc_samples.py` sets `m_tank:0` (`m_tank.glb`) and
`gym:0` (`f_gym.glb`) through the same two steps. `f_crop_pink.glb` is set `pink_fuller:0` exported with `ubc_samples.py.bak_20261205b`
(the 2026-12-05 state the owner saw in the private trial) plus the tone line below: the current script's rewritten groove softening
moves 55 of its tights' vertices by up to 6 mm. Re-exported 2026-12-12: `m_track` comes out byte for byte as shipped. The game reads the player's
maps once (`mhchars.js`), so after the lift `ubc_samples.py` applies to `T_Superhero_*_Dark` (the four `lin` lines, made for a texture
read twice) the skin texture's sRGB values are raised to the power 1.6 (`px[:, :3] = px[:, :3] ** 1.6`): the tone of the shading trial. Those scripts are in untracked trial folders; a fresh clone restores
these files from a shipped build with `python3 pipeline/extract_assets.py <page>`.
