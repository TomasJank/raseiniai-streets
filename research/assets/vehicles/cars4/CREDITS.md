# cars4 sources

Sketchfab downloads chosen by the owner (picked on the review page, downloaded while signed in, 2026-11-11). The licence is
as listed on each model page ("CC Attribution" = CC BY 4.0, which needs the credit below). Modified for the game: rescaled to
the real length, re-centred, textures merged into one atlas and re-encoded, transparent glass made opaque and dark, fused
wheels cut out of the body so they can turn. The Audi 80 (#15) runs on the Toyota Corolla's (#84) wheel, scaled to
its 195/65 R15 tyre.

| file | model | author | page | licence | in the game |
|---|---|---|---|---|---|
| src/1.glb | Volkswagen Passat Variant B2 (low-poly) | Randonavt | https://sketchfab.com/3d-models/508ae8c05bc047dfaa08acc58b49c090 | CC BY 4.0 | yes |
| src/71.glb | Skoda Octavia 2001 Low Poly Pixel Art | kuuttisiitonen | https://sketchfab.com/3d-models/7f2a74dc21524af1a7d7a19faffbdfb8 | CC BY 4.0 | yes |
| src/96.glb | 1998 Ford Focus 1.8 Zetec 5dr | ImperialBlue3D | https://sketchfab.com/3d-models/f7df33b34f7246529b2d8b7d8e4b2903 | CC BY 4.0 | yes |
| src/84.glb | 1995 Toyota Corolla DX (E100) | ImperialBlue3D | https://sketchfab.com/3d-models/6ed25676dd3e460d849dfce9beb73972 | CC BY 4.0 | yes |
| src/172.glb | 2001 Honda Civic EX Sedan | ImperialBlue3D | https://sketchfab.com/3d-models/c85044cb3e294bd5a1043a20afd3e263 | CC BY 4.0 | yes |
| src/762.glb | 1997 Renault Clio Mk.2 | ImperialBlue3D | https://sketchfab.com/3d-models/e3bbb96f7a61412086868ea3b136de2c | CC BY 4.0 | yes |
| src/752.glb | 2000 Volkswagen Sharan | ImperialBlue3D | https://sketchfab.com/3d-models/51474e7e4c874acf926f175d258ee875 | CC BY 4.0 | no (converted, left out, see research/reports/cars4.md) |
| src/789.glb | 2003 Peugeot 206 | ImperialBlue3D | https://sketchfab.com/3d-models/289b123c3be8432aa1dabc97dfafc026 | CC BY 4.0 | yes |
| src/10.glb | 1998 Volkswagen Golf Mk4 | ImperialBlue3D | https://sketchfab.com/3d-models/ec7b2f2fd567419a965db5b07b777c0c | CC BY 4.0 | yes |
| src/15.glb | Audi 80 lowpoly | xoliul | https://sketchfab.com/3d-models/b3e18613e61a41b295052cf2b4b70099 | CC BY 4.0 | yes, also the player's starting car |
| src/18.glb | 1996 Audi A4 Sedan | ImperialBlue3D | https://sketchfab.com/3d-models/72e1f85d3fc74a85b2c9cd2069b6eb20 | CC BY 4.0 | yes |
| src/36.glb | BMW E46 1998 | slowpoly | https://sketchfab.com/3d-models/ecc42a37c7e2409b9fd05665512843ce | CC BY 4.0 | yes |

In-game credit line (added by `pipeline/add_cars4.py`):

> Cars from Sketchfab, CC BY 4.0: VW Passat B2 Variant by Randonavt; Škoda Octavia by kuuttisiitonen; Audi 80 by xoliul (on Toyota Corolla wheels by ImperialBlue3D); BMW E46 by slowpoly; VW Golf IV, Audi A4, Ford Focus, Toyota Corolla, Honda Civic, Renault Clio, Peugeot 206 by ImperialBlue3D (modified)

## Police car (2026-11-15)

| file | model | author | page | licence | in the game |
|---|---|---|---|---|---|
| ../../sketchfab/glb/3300.glb | 2005 Skoda Octavia (353,866 faces, 21 materials) | tonielpro520 | https://sketchfab.com/3d-models/2005-skoda-octavia-c31169ccfd354b6c9b6f09964c113ae3 | CC BY 4.0 | yes, the police car (key `octavia2_pol`) |

Modified: rescaled to 4.572 m, hidden geometry dropped, reduced to 20,000 / 3,600 triangles, glass made opaque, paint stored grey;
the Lithuanian police livery (white, green band, POLICIJA) is drawn by the game, not taken from any photo. Credited in the
current line as "Skoda Octavia" in the tonielpro520 group (`credit.py --write`).

Livery references only (not in the repo's page, not redistributed; files in `review/police/ref/`, gitignored):
- "Police car in Jonava.jpg", Bearas, 2011-12-30, CC BY-SA 3.0, https://commons.wikimedia.org/wiki/File:Police_car_in_Jonava.jpg
- "Volkswagen Jetta police (Lithuania).jpg", David Holt, 2011-09-14, CC BY-SA 2.0, https://commons.wikimedia.org/wiki/File:Volkswagen_Jetta_police_(Lithuania).jpg

## New picks (2026-12-01): converted for the owner's review, not in traffic yet

| file | model | author | page | licence | in the game |
|---|---|---|---|---|---|
| ../../sketchfab/glb/5004.glb | Golf R32 (VW Golf IV R32; 132,028 triangles, 33 materials) | nickbroad | https://sketchfab.com/3d-models/8171332b39be45e896a7fdf3c3e66354 | CC BY 4.0 | not yet: converted (key `golf4_r32`), not in `mix.json` |
| ../../sketchfab/glb/5021.glb | Lada 2107 (106,933 triangles, 35 materials) | Aslan_ | https://sketchfab.com/3d-models/55bd23c141284e758e4eacc01df14037 | CC BY 4.0 | not yet: converted (key `lada2107`), not in `mix.json` |
| ../../sketchfab/glb/5037.glb | Mercedes S-Class (W140; 108,408 triangles, 28 materials) | dmastero | https://sketchfab.com/3d-models/581e6ce2ba48448a96dc3512d9385bc2 | CC BY 4.0 | not yet: converted (key `w140`), not in `mix.json` |
| ../../sketchfab/glb/5048.glb | BMW E36 M3 (67,390 triangles, 15 materials) | TinoD2 | https://sketchfab.com/3d-models/762b90efd3dc413cb61c3e3c8097b8ac | CC BY 4.0 | not yet: converted (key `e36_m3`), not in `mix.json` |
| ../../sketchfab/glb/5040.glb | 2004 Audi A8 4.2 Quattro (D3) (47,794 triangles, 22 materials) | supercarmodels | https://sketchfab.com/3d-models/dcd10d441a574bf79d3a30f94d9750a9 | CC BY 4.0 | not yet: converted (key `a8_d3`), not in `mix.json` |
| ../../sketchfab/glb/5016.glb | 2000 Skoda Octavia (Octavia I; 51,136 triangles, 15 materials) | tonielpro520 | https://sketchfab.com/3d-models/892e152237fa4e8bbeb6afb20169f0c2 | CC BY 4.0 | not yet: converted (key `octavia1u`), not in `mix.json` |
| ../../sketchfab/glb/5018.glb | Mazda 626 (GF; 78,218 triangles, 66 materials) | chips85ua | https://sketchfab.com/3d-models/0799ae56905c48be95d8a5b453241e6c | CC BY 4.0 | not yet: converted (key `mazda626`), not in `mix.json` |

Modified: rescaled to the real length, hidden geometry dropped, reduced to 11,000 / 1,900 triangles plus wheels, glass made
opaque, paint stored grey; the Lada's tail lamps drawn red by the converter (its textured lenses become plain lamps). Once
either is added to `mix.json`, `credit.py --write` puts "VW Golf R32 by nickbroad" and "Lada 2107 by Aslan_" in the line.
The second batch (W140, E36 M3, A8, Octavia I, Mazda 626) the same way; the Mazda's blue panel-edge material is drawn as dark
glass (it reads as the panel gaps). Once added to `mix.json`, `credit.py --write` adds "Mercedes-Benz S-Class by dmastero",
"BMW E36 M3 by TinoD2", "Mazda 626 by chips85ua", and "Audi A8" and "Skoda Octavia 2000" to the supercarmodels and
tonielpro520 groups.
Not converted: 5028 Mercedes Benz 190 by diwdiw (CC BY 4.0, https://sketchfab.com/3d-models/004b5ef0bc1d4a42940e95bffd01f64e);
5009 BMW E39 Free by BlackSnow02 (https://sketchfab.com/3d-models/531a5a93da5d493d9918eb36f011c20d), 5010 BMW M5 E39 Touring
(Concept) by obviously.csmx (https://sketchfab.com/3d-models/d2a089f5fb864f45aface2ece80cb0af) and 5019 2009 Renault Laguna III
by petroanton78 (https://sketchfab.com/3d-models/92d618a8f17c4b3290710e1aa64649ff), all CC BY 4.0; see `why` in models.json.
Also not converted: 5007 Opel Astra G by SomeKevin (https://sketchfab.com/3d-models/f3eed38d0b2143889cbc465769e146cc) and 5003
Volkswagen Passat 3D Scan by grafi (https://sketchfab.com/3d-models/c839fbd24faa4477b9fb7b3fc6f68fa4), both CC BY 4.0; see `why`
in models.json (keys `astra_g3`, `passat_b6v`).

## The shared car cabin

Every car's interior (seats, rear bench, dash and steering wheel, and the door-card texture) comes from "Mercedes 300 CD W123 +
Interior - PS1 Low-Poly" by valtiel (https://sketchfab.com/3d-models/3cb5f0a7780343be950a365108cd4e40, CC BY 4.0), downloaded
2026-12-04. Modified for the game: only the interior parts are used, moved and stretched to fit each car (`cabin.py`, doors.js
`cab1`), its interior texture re-encoded as JPEG. The GLB itself is not in the repository.
