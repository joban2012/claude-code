#!/usr/bin/env python3
"""Captions from the alignment: bold, large, outlined, lower third, inside safe margins.
Each word appears at its own time (upcoming words are reserved but invisible so lines never jump);
the word being spoken pops in gold. Lines break at word boundaries, never mid-word.

Usage: captions.py            -> out/captions.ass (whole film) + out/captions.srt
       captions.py A B out.ass -> captions for the window [A, B) with times shifted to start at 0
"""
import json, os, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
A = json.load(open(os.path.join(ROOT, 'audio/vo/alignment.json')))
MAXC = 34  # characters per caption line

def ts(t):
    t = max(0.0, t); h = int(t // 3600); m = int(t % 3600 // 60); s = t % 60
    return f"{h}:{m:02d}:{s:05.2f}"
def esc(w): return w.replace('{', '(').replace('}', ')')

chunks = []  # list of word lists; a chunk never spans two sentences
for s in A['sentences']:
    cur, n = [], 0
    for w in s['words']:
        if cur and n + 1 + len(w['w']) > MAXC:
            chunks.append(cur); cur, n = [], 0
        cur.append(w); n += len(w['w']) + (1 if n else 0)
    if cur: chunks.append(cur)

HEADER = """[Script Info]
ScriptType: v4.00+
PlayResX: 1920
PlayResY: 1080
WrapStyle: 2
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Cap,CaptionSans,78,&H00FFFFFF,&H00FFFFFF,&H00100A06,&H96000000,-1,0,0,0,100,100,1,0,1,6,3,2,80,80,190,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
GOLD = r"\c&H4FC8F2&"  # warm gold (BGR)

def events(win0=None, win1=None):
    out = []
    for ci, ch in enumerate(chunks):
        nxt = chunks[ci + 1][0]['v0'] if ci + 1 < len(chunks) else ch[-1]['v1'] + 1
        end = min(ch[-1]['v1'] + 0.45, nxt - 0.02)
        for k, w in enumerate(ch):
            a = w['v0']; b = ch[k + 1]['v0'] if k + 1 < len(ch) else end
            if b <= a: continue
            if win0 is not None and (b <= win0 or a >= win1): continue
            parts = []
            for j, x in enumerate(ch):
                if j < k: parts.append(esc(x['w']))
                elif j == k: parts.append(r"{" + GOLD + r"\fscx112\fscy112\t(0,110,\fscx100\fscy100)}" + esc(x['w']) + r"{\r}")
                else: parts.append(r"{\alpha&HFF&}" + esc(x['w']) + r"{\r}")
            sh = win0 or 0.0
            out.append(f"Dialogue: 0,{ts(max(a, win0 or a) - sh)},{ts(min(b, win1 or b) - sh)},Cap,,0,0,0,,{' '.join(parts)}")
    return out

if len(sys.argv) == 4:
    w0, w1 = float(sys.argv[1]), float(sys.argv[2])
    open(sys.argv[3], 'w').write(HEADER + "\n".join(events(w0, w1)) + "\n")
else:
    open(os.path.join(ROOT, 'out/captions.ass'), 'w').write(HEADER + "\n".join(events()) + "\n")
    # plain SRT too (one block per chunk), handy for YouTube upload
    def srt_t(t): h = int(t // 3600); m = int(t % 3600 // 60); s = t % 60; return f"{h:02d}:{m:02d}:{int(s):02d},{int(round((s % 1) * 1000)) % 1000:03d}"
    lines = []
    for i, ch in enumerate(chunks):
        lines.append(f"{i + 1}\n{srt_t(ch[0]['v0'])} --> {srt_t(ch[-1]['v1'] + 0.3)}\n{' '.join(w['w'] for w in ch)}\n")
    open(os.path.join(ROOT, 'out/captions.srt'), 'w').write("\n".join(lines))
    print('chunks', len(chunks))
