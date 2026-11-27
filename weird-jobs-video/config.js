// Edit this file to retime the film. All times are seconds on the master clock.
// The engine and the audio builder both read it.

export const VIDEO = { width: 3840, height: 2160, fps: 60, total: 532 };

export const STYLE = {
  titleFont: 'Cinzel',
  numberFont: 'Bebas Neue',
  gold: '#e8c066',
  ink: '#140e08',
  paper: '#f4ead2',
};

// Scenes match the script's chapter timings exactly (0:00–8:45).
export const SCENES = [
  { id: 'intro',     start: 0,   end: 50,  title: 'Introduction' },
  { id: 'gong',      start: 50,  end: 115, title: 'The Gong Farmer' },
  { id: 'knocker',   start: 115, end: 175, title: 'The Knocker-Up' },
  { id: 'leech',     start: 175, end: 235, title: 'The Leech Collector' },
  { id: 'groom',     start: 235, end: 305, title: 'The Groom of the Stool' },
  { id: 'turnspit',  start: 305, end: 365, title: 'The Turnspit' },
  { id: 'pure',      start: 365, end: 425, title: 'The Pure Finder' },
  { id: 'lamp',      start: 425, end: 480, title: 'The Lamplighter' },
  { id: 'outro',     start: 480, end: 525, title: 'Conclusion' },
  { id: 'endcard',   start: 525, end: 532, title: 'End card' },
];

// Job title cards (on-screen titles, not captions).
export const TITLES = [
  { start: 60.0,  end: 66.5,  n: 1, title: 'THE GONG FARMER',        sub: 'Tudor England · c. 1530' },
  { start: 142.5, end: 149.0, n: 2, title: 'THE KNOCKER-UP',         sub: 'Industrial Britain · c. 1880' },
  { start: 185.5, end: 192.0, n: 3, title: 'THE LEECH COLLECTOR',    sub: 'Rural Europe · c. 1820' },
  { start: 249.0, end: 256.0, n: 4, title: 'THE GROOM OF THE STOOL', sub: 'The Tudor Court · c. 1540' },
  { start: 332.5, end: 339.0, n: 5, title: 'THE TURNSPIT',           sub: 'Great Kitchens · c. 1750' },
  { start: 366.5, end: 373.0, n: 6, title: 'THE PURE FINDER',        sub: 'Victorian London · c. 1850' },
  { start: 438.0, end: 444.5, n: 7, title: 'THE LAMPLIGHTER',        sub: 'Gaslit Cities · c. 1890' },
];

// The on-screen counter: the year, ticking between eras. [time, year] keys; holds between keys
// that share a value and ticks (eased) between keys that differ.
export const COUNTER = {
  label: 'YEAR',
  show: [40, 521],
  keys: [
    [0, 2026], [40.5, 2026], [47.5, 1530],
    [115.0, 1530], [117.0, 1880],
    [175.0, 1880], [177.0, 1820],
    [235.0, 1820], [237.0, 1540],
    [305.0, 1540], [307.0, 1750],
    [365.0, 1750], [367.0, 1850],
    [425.0, 1850], [427.0, 1890],
    [505.0, 1890], [517.0, 2026],
  ],
};

export const FINAL_TEXT = { start: 521.0, end: 525, text: 'EVERY JOB HAD A PURPOSE.' };

// Closing end card over the dimmed final shot.
export const END_CARD = { start: 525.25, end: 532, line1: 'Subscribe, Like and Comment', line2: 'what I should make next', icons: ['SUBSCRIBE', 'LIKE', 'COMMENT'] };

// Music: one cue per mood. The audio builder composes each from these settings.
export const MUSIC = [
  { start: 0,   end: 38,  mood: 'whimsy',    key: 'D',  bpm: 100, gain: 0.55 },
  { start: 38,  end: 50,  mood: 'epic',      key: 'D',  bpm: 90,  gain: 0.7 },
  { start: 50,  end: 115, mood: 'dark',      key: 'D',  bpm: 70,  gain: 0.5 },
  { start: 115, end: 175, mood: 'sneaky',    key: 'A',  bpm: 112, gain: 0.5 },
  { start: 175, end: 202, mood: 'pastoral',  key: 'G',  bpm: 84,  gain: 0.5 },
  { start: 202, end: 235, mood: 'suspense',  key: 'E',  bpm: 72,  gain: 0.5 },
  { start: 235, end: 305, mood: 'regal',     key: 'C',  bpm: 96,  gain: 0.55 },
  { start: 305, end: 365, mood: 'bouncy',    key: 'F',  bpm: 122, gain: 0.5 },
  { start: 365, end: 425, mood: 'musichall', key: 'Bb', bpm: 116, gain: 0.5 },
  { start: 425, end: 480, mood: 'peaceful',  key: 'Eb', bpm: 68,  gain: 0.55 },
  { start: 480, end: 525, mood: 'finale',    key: 'D',  bpm: 80,  gain: 0.6 },
  { start: 525, end: 532, mood: 'peaceful',  key: 'D',  bpm: 72,  gain: 0.45 },
];

// Sound effects. name -> synthesized in audio/build-audio.mjs. gain 0..1, pan -1..1.
export const SFX = [
  // Intro
  { t: 0.0, name: 'ambMorning', dur: 12, gain: 0.35 },
  { t: 1.5, name: 'bell', gain: 0.25, pan: -0.4 },
  { t: 4.0, name: 'bell', gain: 0.2, pan: -0.4 },
  { t: 6.1, name: 'doorCreak', gain: 0.45 },
  { t: 7.0, name: 'steps', dur: 4.5, gain: 0.35, surface: 'stone' },
  { t: 12.0, name: 'recordScratch', gain: 0.55 },
  { t: 12.6, name: 'whoosh', gain: 0.4 }, { t: 14.3, name: 'whoosh', gain: 0.4, pan: 0.3 }, { t: 16.0, name: 'whoosh', gain: 0.4, pan: -0.3 },
  { t: 17.7, name: 'whoosh', gain: 0.4 }, { t: 19.4, name: 'whoosh', gain: 0.4, pan: 0.3 }, { t: 21.1, name: 'whoosh', gain: 0.4, pan: -0.3 },
  { t: 22.8, name: 'whoosh', gain: 0.4 },
  { t: 25.0, name: 'ambCity', dur: 13, gain: 0.3 },
  { t: 37.4, name: 'riser', gain: 0.5 },
  { t: 39.0, name: 'impact', gain: 0.8 },
  { t: 40.2, name: 'shimmer', gain: 0.4 },
  { t: 44.6, name: 'whoosh', gain: 0.5 },
  { t: 45.2, name: 'hit', gain: 0.6 },
  { t: 49.3, name: 'whoosh', gain: 0.5 },
  // Gong farmer
  { t: 50.0, name: 'ambNight', dur: 65, gain: 0.32 },
  { t: 53.0, name: 'owl', gain: 0.35, pan: -0.6 },
  { t: 59.6, name: 'whoosh', gain: 0.4 },
  { t: 60.0, name: 'titleHit', gain: 0.55 },
  { t: 65.0, name: 'doorCreak', gain: 0.4 },
  { t: 65.6, name: 'steps', dur: 4, gain: 0.45, surface: 'wood' },
  { t: 72.5, name: 'whoosh', gain: 0.35 },
  { t: 80.5, name: 'bubbleGloop', dur: 6, gain: 0.35 },
  { t: 87.5, name: 'steps', dur: 2.5, gain: 0.4, surface: 'wood' },
  { t: 91.6, name: 'disgust', gain: 0.6 },
  { t: 96.0, name: 'shovel', gain: 0.45 }, { t: 98.4, name: 'squelch', gain: 0.35 }, { t: 99.6, name: 'shovel', gain: 0.45 },
  { t: 101.2, name: 'squelch', gain: 0.35 }, { t: 103.0, name: 'cartRoll', dur: 4, gain: 0.35 },
  { t: 104.0, name: 'snore', gain: 0.3, pan: 0.5 },
  { t: 108.0, name: 'flyBuzz', dur: 6.5, gain: 0.2 },
  { t: 111.0, name: 'sigh', gain: 0.45 },
  { t: 114.4, name: 'whoosh', gain: 0.5 },
  // Knocker-up
  { t: 115.0, name: 'ambFogStreet', dur: 60, gain: 0.3 },
  { t: 116.0, name: 'clockTicks', dur: 12, gain: 0.35 },
  { t: 122.8, name: 'clockChime', gain: 0.35 },
  { t: 128.0, name: 'snore', gain: 0.35 }, { t: 131.4, name: 'snore', gain: 0.35 }, { t: 134.8, name: 'snore', gain: 0.3 },
  { t: 138.0, name: 'steps', dur: 6, gain: 0.4, surface: 'stone' },
  { t: 142.0, name: 'whoosh', gain: 0.4 }, { t: 142.5, name: 'titleHit', gain: 0.55 },
  { t: 147.6, name: 'knock', gain: 0.6, pan: 0.2 }, { t: 147.95, name: 'knock', gain: 0.6, pan: 0.2 }, { t: 148.3, name: 'knock', gain: 0.6, pan: 0.2 },
  { t: 151.0, name: 'knock', gain: 0.6, pan: -0.2 }, { t: 151.35, name: 'knock', gain: 0.6, pan: -0.2 },
  { t: 157.0, name: 'pew', gain: 0.5 }, { t: 157.9, name: 'tink', gain: 0.6 },
  { t: 159.2, name: 'pew', gain: 0.5 }, { t: 160.1, name: 'tink', gain: 0.6 },
  { t: 161.4, name: 'pew', gain: 0.5 }, { t: 162.3, name: 'tink', gain: 0.6 },
  { t: 163.5, name: 'footTap', dur: 3, gain: 0.35 },
  { t: 167.0, name: 'recordScratch', gain: 0.55 },
  { t: 167.5, name: 'impact', gain: 0.55 },
  { t: 168.0, name: 'boing', gain: 0.45 },
  { t: 174.4, name: 'whoosh', gain: 0.5 },
  // Leech collector
  { t: 175.0, name: 'ambCountry', dur: 13, gain: 0.35 },
  { t: 185.0, name: 'whoosh', gain: 0.4 }, { t: 185.5, name: 'titleHit', gain: 0.55 },
  { t: 186.2, name: 'cartoonShock', gain: 0.4 },
  { t: 188.0, name: 'ambRoom', dur: 14, gain: 0.3 },
  { t: 195.0, name: 'clink', gain: 0.4 },
  { t: 202.0, name: 'splash', gain: 0.55 },
  { t: 202.4, name: 'ambUnderwater', dur: 15, gain: 0.45 },
  { t: 203.0, name: 'bubbles', dur: 14, gain: 0.35 },
  { t: 217.0, name: 'ambCountry', dur: 18, gain: 0.3 },
  { t: 217.0, name: 'wade', dur: 7, gain: 0.4 },
  { t: 223.6, name: 'cartoonShock', gain: 0.6 },
  { t: 225.0, name: 'pop', gain: 0.4 }, { t: 226.0, name: 'pop', gain: 0.4 }, { t: 227.0, name: 'pop', gain: 0.4 },
  { t: 230.0, name: 'ding', gain: 0.4 },
  { t: 234.4, name: 'whoosh', gain: 0.5 },
  // Groom of the stool
  { t: 235.0, name: 'fanfare', gain: 0.7 },
  { t: 235.0, name: 'ambBirdsLight', dur: 13, gain: 0.25 },
  { t: 248.0, name: 'ambHall', dur: 30, gain: 0.3 },
  { t: 248.6, name: 'whoosh', gain: 0.4 }, { t: 249.0, name: 'titleHit', gain: 0.6 },
  { t: 258.0, name: 'recordScratch', gain: 0.55 },
  { t: 266.0, name: 'steps', dur: 3, gain: 0.35, surface: 'stone' },
  { t: 271.0, name: 'clothRustle', gain: 0.35 },
  { t: 274.5, name: 'ding', gain: 0.35 },
  { t: 278.0, name: 'murmur', dur: 13, gain: 0.3 },
  { t: 284.0, name: 'whisper', gain: 0.35 },
  { t: 287.0, name: 'chainJingle', gain: 0.4 },
  { t: 291.0, name: 'riser', gain: 0.4 },
  { t: 296.2, name: 'bassDrop', gain: 0.8 },
  { t: 304.4, name: 'whoosh', gain: 0.5 },
  // Turnspit
  { t: 305.0, name: 'fireCrackle', dur: 60, gain: 0.35 },
  { t: 305.0, name: 'kitchen', dur: 27, gain: 0.3 },
  { t: 318.0, name: 'sizzle', dur: 14, gain: 0.25 },
  { t: 318.0, name: 'creak', dur: 26, gain: 0.25 },
  { t: 332.0, name: 'whoosh', gain: 0.4 }, { t: 332.5, name: 'titleHit', gain: 0.55 },
  { t: 337.0, name: 'sigh', gain: 0.4 },
  { t: 344.0, name: 'whoosh', gain: 0.45 },
  { t: 344.3, name: 'mechanism', dur: 20.5, gain: 0.35 },
  { t: 349.5, name: 'boing', gain: 0.4 },
  { t: 350.0, name: 'pawRun', dur: 15, gain: 0.35 },
  { t: 358.0, name: 'bark', gain: 0.45 },
  { t: 364.4, name: 'whoosh', gain: 0.5 },
  // Pure finder
  { t: 365.0, name: 'murmur', dur: 27, gain: 0.35 },
  { t: 365.0, name: 'ambMarket', dur: 27, gain: 0.3 },
  { t: 366.0, name: 'whoosh', gain: 0.4 }, { t: 366.5, name: 'titleHit', gain: 0.55 },
  { t: 370.0, name: 'horse', dur: 6, gain: 0.3, pan: 0.5 },
  { t: 380.0, name: 'steps', dur: 3, gain: 0.35, surface: 'stone' },
  { t: 383.5, name: 'squelch', gain: 0.35 }, { t: 386.5, name: 'squelch', gain: 0.35 },
  { t: 389.0, name: 'question', gain: 0.4 },
  { t: 392.0, name: 'whoosh', gain: 0.45 },
  { t: 392.3, name: 'tannery', dur: 15, gain: 0.3 },
  { t: 396.0, name: 'slosh', gain: 0.4 }, { t: 400.0, name: 'scrape', gain: 0.4 }, { t: 403.5, name: 'clothRustle', gain: 0.35 },
  { t: 407.0, name: 'murmur', dur: 10, gain: 0.25 },
  { t: 411.0, name: 'coins', gain: 0.55 },
  { t: 417.0, name: 'whoosh', gain: 0.4 },
  { t: 418.0, name: 'cashRegister', gain: 0.6 },
  { t: 419.0, name: 'shimmer', gain: 0.35 },
  { t: 424.4, name: 'whoosh', gain: 0.45 },
  // Lamplighter
  { t: 425.0, name: 'ambEvening', dur: 55, gain: 0.3 },
  { t: 437.0, name: 'steps', dur: 13, gain: 0.3, surface: 'stone' },
  { t: 438.0, name: 'titleHitSoft', gain: 0.5 },
  { t: 452.6, name: 'gasIgnite', gain: 0.5 }, { t: 457.6, name: 'gasIgnite', gain: 0.5 }, { t: 462.4, name: 'gasIgnite', gain: 0.5 },
  { t: 465.0, name: 'gasIgnite', gain: 0.35, pan: -0.4 }, { t: 467.0, name: 'gasIgnite', gain: 0.35, pan: 0.4 }, { t: 469.0, name: 'gasIgnite', gain: 0.35, pan: -0.2 }, { t: 471.0, name: 'gasIgnite', gain: 0.35, pan: 0.2 },
  { t: 474.0, name: 'shimmer', gain: 0.35 },
  { t: 479.0, name: 'whooshSoft', gain: 0.45 },
  // Conclusion
  { t: 480.0, name: 'ambCity', dur: 40, gain: 0.2 },
  { t: 509.0, name: 'whoosh', gain: 0.4 }, { t: 512.3, name: 'whoosh', gain: 0.4 }, { t: 515.6, name: 'whoosh', gain: 0.4 }, { t: 519.0, name: 'whoosh', gain: 0.4 },
  { t: 521.0, name: 'impactSoft', gain: 0.6 },
  // End card
  { t: 525.2, name: 'whooshSoft', gain: 0.45 },
  { t: 525.6, name: 'shimmer', gain: 0.35 },
  { t: 526.0, name: 'pop', gain: 0.45, pan: -0.4 }, { t: 526.25, name: 'pop', gain: 0.45 }, { t: 526.5, name: 'pop', gain: 0.45, pan: 0.4 },
  { t: 527.2, name: 'ding', gain: 0.3 },
];
