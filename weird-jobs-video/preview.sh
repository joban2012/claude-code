#!/bin/bash
# Resumable render: 10-second chunks (skip finished ones), per-scene files with audio, then the full film.
# Usage: ./preview.sh [width=1920] [fps=60] [outdir=out/final1080p60]
cd "$(dirname "$0")"
export NODE_PATH=$(npm root -g)
W=${1:-1920}; FPS=${2:-60}; OUT=${3:-out/final1080p60}
mkdir -p "$OUT/chunks"
SC=(0 50 115 175 235 305 365 425 480 525 532)
for i in 0 1 2 3 4 5 6 7 8 9; do
  a=${SC[$i]}; b=${SC[$((i+1))]}; n=$((i+1))
  out=$OUT/scene$n.mp4
  [ -f "$out" ] && continue
  : > $OUT/chunks/list_$n.txt
  for ((c=a; c<b; c+=10)); do
    e=$((c+10)); [ $e -gt $b ] && e=$b
    ch=$OUT/chunks/s${n}_$(printf %03d $c).mp4
    if [ ! -f "$ch.done" ]; then
      rm -rf out/segments
      node render.mjs --from $c --to $e --w $W --fps $FPS --workers 2 --crf 18 --out $ch >> $OUT/log.txt 2>&1 && touch "$ch.done"
    fi
    echo "file '$(basename $ch)'" >> $OUT/chunks/list_$n.txt
  done
  ffmpeg -loglevel error -y -f concat -safe 0 -i $OUT/chunks/list_$n.txt -c copy $OUT/scene${n}_video.mp4
  ffmpeg -loglevel error -y -i $OUT/scene${n}_video.mp4 -ss $a -t $((b-a)) -i out/audio.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -shortest $out
  echo "$(date -u +%H:%M) scene $n done" >> $OUT/log.txt
done
./finish.sh "$OUT"
for n in 1 2 3 4 5 6 7 8 9 10; do echo "file 'scene$n.mp4'"; done > $OUT/list.txt
ffmpeg -loglevel error -y -f concat -safe 0 -i $OUT/list.txt -c copy $OUT/weird-jobs-${W}p${FPS}.mp4
echo "$(date -u +%H:%M) ALL DONE" >> $OUT/log.txt
