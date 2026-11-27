# Weird Jobs video — handoff

Goal: 8:45 3D animated video (script in the user's /long-form request), Three.js, no captions,
with synthesized music + SFX (user adds voice later). User asked for 4K 60 fps, high quality,
no empty space and no visible map edge ("void") — every scene must fill to the horizon
(use `surround()` / `citySurround()` from `src/scenes/common.js`, closed interiors).

## Layout
- `config.js` — scene timings, title cards, year counter, MUSIC cues, SFX cue list.
- `src/main.js` — renderer, bloom/grade post, HUD (title cards, year chip, final text), `window.renderFrame(t)`.
- `src/scenes/*.js` — one builder per scene id; registered in `src/scenes.js`.
- `render.mjs` — `--stills t1,t2 --w 1280` for previews (out/stills), or full video with `--w --fps --workers --from --to`.
  Run with `NODE_PATH=$(npm root -g)`.

## Status (2026-11-27, revision 1 complete in code)
- All items of notes/revision-1.md implemented and still-checked scene by scene (S1–S9 + new end card).
- Total length now 532 s (end card 525–532). Audio rebuilt (out/audio.wav, 532 s).
- FINAL (user chose 1080p60, no 4K): `./preview.sh 1920 60 out/final1080p60` running detached; per-scene files sceneN.mp4,
  log in out/preview1080/log.txt, progress in out/progress.txt). Rerun the same command to resume; done scenes skip.
- Send each finished preview scene to the user (SendUserFile, under the upload limit), check frames, fix, then
  final 4K60: `./preview.sh 3840 60 out/final4k` (≈4–5 days on this CPU box; GPU machine: render.mjs --gpu).
- Backup: joban2012/claude-code branch claude/wonderful-newton-2sqv2e, folder weird-jobs-video/ (commit 4e34b99).

- Render is chunked (10 s chunks in out/final1080p60/chunks, *.done markers) so worker restarts lose little.
- Hourly watchdog scheduled task trig_0193tmWFnJtoWg9pkLa638wy restarts it and sends finished scenes; delete when done.

- Voice-over (user's ElevenLabs file) in audio/vo/voice.mp3 (409 s). No ASR available (HF blocked): audio/align.py aligns
  script sentences (audio/narration.json) to detected pauses; places each script bracket at its video time, keeps each
  scene's narration inside its scene -> audio/vo/alignment.json. audio/vo_mix.py -> out/vo_track.wav + out/final_mix.wav
  (voice on top, music/SFX lowered + sidechain-ducked, loudnorm -15 LUFS). audio/captions.py -> ASS/SRT word-timed captions
  (font audio/fonts/CaptionSans.ttf) + 13 big dramatic reveal captions (REVEALS in captions.py, font TitleSerif.ttf; skipped where title cards show). ./finish.sh out/final1080p60 burns captions + mix per scene -> finalN.mp4 and full film.

## Scheduled continuation
A one-shot scheduled task (trig_01FPS7spqP2r8oWMSHt21ec6) fires into this session at 18:52 local (10:52 UTC) to resume after the usage limit resets.
Delete it with `delete_trigger` once the video is delivered.
