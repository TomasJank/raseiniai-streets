# dialog: talks built from rules

## Problem
Every talk was one fixed 4-line topic followed by one of four generic goodbye pairs ("Na, bėgu." / "Iki!"). The topic's
last line and the goodbye had nothing to do with each other, so endings felt abrupt, and with about 50 topics the same
talks came back often. People who met never greeted each other, and nobody reacted to what happened in town.

## What changed (step `dialog`, last in build.sh)
- `pipeline/dialog/*.txt` hold rule blocks: `greet`, `topic`, `bye` (closer for people who met) and `go` (closer for
  companions and a parent with a kid). Each block lists conditions: time, weather, season, place, street, who is talking
  (`A=old`, `B=young`, `A=f`), relation (`meet`/`comp`/`kid`), events and town facts. Format: `add_dialog.py` docstring.
- `dialog.js` `dialogTalk` replaces `pickTalk`: a greeting for people who meet, a topic, then a closer. (A second topic
  was tried and dropped: switching subject without a bridge felt as abrupt as the old endings.) Among the blocks whose conditions hold, the more specific ones are picked more often, the way Valve's dialog
  rules work (Ruskin, GDC 2012). The last 60 blocks used are skipped while anything else fits.
- A topic's `then: <concept>` makes blocks with `c:<concept>` the likely closer, so the ending follows from the talk
  (bus talk ends with the bus arriving, doctor talk with hurrying to the doctor).
- Town memory: `toast` and `runOver` are wrapped to log the player's deeds (car taken, busted, lost the police, red
  light, knocking someone down, street fight, club fight, sunk car) for 5 minutes. `ev:x` means the talkers heard about
  it, `saw:x` means it happened within 80 m. `set: name seconds` blocks leave town facts (`f:name`) that later talks
  pick up, so rumours spread and grow in stages.
- One voice per person: 208 old talk lines were voiced by ElevenLabs while the new ones are Edge, so a talk could
  switch voice between greeting and topic. Their Edge clips are embedded too (`rasVoice.edge`, about 1.9 MB) and talks
  play Edge throughout; talk-back and other callers keep ElevenLabs. Voicing the new lines with ElevenLabs would
  restore that quality, at the cost of credits.
- Clip lengths are cached in `work/voice/durations.json`, so the step runs in under a second once warm.
- `{m|f}` in a line agrees with the person spoken to and `<m|f>` with the speaker. Both forms are voiced.
- A timeout now jumps to the start of the closer (`script.bye`) instead of the last two lines, and the talk budget
  goes from 90 s to 150 s for the longer talks.
- The old TALKS, street flavour, TALK_BYE and TALK_GO stay in the pool as plain blocks, so nothing earlier is lost.

## Lines
Written at build time by three writing agents with a style brief (colloquial small-town Lithuanian, gender marks,
TTS-safe text), checked by `add_dialog.py --check`, voiced with Edge (Ona, Leonas) by `add_dialog.py --voice`.
Owner review by ear is still the real check for naturalness.

## Test
`work/test_dialog.mjs`: greeting/topic/closer order, kid and companion talks, no repeats in 20 talks, gender agreement,
theft gossip after a theft, a `set:` fact, a whole talk plays out to its closer, a timeout jumps to the closer start,
every line voiced, no page errors. `work/test_talk.mjs` now checks that the whole closer plays (it used to look for a TALK_BYE pair).
`work/test_talk2.mjs` and `work/test_talk3.mjs` (fixtalk, fixtalk2) assert the old design: every script is a known TALKS
entry ending in a TALK_BYE or TALK_GO pair. Those checks fail by design after this step; test_dialog covers the new rules.
