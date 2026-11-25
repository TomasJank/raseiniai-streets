#!/bin/sh
# build.sh's chain (2026-11-15) with lmsport placed before perf2 (where the integrator will put it)
set -e; cd /Users/tomasjankauskas/Desktop/Projects/raseiniai-streets/pipeline; out=${1:?out.html}
cp ../work/build/v37.html "$out"
for s in importmap cars solid talk fight people2 animals streets fixtalk2 voice assets chars facades roofs drive gfx water2 animals2 fight2 cars2 fixgfx fixpeople fixtalk fixwater fixground kick parked2 drive2 facades2 clothes fixfreeze sounds ground water3 landmarks2 roads2 bld2 trees2 credits cars3 fixgear cars4 fixmoney marozas jump react fixpeds mhchars props2 tex house5a maxima lmchurch lmsquare lmcivic lmstation lmvil2 lmvil3 takepark lmsport perf2 kit hud2; do python3 add_$s.py "$out"; done
