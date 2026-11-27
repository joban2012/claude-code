#!/bin/bash
# Review draft: 1280x720 @ 24 fps, one file per scene with its audio, then the full film.
cd "$(dirname "$0")"
export NODE_PATH=$(npm root -g)
SC=(0 50 115 175 235 305 365 425 480 525)
for i in 0 1 2 3 4 5 6 7 8; do
  a=${SC[$i]}; b=${SC[$((i+1))]}; n=$((i+1))
  out=out/draft/scene$n.mp4
  [ -f "$out" ] && continue
  node render.mjs --from $a --to $b --w 1280 --fps 24 --workers 2 --crf 20 --out out/draft/scene${n}_video.mp4 >> out/draft/log.txt 2>&1
  ffmpeg -loglevel error -y -i out/draft/scene${n}_video.mp4 -ss $a -t $((b-a)) -i out/audio.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -shortest $out
  echo "$(date -u +%H:%M) scene $n done" >> out/draft/log.txt
done
printf "file 'scene%d.mp4'\n" 1 2 3 4 5 6 7 8 9 > out/draft/list.txt
ffmpeg -loglevel error -y -f concat -safe 0 -i out/draft/list.txt -c copy out/draft/weird-jobs-draft-720p.mp4
echo "$(date -u +%H:%M) ALL DONE" >> out/draft/log.txt
