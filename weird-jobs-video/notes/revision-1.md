# Revision 1 — user notes (verbatim summary of the user's list, 2026-11-27)

Process: fix scene by scene; after each scene export 6–8 stills and check: legs on ground, hands gripping,
no clipping through walls/people, nothing floating. Then 1080p60 preview, check every scene, fix, then 4K60.

GLOBAL
1. Lighting far too bright: bloom -60–70%, higher threshold, lower exposure (ACES), cap emissive on lamps/
   candles/fire/sun, no white glare, remove glowing rim/outline on characters (king, turnspit boy, finale lineup).
   Faces and clothing readable in every frame.
2. Every character has real legs + feet on the ground (thighs, knees, shins, shoes). No floating, no robes ending
   in nothing. Walking feet plant (no sliding).
3. No clipping: through each other, walls, props. Crowd collision/avoidance.
4. Better period clothes: layers, collars, buttons, belts, cuffs, aprons, waistcoats, folds, hats with brims+bands,
   shoes with soles; textured wool/linen/leather.
5. Better characters (eyebrows, ears, hair, proper hands) and buildings (trim, window frames, sills, chimneys,
   roof tiles, gutters, doorsteps, weathering, variation).

S1 intro: many more decorations around the character (flower boxes, crates, barrels, bench, plants, lantern,
   signage, cobble detail, small props). Remove the solid wall behind the house: real street/village continuing
   into the distance (houses, trees, sky, depth).
S2 gong: ladder is inside the bricks -> stands in open space leaning on shaft wall, feet on floor, fully visible.
   Final face zoom: don't start behind the roof; start close with clear line of sight, then push in.
S3 knocker: blanket is a solid block -> soft draped blanket showing body shape, folds, edges hanging over mattress,
   pillow under head. Stick tip must physically touch the glass on every knock, synced to knock sounds. He holds
   the stick by the bottom end with both hands (one at base, one higher); the tip touches the glass.
   Question mark above waking man fully inside frame.
S4 leech: leeches 10x more realistic (long flattened segmented, taper both ends, dark olive/brown-black, subtle
   orange side stripes, glossy wet, sucker each end; smooth wave swimming, inch-worm on surfaces). Underwater plants
   real (eelgrass ribbons, branching pondweed, waterweed bunches, lily stems to pads, mossy rocks, muddy bottom with
   pebbles + twigs; sway). More decoration: particles, small fish, bubbles, dimmer light rays. Jar leeches stay
   inside jar volume; glass transparent/refractive; water inside jar.
S5 groom: garden 10x (topiaries with leaf texture, varied flower beds, leafy hedges, rose bushes, gravel paths with
   edging). Fountain animated water (jet/tiers, falling streams, ripples, splashes) + ornate tiers/statue/finial.
   Castle much bigger + detailed (stone variation, battlements with depth, arrow slits, framed windows, gatehouse
   with portcullis, banners, tower flags, conical/crenellated tops, buttresses, drawbridge or grand steps).
   Inside: green-shirt man floats when taking the paper -> feet planted. Everyone has legs (king too).
S6 turnspit: hanging pots float -> hang from rail/hooks on wall/beam or shelf. Boy goes through wall + holds
   nothing -> stands beside wall, hands grip crank handle, arms rotate with it; handle never moves by itself.
   Roast 10x (obvious whole pig/large roast on spit, browned crispy skin, fat drips, spit rod through it, supports
   both sides, glowing coals and logs). Fire glow down so meat readable.
S7 pure: legs on everyone; no walking through each other. Ground "birds" unclear -> real pigeons (grey-blue,
   iridescent neck, beak, legs, tail, peck + hop) and droppings clearly what they are. Tannery vats: real liquid
   (murky transparent surface, ripples, splashes/drips on dip and lift, wet sheen). Ending boots clearly realistic
   (toe box, heel, sole, stitching, laces/buckles, leather creases), good not blinding light.
S8 lamp: ladder vertical + floating -> carried over shoulder when walking; when used leans at an angle on the
   post, feet on ground. Pole held near bottom with both hands; TOP end has flame/wick hook and goes into the lamp.
   Polish: ornate lamp bases, glass lanterns, more props, better sky.
S9 finale: fix underground ladder recap (as S2) and knocking recap (as S3).
NEW END CARD (6–8 s) after finale: "Subscribe, Like and Comment what I should make next", same font + gold style,
   animated in, subscribe/like/comment icons, over dimmed background from the final scene.
OUTPUT: 3840x2160 60 fps deterministic; 1080p60 preview first; libx264 slow crf 16 yuv420p faststart; keep audio.
