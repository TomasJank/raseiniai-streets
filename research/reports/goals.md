# goals: achievements, race splits and ghost, daily race, toast queue, fade, confetti

Files: `pipeline/goals.js`, `pipeline/add_goals.py`, `work/test_goals.mjs`. Spliced before `// ---------- boot ----------`; built on `work/round/base.html`.

## What changed
- **Achievements (P, or the "Pasiekimai (P)" chip).** 29 entries in `ACH=[group,title,desc,total,unique?]`, Lithuanian. `save.ach` keeps only group progress (a number, or an array of ids for unique groups), so titles and totals can be retuned with no migration. Some groups are read live from existing save fields (`tokens` from `save.found`, `streak` from `save.best`, `poker` from `save.story.gvpoker`). Progress is polled in a wrapper of `updateMore` (0.5 s check) and a few events are read from toast text (Delivered, Fare paid, Lost the police, Busted, Drowned, Car taken). Play time is in `save.achT=[seconds, seconds when 100 % was reached]`; the panel shows completion % and the time to 100 %.
- **Paint.** 11 `CAR_COLORS`, unlocked evenly across the total (`1+floor(done*10/total)`). Chosen with the swatches in the panel, and a swatch bar shown for 12 s after a garage respray; the saved choice (`save.paint`) is applied right after the garage's random respray.
- **Races.** `save.races[name]` is still the plain best time. Beside it, `save.rsp[name]={t,s,g}`: split time per checkpoint and the ghost (x*10, z*10, heading*100 every 0.1 s). Splits show as green/red `-0.84 s`/`+1.20 s` toasts. The ghost is a translucent two-box car. R during a race (after Go) returns to the previous checkpoint facing the next. Par time for "under par" = route length x1.1 / 14 m/s (`PAR_V`).
- **Daily race.** Seeded `mulberry(YYYYMMDD)` through `raceRoute`; named `Dienos trasa MM-DD`, gold ring; old days are pruned from the save; near it a toast says "Naujas maršrutas po 7 h 12 min".
- **Toast queue.** Outermost wrapper: dedupes by text, minimum 1 s per toast, queue of 5, original chain (gvpoker, dialog, fightvox wrappers) called with the same arguments when a toast is finally shown. Achievement detection happens on call, before queueing.
- **Fade and confetti.** 0.25 s fade after `resetToRoad`. One instanced mesh (150, 70 on phone), arc in the vertex shader, fired on records, achievements and the last landmark token.

## Achievements
Pirmas kilometras / Aplink miestą / Raseinių vilkikas (1/10/100 km); Pirmas radinys / Miesto žvalgas / Visi Raseiniai (tokens 1/10/all); Šventoriaus svečias (every church label within 30 m); Starto linija / Visos trasos; Pagal planą / Greičiau už planą (under par); Dienos lenktynės; Naujas rekordas; Penkių / Dešimties serija (streak); Kurjeris / Raseinių kurjeris (10/50 jobs); Sniege / Lietuje (45 s); Trečią nakties; Išsisukai (lose 3 stars); Pasivažinėjimas nuovadoje (busted); Prie klubo (survive a fight with 3); Vilniaus gatvės karalius (150 km/h on Vilniaus g.); Kalnelis (airborne over a speed bump); Pasiskolinau; Nepaplaukė; Pokerio naktis (gvpoker story finished); Pirmas tūkstantis / Pilna kišenė (cash).

Skipped: whole bus route as passenger (the player cannot ride the bus), eat at the club (no eating exists), "win at poker" (the poker is Gvidas's story and the player does not play it, so it counts finishing the story).

## Integrator notes
- Free key P; the help list and a chip get a row. Panel and garage bar use `.click`/`--panel` styles.
- Wraps by assignment: `toast`, `updateMore`, `press`, `startRace`, `updateRace`, `endRace`, `resetToRoad`, `buildMore`, `updateEnv`. Must come after gvpoker, dialog, fightvox, policehit (it keeps their toast chain).
- Toasts are now delayed by up to ~1 s each when several fire together; the race countdown (1 s steps) is unaffected.
- Anything that restores `save` from outside must keep `save.ach`, `save.rsp`, `save.achT`, `save.paint`.
- Credits to add: Bruno Simon folio-2025 (MIT) for the ideas (achievements, confetti, notifications); no code copied.
