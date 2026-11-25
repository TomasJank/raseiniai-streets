#!/bin/sh
# usage: sh cut.sh RAW_DIR  (RAW_DIR holds hurt_01_0.mp3, hurt_02..06.mp3 from SOURCE.md); writes hurt_1..6.ogg next to this script
set -e; W=$(mktemp -t hurt).wav; trap 'rm -f "$W"' EXIT; cd "$(dirname "$0")"; R=${1:?raw dir}; F=/opt/homebrew/bin/ffmpeg
i=0; for s in hurt_01_0 hurt_02 hurt_03 hurt_04 hurt_05 hurt_06; do i=$((i+1))
  $F -v error -y -i "$R/$s.mp3" -ac 1 -af "aresample=24000,highpass=f=70,afade=t=in:d=0.004" -ar 24000 "$W"
  g=$($F -hide_banner -nostats -i "$W" -af volumedetect -f null - 2>&1 | sed -n 's/.*max_volume: \(-*[0-9.]*\) dB.*/\1/p')
  $F -v error -y -i "$W" -af "volume=$(echo "$g" | awk '{print -2-$1}')dB" -c:a libopus -b:a 32k -application audio -ar 24000 hurt_$i.ogg
done
