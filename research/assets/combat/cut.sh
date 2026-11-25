#!/bin/sh
# usage: sh cut.sh RAW_DIR  (RAW_DIR = the unzipped Kenney Impact Sounds and Particle Pack, see SOURCE.md); writes punch_*.ogg and spark.png here
set -e; W=$(mktemp -t punch).wav; trap 'rm -f "$W"' EXIT; cd "$(dirname "$0")"; R=${1:?raw dir}; F=/opt/homebrew/bin/ffmpeg
for w in heavy medium; do for i in 0 1 2 3 4; do
  $F -v error -y -i "$R/impact-sounds/Audio/impactPunch_${w}_00$i.ogg" -ac 1 -t 0.4 -af "aresample=24000,afade=t=out:st=0.3:d=0.1" -ar 24000 "$W"
  g=$($F -hide_banner -nostats -i "$W" -af volumedetect -f null - 2>&1 | sed -n 's/.*max_volume: \(-*[0-9.]*\) dB.*/\1/p')
  $F -v error -y -i "$W" -af "volume=$(echo "$g" | awk '{print -2-$1}')dB" -c:a libopus -b:a 32k -application audio -ar 24000 punch_${w}_$i.ogg
done; done
$F -v error -y -i "$R/particle-pack/PNG (Black background)/star_01.png" -vf scale=128:128 spark.png
