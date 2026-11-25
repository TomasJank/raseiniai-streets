#!/bin/sh
# rebuild pipeline/lmstation/stotis.glb: Blender model + baked atlas, then meshopt compression
# usage: sh make.sh [work_dir]
set -e; here=$(cd "$(dirname "$0")" && pwd); w=${1:-/tmp/stotis_build}; mkdir -p "$w" "$here/../../../../pipeline/lmstation"
/opt/homebrew/bin/blender -b --python "$here/build_stotis.py" -- "$w" | grep 'stotis\|Error\|rror'
npx -y gltfpack@0.25.0 -i "$w/stotis_raw.glb" -o "$here/../../../../pipeline/lmstation/stotis.glb" -cc -kn -km -vpf
ls -l "$here/../../../../pipeline/lmstation/stotis.glb"
