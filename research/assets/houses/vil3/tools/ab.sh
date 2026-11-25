#!/bin/sh
# rebuild after-page: sh ab.sh
S=/private/tmp/claude-501/-Users-tomasjankauskas-Desktop-Projects-career-ops/769a9647-8e41-40c2-82dd-3e07e6d36892/scratchpad/agents/lmvil3
cd /Users/tomasjankauskas/Desktop/Projects/raseiniai-streets && cp $S/base.html $S/x.html && python3 pipeline/add_lmvil3.py $S/x.html
