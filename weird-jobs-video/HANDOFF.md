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

## Status (2026-11-27)
- All 9 scenes built and previewed; audio built (out/audio.wav, music.wav, sfx.wav).
- User wants a non-4K review draft first, will give fix/add/remove notes, then final 4K 60 fps.
- Draft render running detached: `./draft.sh` (1280x720 @ 24 fps, per-scene files in out/draft/sceneN.mp4,
  full file out/draft/weird-jobs-draft-720p.mp4, progress in out/draft/log.txt and out/progress.txt).
  If it stopped, rerun `nohup setsid ./draft.sh &` — finished scenes are skipped.
- Send each finished scene to the user (SendUserFile), then the full draft. Then wait for notes.
- Final 4K: `node render.mjs --w 3840 --fps 60` (≈13 s/frame here; offer GPU-machine run with --gpu).

## Scheduled continuation
A one-shot scheduled task (trig_01FPS7spqP2r8oWMSHt21ec6) fires into this session at 18:52 local (10:52 UTC) to resume after the usage limit resets.
Delete it with `delete_trigger` once the video is delivered.
