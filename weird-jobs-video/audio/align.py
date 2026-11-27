#!/usr/bin/env python3
"""Align the narration script to the voice-over without a speech model.

The recording reads the script in order with short pauses between sentences. We split the script into
sentences, detect pauses (ffmpeg silencedetect), and pick, by dynamic programming, which pauses are
sentence boundaries so that each sentence's speech time matches its expected length (letters x speaking
rate). Word times inside a sentence follow character position over speech time (internal pauses skipped).

Then each script bracket (from audio/narration.json, matching the video's shot timings) is placed at its
bracket start in the video. Output: audio/vo/alignment.json (sentences + words with VO and video times).
"""
import json, re, sys, os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
brackets = json.load(open(os.path.join(ROOT, 'audio/narration.json')))
sil = []
cur = None
for line in open(os.path.join(ROOT, 'audio/vo/silences.txt')):
    m = re.search(r'silence_start: ([\d.]+)', line)
    if m: cur = float(m.group(1))
    m = re.search(r'silence_end: ([\d.]+)', line)
    if m and cur is not None: sil.append((cur, float(m.group(1)))); cur = None
DUR = float(sys.argv[1]) if len(sys.argv) > 1 else 409.155875
if cur is not None: sil.append((cur, DUR))

speech_start = sil[0][1] if sil and sil[0][0] < 0.05 else 0.0
speech_end = sil[-1][0] if sil and sil[-1][1] > DUR - 0.05 else DUR
gaps = [g for g in sil if g[0] > speech_start + 0.01 and g[1] < speech_end - 0.01]

# sentences with their bracket index
sents = []
for bi, b in enumerate(brackets):
    for s in re.findall(r'[^.?!]+[.?!]+["\']?', b['text']):
        s = s.strip()
        if s: sents.append({'b': bi, 'text': s})
def weight(s):
    letters = len(re.sub(r'[^A-Za-z0-9]', '', s))
    commas = s.count(',') + s.count(';')
    return letters + commas * 4.0  # a comma costs a little time even when the pause is short
for s in sents: s['w'] = weight(s['text'])
N, G = len(sents), len(gaps)
speech_total = (speech_end - speech_start) - sum(g[1] - g[0] for g in gaps)
rate = speech_total / sum(s['w'] for s in sents)
print(f'sentences={N} gaps={G} speech={speech_total:.1f}s rate={rate*1000:.1f}ms/letter', file=sys.stderr)

# prefix of gap durations for speech-time between boundaries
def speech_between(t0, t1, gi0, gi1):
    """speech time from t0 to t1 excluding gaps strictly inside (indices gi0..gi1-1)"""
    return (t1 - t0) - sum(gaps[k][1] - gaps[k][0] for k in range(gi0, gi1))

INF = float('inf')
# boundary index -1 = speech start, G = speech end. dp[i][j]: sentences 0..i end at gap j
start_t = lambda j: speech_start if j == -1 else gaps[j][1]
end_t = lambda j: speech_end if j == G else gaps[j][0]
dp = [[INF] * (G + 1) for _ in range(N)]
bk = [[-2] * (G + 1) for _ in range(N)]
def cost(i, jp, j):
    t0, t1 = start_t(jp), end_t(j)
    sp = speech_between(t0, t1, jp + 1, j)
    exp = sents[i]['w'] * rate
    e = (sp - exp) / max(exp, 0.8)
    c = e * e * 4
    if j < G: c -= 1.5 * (gaps[j][1] - gaps[j][0])  # sentence ends prefer longer pauses
    # long pauses left inside a sentence are unlikely
    c += sum(max(0, (gaps[k][1] - gaps[k][0]) - 0.28) * 3 for k in range(jp + 1, j))
    return c
WIN = 14
for j in range(G + 1):
    if j < G or N == 1:
        dp[0][j] = cost(0, -1, j); bk[0][j] = -1
for i in range(1, N):
    last = i == N - 1
    for j in range(G + 1):
        if last and j != G: continue
        if not last and j == G: continue
        best, arg = INF, -2
        for jp in range(max(0, j - WIN), j):
            if dp[i - 1][jp] == INF: continue
            v = dp[i - 1][jp] + cost(i, jp, j)
            if v < best: best, arg = v, jp
        dp[i][j], bk[i][j] = best, arg
ends = [0] * N
j = G
for i in range(N - 1, -1, -1):
    ends[i] = j; j = bk[i][j]
prev = -1
for i, s in enumerate(sents):
    s['vo0'], s['vo1'] = start_t(prev), end_t(ends[i])
    inner = [gaps[k] for k in range(prev + 1, ends[i])]
    prev = ends[i]
    # word timing by character position over speech time (skipping inner pauses)
    words = s['text'].split()
    total = sum(len(w) + 1 for w in words)
    sp_total = (s['vo1'] - s['vo0']) - sum(g[1] - g[0] for g in inner)
    def at_speech(x):  # x seconds of speech after vo0 -> clock time
        t = s['vo0']
        for g in inner:
            if t + x <= g[0]: return t + x
            x -= (g[0] - t); t = g[1]
        return t + x
    acc, ws = 0, []
    for w in words:
        a = at_speech(sp_total * acc / total); acc += len(w) + 1
        b = at_speech(sp_total * acc / total)
        ws.append({'w': w, 'vo0': round(a, 3), 'vo1': round(b, 3)})
    s['words'] = ws

# place brackets on the video timeline
out_br = []
prev_end = -1.0
for bi, b in enumerate(brackets):
    ss = [s for s in sents if s['b'] == bi]
    S, E = ss[0]['vo0'], ss[-1]['vo1']
    lead = 0.35 if bi == 0 or b['start'] != brackets[bi - 1]['end'] or True else 0
    if b['start'] in (0, 50, 115, 175, 235, 305, 365, 425, 480): prev_end = -1.0  # each scene starts fresh
    T = max(b['start'] + lead, prev_end + 0.3)
    off = T - S
    prev_end = E + off
    over = prev_end - b['end']
    out_br.append({'i': bi, 'start': b['start'], 'end': b['end'], 'vo0': round(S, 3), 'vo1': round(E, 3), 'offset': round(off, 3), 'v0': round(T, 3), 'v1': round(prev_end, 3), 'overrun': round(over, 2)})
    for s in ss:
        s['v0'], s['v1'] = round(s['vo0'] + off, 3), round(s['vo1'] + off, 3)
        for w in s['words']: w['v0'], w['v1'] = round(w['vo0'] + off, 3), round(w['vo1'] + off, 3)

# keep each scene's narration inside its scene: pull late brackets earlier into earlier slack
SCENE_ENDS = [50, 115, 175, 235, 305, 365, 425, 480, 525]
scene_of = lambda t: next(i for i, e in enumerate(SCENE_ENDS) if t < e)
for si, E in enumerate(SCENE_ENDS):
    S0 = 0 if si == 0 else SCENE_ENDS[si - 1]
    idx = [k for k, b in enumerate(out_br) if S0 <= b['start'] < E]
    nxt = E - 0.6
    for k in reversed(idx):
        b = out_br[k]; dur = b['v1'] - b['v0']
        new0 = min(b['v0'], nxt - dur)
        new0 = max(new0, S0 + 0.3)
        d = new0 - b['v0']
        if abs(d) > 1e-6:
            b['v0'] += d; b['v1'] += d; b['offset'] += d
            for s in sents:
                if s['b'] == k:
                    s['v0'] = round(s['v0'] + d, 3); s['v1'] = round(s['v1'] + d, 3)
                    for w in s['words']: w['v0'] = round(w['v0'] + d, 3); w['v1'] = round(w['v1'] + d, 3)
        nxt = b['v0'] - 0.3
    last = out_br[idx[-1]]
    if last['v1'] > E - 0.4: print(f'WARNING scene ending {E}: narration still runs to {last["v1"]:.2f}', file=sys.stderr)
for b in out_br: b['overrun'] = round(b['v1'] - b['end'], 2)
# fit diagnostics
errs = [abs((s['vo1'] - s['vo0']) - s['w'] * rate) / (s['w'] * rate) for s in sents]
print(f'sentence length error: median {sorted(errs)[len(errs)//2]*100:.0f}%  max {max(errs)*100:.0f}%', file=sys.stderr)
json.dump({'brackets': out_br, 'sentences': sents, 'rate': rate}, open(os.path.join(ROOT, 'audio/vo/alignment.json'), 'w'), indent=1)
worst = sorted(out_br, key=lambda b: -b['overrun'])[:6]
print('largest overruns (s past bracket end):', [(b['start'], b['overrun']) for b in worst], file=sys.stderr)
for s in sents[:6] + sents[-3:]:
    print(f"{s['vo0']:7.2f}-{s['vo1']:7.2f}  {s['text'][:70]}", file=sys.stderr)
