# Crash clips for the crashsnd step

Fifteen mono 24 kHz Opus clips (32 kbit/s), 43 KB raw, about 57 KB base64 in the page (`rasCrash`). `python3 make.py RAW_DIR` rebuilds them from the downloads below (kept in RAW_DIR under the file names shown, which are `fs<id>_<user id>.ogg`). The `.ogg` files here are tracked, the raw downloads are not.

All **CC0** (the licence link on each freesound page was checked on 2026-11-26; the search was filtered to CC0). No attribution is required. freesound's original-file download needs a login, so the files are the public HQ previews (Ogg Vorbis), fetched with curl from `https://cdn.freesound.org/previews/{id/1000}/{id}_{user id}-hq.ogg`. No account was used. Each clip is cut as `make.py` says, high-passed, set to the same RMS (-15 dBFS) and limited at -1 dBFS, so the game's per-type gains are what set loudness.

| clip | what | page | author | cut (s) | sha256 of the download |
|---|---|---|---|---|---|
| car0 | "Fast Collision", car into metal | https://freesound.org/people/qubodup/sounds/332056/ | qubodup | 0-0.31 | 8d647a653d2786cf8743cce5bceeeed99bc35ff81aea3b9054c6d0c133f3e8a9 |
| car1 | "Collision" | https://freesound.org/people/qubodup/sounds/332058/ | qubodup | 0.5-1.1 | 4254e64aa37530096a6e391716a084b7a2db6ff4a315d5af19403c8ce8d9a1b9 |
| car2 | "car crash short 1" | https://freesound.org/people/Logicogonist/sounds/807438/ | Logicogonist | 0-0.6 | d55aa0df9b8f44cf49db2e82fdf520d6f387d4bfe50cfa0cb74af4be79616bf2 |
| wall0 | "Crash" | https://freesound.org/people/NeoSpica/sounds/512246/ | NeoSpica | 0-0.9 | a2f89a61b7eb58feb9364e0f8d597ecbeb19aff09df4d6e1a6c8f1f2b84e3870 |
| wall1 | "Car Crash_EXT" | https://freesound.org/people/PauliusI/sounds/346299/ | PauliusI | 3.55-4.55 | 6801e720dc729390e96accdc10d38b358b4d69be09055181ff0b09ac47c1b949 |
| wall2 | "Heavy Impacts" | https://freesound.org/people/Nightflame/sounds/397596/ | Nightflame | 0.2-1.0 | f402ff9e8cae521a458a305dff89b4fdb1727031b119fa4fa69ac4e74723e8df |
| pole0 | "Hitting metal pole" | https://freesound.org/people/colorsCrimsonTears/sounds/531378/ | colorsCrimsonTears | 0-0.7 | 1458a897002ec4a51e963ab30011cecac08bcc40b91ff377e43b11f4548a87ec |
| pole1 | "Metal Pole Hit" | https://freesound.org/people/Ev-Dawg/sounds/336000/ | Ev-Dawg | 0-0.47 | 9d03581897875db51c004b441585063172e5a8a67d8e25d4a8f7b60302dbd935 |
| pole2 | "MetalFenceRattle" (first rattle) | https://freesound.org/people/RoyalRose/sounds/560269/ | RoyalRose | 0.75-1.55 | 62a5c051aac676f426dd1e1d517328d32246fdac310c628a0571870918747875 |
| thud0 | "Low Thud" | https://freesound.org/people/Qvantor/sounds/879272/ | Qvantor | 0-0.5 | 5c6292d2a40db13d5d070aa68a2733a4a29776f245a2c3b1091e300f30bcc6b6 |
| thud1 | "thud impact wrestling ring heavy wrestler fall" | https://freesound.org/people/kyles/sounds/454221/ | kyles | 0.65-1.25 | 764d72dff28a9dbc8caf48c550e3307e0869382f44ea00d3ebc6543586dd21ee |
| glass0 | "Glass Break" | https://freesound.org/people/unfa/sounds/221528/ | unfa | 0.25-1.15 | 5335c238731731b8efcb5b2bd81071432786c93fded88db6f8bc4090feb74f76 |
| glass1 | "Glass panel shattering" | https://freesound.org/people/LukaCafuka/sounds/758207/ | LukaCafuka | 0-1.0 | 8e2b9c6fb23b4aa7b876a98da164eb7ae7dd320e44bb46e706d5778bd81fe817 |
| body0 | "body_hit" | https://freesound.org/people/insanity54/sounds/276600/ | insanity54 | 0.1-0.55 | 25837eb6be5b47cc1be09337d722eb158f41d54ab33933177fcdb03c5175a7f0 |
| body1 | "punch2" | https://freesound.org/people/deoking/sounds/411693/ | deoking | 0-0.45 | 780bffb0b1f63f5baf25a3f0f6c156b6882add590c71ca89ec039b5f31baf69a |

## Gaps
No audio output on this machine: clips were chosen from titles, envelopes and levels, not by ear. `wall2` is a generic heavy impact, not a car; `thud1` is a body fall used as a low kerb thud.
