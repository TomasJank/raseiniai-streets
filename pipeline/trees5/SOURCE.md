# trees5: ez-tree models

`trees5.glb`, `leaves.webp`, `bark.webp` and `trees5.json` are made by `build.mjs` from
**ez-tree** by Daniel Greenheck, npm `@dgreenheck/ez-tree` 1.1.0 (github.com/dgreenheck/ez-tree), **MIT licence**.
Only the generated geometry and downsized textures ship; the library itself is not in the game.

Rebuild: `npm i three@0.187.0 @dgreenheck/ez-tree@1.1.0 @gltf-transform/core@4 @gltf-transform/functions@4 @gltf-transform/extensions@4 meshoptimizer@0.22`
in any scratch folder (sharp comes with @gltf-transform/functions), then `node build.mjs <scratch>/node_modules`.

## Models (11, two or three seeds per look)

| look | game kind | ez-tree preset (then thinned) | leaf texture | bark | triangles (branches + twig cards) |
|---|---|---|---|---|---|
| lime ×2 | 0 lime/maple/oak | Oak Medium | aspen | oak | 1650 + 1920 |
| oak ×1 | 0 lime/maple/oak | Oak Medium | oak | oak | 1650 + 1920 |
| birch ×2 | 1 birch | Aspen Medium | aspen | birch | 1290 + 1232 |
| apple ×2 | 2 apple/plum | Oak Small | aspen | oak | 1392 + 1600 |
| alder ×2 | 3 alder | Ash Medium | ash | oak | 1788 + 1680 |
| pine ×2 | 5 pine | Ash Medium (2 levels, branches from 66% up) | pine | pine | 1368 + 1400 |

Limbs have five sides (level 1) and four (level 2), and every branch ring is squashed in height as the leaf cards are, so a
level limb comes out round after the game stretches the crown, not a flat blade. In the game each tree's crown is squashed in
height about its top until its lowest limb is 2.2 m above its ground (apple 1.6 m); the 2% too small for that keep a trunk and
twig cards without limbs.

Willow (4), spruce (6) and thuja (7) stay on trees3's cards: no preset weeps or makes a column of scale foliage, and the
evergreen presets come out darker and more ragged than the cards' tiered spruce (compared side by side in the game).

Twig cards are large (about a quarter of the crown radius) and grow along the whole last branches, and the crown frame lets the
outer twigs reach 1.15 times the unit crown, as the cards do: a crown's leaf silhouette is 0.87-1.07 of its old cards'
(test_trees5). Leaf textures are stored as grey shade plus alpha, so the game's per-tree crown colour tints them (the aspen
preset's autumn yellow is gone).

## Textures in the package

- Bark (`src/lib/assets/bark/README.md`): birch from TextureCan (texturecan.com/details/221), pine from TextureCan
  (texturecan.com/details/588), oak from Poly Haven `bark_brown_02` (CC0). TextureCan offers its textures free for any use;
  the package names the source but no licence. Only the colour maps are used, at 256 px.
- Leaves (`src/lib/assets/leaves/*_color.png`): no source or separate licence is given anywhere in the package or the repo
  README, so they are taken as part of the MIT-licensed package.

Credit line in the game (add_trees5.py): "Trees grown with ez-tree by Daniel Greenheck (MIT); its bark from TextureCan
(birch, pine) and Poly Haven (oak), its leaf textures from the ez-tree package".
