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
import math, re as _re
# Big dramatic reveal captions: (spoken phrase to find, text to show, style). Skipped where a job title card
# or the final "EVERY JOB HAD A PURPOSE" card already owns the screen.
REVEALS = [
  ("number four", "NUMBER FOUR?", "mystery"),
  ("Meet the gong farmer", "MEET THE GONG FARMER", "gold"),
  ("that somebody was them", "THAT SOMEBODY WAS THEM", "gross"),
  ("as a human alarm clock", "A HUMAN ALARM CLOCK", "gold"),
  ("shoot dried peas", "DRIED PEAS!", "pop"),
  ("Leeches.", "LEECHES.", "gross"),
  ("bloodletting", "BLOODLETTING", "blood"),
  ("because of your bathroom duties", "BATHROOM DUTIES", "pop"),
  ("turnspit dogs", "TURNSPIT DOGS", "gold"),
  ("living kitchen machinery", "LIVING KITCHEN MACHINERY", "pop"),
  ("Dog waste.", "DOG WASTE.", "gross"),
  ("pure finders. They", "PURE FINDERS", "gold"),
  ("known as lamplighters", "LAMPLIGHTERS", "gold"),
]
PALETTE = {  # main fill, outline/glow, ray colour (ASS BGR)
  "gold": ("&H9BE4FA&", "&H2A7AD8&", "&H4FC8F2&"),
  "mystery": ("&HF8E8FF&", "&H8A3A9A&", "&HE0A0E8&"),
  "gross": ("&H8CF0C8&", "&H1E6A3A&", "&H5ADC9A&"),
  "pop": ("&HFFFFFF&", "&H1A50E8&", "&H3AB0FF&"),
  "blood": ("&HD8D8FF&", "&H10109A&", "&H3030E0&"),
}
_norm = lambda x: _re.sub(r'[^a-z0-9]', '', x.lower())
_allw = [w for s in A['sentences'] for w in s['words']]
def reveal_windows():
    out = []
    for phrase, text, style in REVEALS:
        cw = [_norm(x) for x in phrase.split()]
        for i in range(len(_allw) - len(cw) + 1):
            if all(_norm(_allw[i + k]['w']) == cw[k] for k in range(len(cw))):
                a = _allw[i]['v0']; b = max(_allw[i + len(cw) - 1]['v1'] + 0.9, a + 1.8)
                out.append((a, b, text, style)); break
    return out
REV = reveal_windows()
def in_reveal(a, b): return any(a < r1 and b > r0 for r0, r1, _, _ in REV)

def ray_drawing(n=18, r0=40, r1=560, half=0.045):
    parts = []
    for k in range(n):
        th = (k / n) * math.tau
        p = lambda r, d: (round(math.cos(th + d) * r), round(math.sin(th + d) * r))
        x0, y0 = p(r0, 0); x1, y1 = p(r1, half); x2, y2 = p(r1, -half)
        parts.append(f"m {x0} {y0} l {x1} {y1} l {x2} {y2}")
    return " ".join(parts)
RAYS = ray_drawing()
STAR = "m 0 -18 l 5 -5 l 18 0 l 5 5 l 0 18 l -5 5 l -18 0 l -5 -5"

def reveal_events(win0=None, win1=None):
    out = []; sh = win0 or 0.0
    for a, b, text, style in REV:
        if win0 is not None and (b <= win0 or a >= win1): continue
        a2, b2 = max(a, win0 or a) - sh, min(b, win1 or b) - sh
        d = int((b - a) * 1000)
        fill, edge, ray = PALETTE[style]
        cx, cy = 960, 700
        size = 132 if len(text) <= 14 else 104 if len(text) <= 20 else 88
        T = lambda x: ts(x)
        # white flash
        out.append(f"Dialogue: 0,{T(a2)},{T(min(b2, a2 + 0.25))},Cap,,0,0,0,,{{\\an7\\pos(0,0)\\p1\\bord0\\shad0\\1c&HFFFFFF&\\1a&H90&\\t(0,200,\\1a&HFF&)}}m 0 0 l 1920 0 l 1920 1080 l 0 1080{{\\p0}}")
        # rotating light rays
        out.append(f"Dialogue: 1,{T(a2)},{T(b2)},Cap,,0,0,0,,{{\\an7\\pos({cx},{cy})\\p1\\bord0\\shad0\\blur8\\1c{ray}\\1a&HB0&\\fscx30\\fscy30\\t(0,260,\\fscx100\\fscy100)\\t(0,{d},\\frz24)\\fad(80,300)}}{RAYS}{{\\p0}}")
        # glow behind the words
        out.append(f"Dialogue: 2,{T(a2)},{T(b2)},Cap,,0,0,0,,{{\\an5\\pos({cx},{cy})\\fnTitleSerif\\fs{size}\\1a&HFF&\\bord22\\blur18\\3c{edge}\\3a&H60&\\shad0\\fscx170\\fscy170\\frz-5\\t(0,180,\\fscx100\\fscy100)\\t(180,250,\\frz3)\\t(250,320,\\frz-1.5)\\t(320,400,\\frz0)\\fad(60,300)}}{text}")
        # the words: punch-in with a small shake
        out.append(f"Dialogue: 3,{T(a2)},{T(b2)},Cap,,0,0,0,,{{\\an5\\pos({cx},{cy})\\fnTitleSerif\\fs{size}\\1c{fill}\\3c{edge}\\bord5\\4c&H000000&\\4a&H40&\\shad7\\fscx170\\fscy170\\frz-5\\t(0,180,\\fscx100\\fscy100)\\t(180,250,\\frz3)\\t(250,320,\\frz-1.5)\\t(320,400,\\frz0)\\fad(60,300)}}{text}")
        # underline bar sweeping out
        out.append(f"Dialogue: 3,{T(a2)},{T(b2)},Cap,,0,0,0,,{{\\an7\\pos({cx - 330},{cy + size * 0.72:.0f})\\org({cx},{cy + size * 0.72:.0f})\\p1\\bord0\\shad0\\1c{fill}\\fscx0\\t(120,420,\\fscx100)\\fad(60,300)}}m 0 0 l 660 0 l 660 6 l 0 6{{\\p0}}")
        # sparkles bursting outward
        for k in range(10):
            th = (k / 10) * math.tau + 0.3
            r = 330 + (k % 3) * 70
            x1, y1 = cx + math.cos(th) * r * 1.35, cy + math.sin(th) * r * 0.55
            out.append(f"Dialogue: 4,{T(a2 + 0.05)},{T(min(b2, a2 + 0.95))},Cap,,0,0,0,,{{\\an5\\move({cx},{cy},{x1:.0f},{y1:.0f},0,800)\\p1\\bord0\\shad0\\blur2\\1c{ray}\\fscx{60 + k % 3 * 25}\\fscy{60 + k % 3 * 25}\\t(0,900,\\frz180)\\fad(0,450)}}{STAR}{{\\p0}}")
    return out


def events(win0=None, win1=None):
    out = []
    for ci, ch in enumerate(chunks):
        nxt = chunks[ci + 1][0]['v0'] if ci + 1 < len(chunks) else ch[-1]['v1'] + 1
        end = min(ch[-1]['v1'] + 0.45, nxt - 0.02)
        for k, w in enumerate(ch):
            a = w['v0']; b = ch[k + 1]['v0'] if k + 1 < len(ch) else end
            if b <= a: continue
            if win0 is not None and (b <= win0 or a >= win1): continue
            if in_reveal(a, b):
                cut = [r for r in REV if a < r[1] and b > r[0]][0]
                if a >= cut[0] and b <= cut[1]: continue
                if a < cut[0]: b = cut[0]
                else: a = cut[1]
                if b - a < 0.05: continue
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
    open(sys.argv[3], 'w').write(HEADER + "\n".join(events(w0, w1) + reveal_events(w0, w1)) + "\n")
else:
    open(os.path.join(ROOT, 'out/captions.ass'), 'w').write(HEADER + "\n".join(events() + reveal_events()) + "\n")
    # plain SRT too (one block per chunk), handy for YouTube upload
    def srt_t(t): h = int(t // 3600); m = int(t % 3600 // 60); s = t % 60; return f"{h:02d}:{m:02d}:{int(s):02d},{int(round((s % 1) * 1000)) % 1000:03d}"
    lines = []
    for i, ch in enumerate(chunks):
        lines.append(f"{i + 1}\n{srt_t(ch[0]['v0'])} --> {srt_t(ch[-1]['v1'] + 0.3)}\n{' '.join(w['w'] for w in ch)}\n")
    open(os.path.join(ROOT, 'out/captions.srt'), 'w').write("\n".join(lines))
    print('chunks', len(chunks))
