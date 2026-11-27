#!/bin/bash
# Finish rendered scenes: voice-over mix (out/final_mix.wav) + burned-in captions.
# Usage: ./finish.sh [indir=out/final1080p60]   -> indir/finalN.mp4 per finished scene, then the full film.
cd "$(dirname "$0")"
IN=${1:-out/final1080p60}
SC=(0 50 115 175 235 305 365 425 480 525 532)
for i in 0 1 2 3 4 5 6 7 8 9; do
  n=$((i+1)); a=${SC[$i]}; b=${SC[$((i+1))]}
  src=$IN/scene${n}_video.mp4; dst=$IN/final$n.mp4
  [ -f "$src" ] || continue
  [ -f "$dst" ] && [ "$dst" -nt "$src" ] && [ "$dst" -nt out/final_mix.wav ] && continue
  python3 audio/captions.py $a $b $IN/cap$n.ass
  ffmpeg -loglevel error -y -i $src -ss $a -t $((b-a)) -i out/final_mix.wav -map 0:v -map 1:a \
    -vf "ass=$IN/cap$n.ass:fontsdir=audio/fonts" -c:v libx264 -preset medium -crf 18 -pix_fmt yuv420p \
    -c:a aac -b:a 192k -movflags +faststart -shortest $dst && echo "$(date -u +%H:%M) final $n done" >> $IN/log.txt
done
if [ -f $IN/final10.mp4 ]; then
  for n in 1 2 3 4 5 6 7 8 9 10; do echo "file 'final$n.mp4'"; done > $IN/final_list.txt
  ffmpeg -loglevel error -y -f concat -safe 0 -i $IN/final_list.txt -c copy -movflags +faststart $IN/weird-jobs-1080p60-final.mp4
  # shareable copy that fits the chat upload limit
  ffmpeg -loglevel error -y -i $IN/weird-jobs-1080p60-final.mp4 -c:v libx264 -preset slow -b:v 2200k -maxrate 3000k -bufsize 6000k -c:a aac -b:a 128k -movflags +faststart $IN/weird-jobs-1080p60-share.mp4
  echo "$(date -u +%H:%M) FINAL DONE" >> $IN/log.txt
fi
