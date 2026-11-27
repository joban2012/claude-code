#!/usr/bin/env python3
"""Place the voice-over on the video timeline (one cut per script bracket, at its aligned time) and mix it
with the music and SFX stems. Voice stays clearly on top: the music/SFX bus is lowered and ducked under the
voice with a sidechain compressor, then the whole mix is loudness-normalised.

Outputs: out/vo_track.wav (voice only, timeline-aligned), out/final_mix.wav (voice + ducked music/SFX).
"""
import json, os, subprocess

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
A = json.load(open(os.path.join(ROOT, 'audio/vo/alignment.json')))
TOTAL = 532.0
voice = os.path.join(ROOT, 'audio/vo/voice.mp3')

parts, labels = [], []
for k, b in enumerate(A['brackets']):
    s0, s1 = max(0.0, b['vo0'] - 0.06), b['vo1'] + 0.2
    delay = int(round((b['v0'] - 0.06) * 1000))
    parts.append(f"[0:a]atrim=start={s0:.3f}:end={s1:.3f},asetpts=PTS-STARTPTS,afade=t=in:d=0.02,afade=t=out:st={max(0, s1 - s0 - 0.06):.3f}:d=0.06,adelay={delay}:all=1[v{k}]")
    labels.append(f"[v{k}]")
fc = ";".join(parts) + f";{''.join(labels)}amix=inputs={len(labels)}:normalize=0:duration=longest,aresample=48000,pan=stereo|c0=c0|c1=c0,apad[vo]"
vo_out = os.path.join(ROOT, 'out/vo_track.wav')
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', voice, '-filter_complex', fc, '-map', '[vo]', '-t', str(TOTAL), '-c:a', 'pcm_s16le', vo_out], check=True)

# Mix: voice +2 dB; music bed and SFX lowered (music -8 dB, SFX -3 dB) and ducked while he speaks (bed ~12-14 dB under the voice).
mix_fc = (
    "[0:a]volume=1.25[voice];"
    "[1:a]volume=0.4[mus];[2:a]volume=0.7[sfx];"
    "[mus][sfx]amix=inputs=2:normalize=0[bed];"
    "[voice]asplit=2[vkey][vmain];"
    "[bed][vkey]sidechaincompress=threshold=0.03:ratio=4:attack=15:release=350:makeup=1[ducked];"
    "[vmain][ducked]amix=inputs=2:normalize=0,loudnorm=I=-15:TP=-1.5:LRA=11[out]"
)
mix_out = os.path.join(ROOT, 'out/final_mix.wav')
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', vo_out, '-i', os.path.join(ROOT, 'out/music.wav'), '-i', os.path.join(ROOT, 'out/sfx.wav'),
                '-filter_complex', mix_fc, '-map', '[out]', '-t', str(TOTAL), '-ar', '48000', '-c:a', 'pcm_s16le', mix_out], check=True)
print('wrote', vo_out, mix_out)
