#!/bin/bash
# Review render: W x H @ FPS, one file per scene with its audio, then the full film.
# Usage: ./preview.sh [width=1920] [fps=60] [outdir=out/preview1080]
cd "$(dirname "$0")"
export NODE_PATH=$(npm root -g)
W=${1:-1920}; FPS=${2:-60}; OUT=${3:-out/preview1080}
mkdir -p "$OUT"
SC=(0 50 115 175 235 305 365 425 480 525 532)
for i in 0 1 2 3 4 5 6 7 8 9; do
  a=${SC[$i]}; b=${SC[$((i+1))]}; n=$((i+1))
  out=$OUT/scene$n.mp4
  [ -f "$out" ] && continue
  node render.mjs --from $a --to $b --w $W --fps $FPS --workers 2 --crf 18 --out $OUT/scene${n}_video.mp4 >> $OUT/log.txt 2>&1
  ffmpeg -loglevel error -y -i $OUT/scene${n}_video.mp4 -ss $a -t $((b-a)) -i out/audio.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -shortest $out
  echo "$(date -u +%H:%M) scene $n done" >> $OUT/log.txt
done
for n in 1 2 3 4 5 6 7 8 9 10; do echo "file 'scene$n.mp4'"; done > $OUT/list.txt
ffmpeg -loglevel error -y -f concat -safe 0 -i $OUT/list.txt -c copy $OUT/weird-jobs-${W}p${FPS}.mp4
echo "$(date -u +%H:%M) ALL DONE" >> $OUT/log.txt
