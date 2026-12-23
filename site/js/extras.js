// Ready-made moods, the self-running show, the logbook of discoveries and the quiz.
export const TINTS = { none: [1, 1, 1, 0], rose: [1.5, .5, .9, 1], emerald: [.35, 1.4, .75, 1], violet: [.85, .5, 1.7, 1], ice: [.45, 1, 1.5, 1] };
export const LOOKS = ['natural', 'scope', 'infra', 'xray', 'dots', 'silver', 'map'];
export const SKIES = ['milky', 'nebula', 'galaxies', 'cluster', 'empty'];

// Each one starts from the plain settings and keeps the hole
export const PRESETS = {
  film: { temp: 4300, flare: 1.2, grain: .35, glow: 1.5, dop: false, expo: .95 },
  inferno: { temp: 3000, spin: .95, wild: 1.7, glow: 1.8, jet: true, edge: 16 },
  ice: { tint: 'ice', sky: 'galaxies', temp: 9000, glow: 1.3, flare: .7 },
  emerald: { tint: 'emerald', sky: 'nebula', temp: 7000, glow: 1.4 },
  ghost: { disk: false, sky: 'galaxies', stars: 1.4, flares: false },
  school: { guide: true, grid: true, temp: 4600, glow: .5, flares: false, comets: false },
  retro: { look: 'dots', temp: 4600, glow: .4, edge: 15, stars: .3 },
  calm: { wild: .55, temp: 3600, glow: 1.2, speed: .4, sky: 'empty', flares: false, comets: false },
};

// The show that runs by itself: [hole, distance, height, drift, settings, look sideways]
export const SHOW = [
  ['sgr', 17, .09, .05, { ...PRESETS.film }], ['m87', 9, .32, -.06, { jet: true, spin: .9, expo: .8 }], ['ton', 26, .5, .05, { spin: .6, sky: 'nebula', temp: 6400 }], ['cyg', 13, -.12, .07, { jet: true, spin: .95, temp: 11000, expo: .75, sky: 'galaxies' }],
  ['gw', 6.5, .1, .09, { ...PRESETS.ghost, spin: .67 }], ['sgr', 24, 1.25, .04, { wild: 1.6, temp: 3400, glow: 1.6 }], ['phx', 11, .05, -.05, { tint: 'ice', sky: 'galaxies', spin: .5, expo: .8, flare: 1 }], ['m87', 20, .16, .05, { look: 'dots', glow: .4, stars: .3 }],
  ['ton', 14, .2, -.06, { tint: 'violet', sky: 'nebula', spin: .97, expo: .85 }], ['sgr', 6, .24, .06, { temp: 5200, expo: .7, flare: 1 }], ['cyg', 30, .3, .05, { sky: 'cluster', temp: 9000, jet: true, spin: .95 }],
];

export const FINDS = ['feed', 'giant', 'comet', 'clock', 'orbit', 'lost', 'loop', 'off', 'fall', 'dive', 'ride', 'ring', 'tear', 'birth', 'pair', 'worm', 'end', 'tour', 'picture', 'holes', 'photo', 'quiz'];
// Right answers to the statements in i18n.js (quiz), and what to show behind each question
export const QUIZ = [
  [false, { r: 24, el: .3 }], [true, { r: 9, el: .12 }], [false, { r: 13, el: 1.1 }], [true, { r: 3.2, el: .3 }], [false, { r: 30, el: .1 }], [true, { r: 15, el: .1 }], [false, { r: 19, el: .5 }], [true, { r: 11, el: -.2 }],
];
