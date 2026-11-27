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

## Status (2026-11-27, revision 1 in progress)
- User sent revision notes: notes/revision-1.md (authoritative checklist). Draft v1 delivered earlier.
- Done: global lighting caps (main.js capEmissive, bloom x0.33, exposure x0.86), new characters.js (layered clothes,
  shoes, jointed hands + setGrip, legs under robes, plantFeet/walkDist, reachArm IK, realistic makeLeech, makePigeon),
  props (gutters, steps, flower boxes, bench, pottedPlant, hangingSign, lanternPost, crateStack, woodPile, roastPig,
  draped bed blanket, leechJar, eelgrass/pondweed/lilies/mossyRock/lakeBed/fishSchool), crowdLoops (collision-free).
- Scenes revised + still-checked: S1 intro, S2 gong, S3 knocker, S4 leech.
- Next: S5 groom (garden/fountain/castle, feet planted, legs), S6 turnspit, S7 pure, S8 lamp, S9 outro recaps,
  NEW end card scene (6–8 s, extends total to ~532 s; update config VIDEO.total, SCENES, MUSIC, SFX, audio rebuild).
- Then 1080p60 preview check, then 4K60 (very slow on this CPU box; ask user / GPU option).

## Scheduled continuation
A one-shot scheduled task (trig_01FPS7spqP2r8oWMSHt21ec6) fires into this session at 18:52 local (10:52 UTC) to resume after the usage limit resets.
Delete it with `delete_trigger` once the video is delivered.
