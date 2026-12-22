// The scripted journeys. Each one moves the camera state S over time and reports what the visitor should read.
// main.js owns starting, ending, captions and the read-outs; the scenes themselves are drawn by the shaders.
import { ease, gamma, seconds } from './physics.js';

// Smooth, never-overshooting curve through [time, value] points
export function curve(keys, t) {
  const n = keys.length;
  if (t <= keys[0][0]) return keys[0][1];
  if (t >= keys[n - 1][0]) return keys[n - 1][1];
  let i = 0;
  while (t > keys[i + 1][0]) i++;
  const slope = j => (keys[j + 1][1] - keys[j][1]) / (keys[j + 1][0] - keys[j][0]);
  const tangent = j => { if (j <= 0 || j >= n - 1) return 0; const a = slope(j - 1), b = slope(j); return a * b <= 0 ? 0 : 2 * a * b / (a + b); };
  const h = keys[i + 1][0] - keys[i][0], x = (t - keys[i][0]) / h, m0 = tangent(i) * h, m1 = tangent(i + 1) * h, x2 = x * x, x3 = x2 * x;
  return (2 * x3 - 3 * x2 + 1) * keys[i][1] + (x3 - 2 * x2 + x) * m0 + (3 * x2 - 2 * x3) * keys[i + 1][1] + (x3 - x2) * m1;
}
const log = keys => keys.map(([t, v]) => [t, Math.log(v)]);

// Two holes of 36 and 29 suns, like the pair heard in 2015. Distances in units of their joined horizon.
export const PAIR = { T: 27, d0: 5.5, end: 9.5, rs: 192 };
function pairAt(t) {
  const { T, d0 } = PAIR, x = Math.max(1 - t / T, .0009), after = Math.max(t - T, 0), d = d0 * x ** .25 * Math.exp(-after * 14);
  return { d, angle: -60 * x ** .625 + after * 13, after, joined: ease(0, .3, after), pitch: after ? 251 * Math.exp(-after * .1) : 351 / d ** 1.5, speed: .5 * Math.sqrt(.5 / d) };
}

export const JOURNEYS = {
  // Hover ever closer to the horizon and look back: the sky shrinks into a small window
  dive: {
    length: 30.5,
    start(J, S) { J.r = Math.max(S.r, 3); J.el = Math.abs(S.el) < .1 ? .1 : S.el; J.home = 0; },
    step(J, S, dt) {
      const d = J.t, a = ease(0, 10.5, d), b = ease(6.4, 13.6, d), c = ease(16, 26, d);
      S.r = 1 + Math.exp(Math.log(J.r - 1) * (1 - a) + Math.log(1.1) * a + b * Math.log(.35 / 1.1) + c * Math.log(.004 / .35));
      S.el = J.el + (Math.sign(J.el) * .3 - J.el) * a; S.az += dt * .06; S.look = Math.PI * b; S.wide = 1 + .35 * Math.min(d / 10, 1);
      S.fade = 1 - ease(24.5, 26.4, d);
      J.home += dt * gamma(S.r, 1);
    },
    rows: ['dist', 'clock', 'tide'],
  },

  // Let go and fall freely, through the horizon and on to the centre. Light is traced inside the horizon too.
  fall: {
    scene: 'kerr', length: 33.5, light: .55,
    start(J, S) { J.r = Math.max(S.r, 5); J.el = Math.abs(S.el) < .12 ? .16 : S.el; J.keys = log([[0, J.r], [7, 4.2], [13.5, 1], [20, .42], [27.5, .06], [33, .012]]); },
    step(J, S, dt) {
      const t = J.t;
      S.r = Math.exp(curve(J.keys, t)); S.fall = ease(0, 6, t); S.az += dt * .03;
      S.el = J.el + (Math.sign(J.el) * .34 - J.el) * ease(0, 9, t);
      S.look = curve([[0, 0], [8.5, 0], [13.5, .85], [19, 1.2], [26, 1.4], [33, 1.5]], t); S.roll = -1.05 * ease(13, 23, t); S.wide = 1 + .6 * ease(3, 12, t);
      S.fade = 1 - ease(31, 33, t);
    },
    // The line to show goes by distance, so it always matches the picture
    line(J, S) { const r = S.r; return J.t < .6 ? -1 : r > 6 ? 0 : r > 2.2 ? 1 : r > 1.02 ? 2 : r > .5 ? 3 : r > .16 ? 4 : r > .035 ? 5 : J.t < 32.4 ? 6 : 7; },
    rows: ['dist', 'left', 'tide'],
  },

  // Fly through a tunnel to another sky, look around, and stay there until the visitor leaves
  worm: {
    scene: 'worm', length: 33, stays: true,
    start(J, S) {
      S.l = S.lT = 13; S.el = S.elT = .1; S.look = S.lookT = 0; S.wide = 1; S.azV = 0; S.fade = 0;
      const a = S.az + .15, at = (az, el) => [Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az)];
      S.planet = [...at(a + .32, .16).map(x => x * 50), 12]; S.sun = at(a - 1.15, .32);
    },
    step(J, S, dt) {
      const t = J.t;
      S.l = S.lT = curve([[0, 13], [6, 7], [11, 2.2], [14.5, -.3], [18, -3.5], [25, -8], [33, -6]], t);
      S.az += dt * .0045; S.look = S.lookT = Math.PI * ease(24, 30, t); S.wide = 1 + .3 * ease(5, 12, t) - .3 * ease(15, 21, t);
      S.fade = ease(0, 1.2, t);
    },
    rows: ['throat', 'side'],
  },

  // Two black holes spiral together. The sky ripples with the waves they send out.
  pair: {
    scene: 'pair', length: PAIR.T + PAIR.end,
    start(J, S) { S.el = S.elT = .5; S.r = S.rT = 24; S.look = S.lookT = 0; S.wide = 1; S.fade = 0; J.p = pairAt(0); },
    step(J, S, dt) {
      const t = J.t, T = PAIR.T;
      J.p = pairAt(t);
      S.r = curve([[0, 24], [9, 15], [T - 2, 11.5], [T + 1.5, 13], [T + 9, 15.5]], t); S.el = curve([[0, .5], [13, .24], [T, .42], [T + 9, .2]], t); S.az += dt * .025;
      S.fade = ease(0, 1.4, t) * (1 - ease(T + PAIR.end - 1.2, T + PAIR.end, t));
    },
    view(J) {
      const { d, angle, joined, after } = J.p, x = Math.cos(angle) * d / 2, z = Math.sin(angle) * d / 2;
      const inner = Math.max(3.9, 1.55 * d) + (2.85 - 3.9) * ease(.4, 6, after);
      return { uPair: [x, z, .5 + .45 * joined, .5 * (1 - joined)], uMerge: [J.t, PAIR.T, 1, 0], uRI: inner };
    },
    temp: 3900, light: .75,
    rows: ['apart', 'pitch', 'pace'],
  },
};

// Values for the read-outs that only journeys use
export const READ = {
  left: (S, O) => seconds(O.hole, 2 / 3 * S.r ** 1.5),
  apart: J => J.p.after > .1 ? 0 : J.p.d * PAIR.rs,
};
