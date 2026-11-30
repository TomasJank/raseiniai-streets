#!/bin/sh
# rebuild after-page: sh ab.sh
S=/tmp/scratch/agents/lmvil3
cd /Users/tomasjankauskas/Desktop/Projects/raseiniai-streets && cp $S/base.html $S/x.html && python3 pipeline/add_lmvil3.py $S/x.html
