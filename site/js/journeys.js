// The scripted journeys. Each one moves the camera state S over time and reports what the visitor should read.
// main.js owns starting, ending, captions and the read-outs; the scenes themselves are drawn by the shaders.
import { ease, gamma, seconds, nrm } from './physics.js';
import { fallPath } from './toys.js';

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

  // Come down to the disk and circle the hole together with the gas
  ride: {
    scene: 'kerr', length: 33, light: .8,
    start(J, S) { J.r = Math.max(S.r, 8); J.el = Math.abs(S.el) < .1 ? .13 : Math.abs(S.el); },
    step(J, S, dt) {
      const t = J.t, on = ease(5, 11, t) * (1 - ease(27, 31, t));
      S.r = curve([[0, J.r], [9, 5.6], [17, 4.3], [25, 4.6], [33, 13]], t);
      S.el = curve([[0, J.el], [9, .11], [17, .055], [25, .09], [33, .3]], t);
      S.turn = on; S.az += dt * (.02 + on * 3.2 * Math.sqrt(.5 / S.r ** 3));
      S.look = curve([[0, 0], [5, 0], [11, -1.12], [17, -1.3], [21, -.75], [26, -1.2], [31, 0], [33, 0]], t);
      S.wide = 1 + .35 * ease(4, 11, t) * (1 - ease(28, 33, t)); S.roll = .2 * on; S.fade = ease(0, .5, t) * (1 - ease(32, 33, t));
    },
    rows: ['dist', 'speedNow', 'clock'],
  },

  // The radius where light itself moves in a circle. Lamps placed along it line up straight ahead.
  ring: {
    scene: 'hole', length: 31,
    start(J, S) { J.r = Math.max(S.r, 4); J.el = S.el; },
    step(J, S, dt) {
      const t = J.t;
      S.r = 1.5 + (J.r - 1.5) * (1 - ease(0, 10, t)) ** 1.6 + 6 * ease(26, 31, t);
      S.el = J.el * (1 - ease(1, 9, t)); S.az += dt * .05 * (1 - ease(6, 10, t)); S.look = -Math.PI / 2 * ease(5, 11, t) + .5 * Math.sin(Math.max(t - 17, 0) * .5) * ease(17, 19, t) * (1 - ease(23, 25, t));
      S.wide = 1 + .5 * ease(4, 11, t); S.fade = 1 - ease(30, 31, t);
    },
    view(J, S) {
      const on = ease(9, 13, J.t), out = [];
      // On this sphere light follows great circles, so each lamp is placed at the height where it is seen in one column
      for (let i = 0; i < 11; i++) { const p = .38 + i * .23, h = Math.atan(Math.sin(p) * Math.tan((i - 4.5) * .085)), a = S.az + p, y = 1.5 * Math.sin(h), R = 1.5 * Math.cos(h), c = i % 2 ? [3, 1.7, .6] : [.7, 1.7, 3.2]; out.push([R * Math.cos(a), y, R * Math.sin(a), .012 + .024 * Math.sin(p), ...c.map(x => x * on * 2.2), 2]); }
      return { disk: 1 - .85 * ease(6, 11, J.t), bodies: out };
    },
    rows: ['dist', 'clock'],
  },

  // A giant star burns out, collapses and explodes, and leaves a hole behind
  birth: {
    scene: 'hole', length: 35,
    start(J, S) { S.r = 27; S.el = .32; S.look = 0; S.wide = 1; S.fade = 0; J.rays = Array.from({ length: 20 }, (_, i) => { const y = 1 - 2 * (i + .5) / 20, a = i * 2.4, c = Math.sqrt(1 - y * y); return [c * Math.cos(a), y, c * Math.sin(a), .8 + (i * 7 % 5) * .11]; }); },
    step(J, S, dt) {
      const t = J.t;
      S.r = curve([[0, 27], [9, 19], [14, 21], [18, 30], [27, 18], [35, 14]], t); S.el = curve([[0, .32], [14, .1], [35, .15]], t); S.az += dt * .05;
      S.k = ease(13.4, 14.2, t); S.fade = ease(0, 1.5, t) * (1 - ease(34, 35, t));
    },
    view(J) {
      const t = J.t, old = ease(5, 12, t), size = (4.6 + 1.7 * old + .12 * Math.sin(t * 5) * old) * (1 - ease(13, 13.9, t)), out = [], e = t - 13.9;
      if (size > .3) { const h = 1.1 + 2.5 * ease(13, 13.8, t); out.push([0, 0, 0, size, ...[[.75, 1.5], [1, .62], [1.7, .22]].map(([a, b]) => (a + (b - a) * old) * h), 1]); }
      if (e > -.25) {
        const x = Math.max(e, 0), f = Math.exp(-x * 1.25) * ease(-.25, .1, e);
        out.push([0, 0, 0, 1 + 7 * x ** .7, 8 * f, 7 * f, 8.5 * f, 3]);
        for (const [a, b, c, v] of J.rays) { const d = 13 * v * (1 - Math.exp(-x * .42)) + v * x * .5, g = 1.5 * Math.exp(-x * .33) * ease(0, .5, x); out.push([a * d, b * d, c * d, .7 + d * .17, g * 1.7, g * (.45 + .3 * v), g * (1.75 - v), 3]); }
      }
      return { disk: ease(18, 27, t), gain: 1 + 5 * Math.exp(-(((t - 13.95) / .35) ** 2)), bodies: out, jet: ease(20, 22, t) * (1 - ease(27, 30, t)), wild: 1 + .8 * (1 - ease(20, 31, t)) };
    },
    rows: ['stage', 'core'],
  },

  // A star comes too close, is pulled into a thread, and becomes the disk
  tear: {
    scene: 'hole', length: 34,
    start(J, S) {
      S.r = 25; S.el = .55; S.look = 0; S.wide = 1; S.fade = 0; J.az = S.az;
      const p = S.az + 2.5, at = [22 * Math.cos(p), 0, 22 * Math.sin(p)], n = nrm(at), side = [-n[2], 0, n[0]];
      const v = .213, d = .51; J.head = { x: at, v: n.map((q, i) => -q * v * Math.sqrt(1 - d * d) + side[i] * v * d) }; J.bits = null; J.near = null;
    },
    step(J, S, dt) {
      const t = J.t;
      S.r = curve([[0, 25], [10, 17], [17, 15], [34, 19]], t); S.el = curve([[0, .5], [10, .62], [20, .5], [34, .16]], t); S.az += dt * .03; S.fade = ease(0, 1.4, t) * (1 - ease(33, 34, t));
      const h = dt * 7.2;
      if (!J.bits) {
        fallPath(J.head, h);
        if (Math.hypot(...J.head.x) < 8.5) J.bits = Array.from({ length: 24 }, (_, i) => { const q = (i - 11.5) / 11.5, n = nrm(J.head.x); return { x: J.head.x.map((x, j) => x + n[j] * q * .85), v: J.head.v.map(x => x * (1 - q * .012)), q }; });
      } else for (const b of J.bits) if (!b.gone) { fallPath(b, h); const r = Math.hypot(...b.x); if (r < 1.2 || r > 46) b.gone = true; }
    },
    view(J) {
      const t = J.t, out = [];
      if (!J.bits) out.push([...J.head.x, .85, 3.4, 2.5, 1.2, 1]);
      else J.bits.forEach((b, i) => {
        if (b.gone) return;
        const next = J.bits[i + 1] || J.bits[i - 1], gap = next.gone ? .8 : Math.hypot(...b.x.map((x, j) => x - next.x[j])), R = Math.min(Math.max(.62 * gap, .3), 1.5), f = 2.6 * Math.min(1, .5 / R) * (1 - ease(20, 27, t));
        if (f > .01) out.push([...b.x, R, 1.5 * f, 1.02 * f, .52 * f, 2]);
      });
      return { disk: ease(15, 25, t), wild: 1.9 - .8 * ease(20, 32, t), bodies: out, gain: 1 + .8 * ease(16, 19, t) * (1 - ease(21, 27, t)) };
    },
    rows: ['starAt', 'pull'],
  },

  // The far future: the disk drains, the stars go out, and at last even the hole is gone
  end: {
    scene: 'hole', length: 39,
    start(J, S) { J.r = Math.max(S.r, 12); J.el = S.el; },
    step(J, S, dt) {
      const t = J.t;
      S.r = curve([[0, J.r], [8, 11], [21, 8], [24, 8.5], [30, 40], [33.2, 700]], t); S.k = t > 33.4 ? 0 : 1; S.el = curve([[0, J.el], [10, .1]], t); S.az += dt * .025; S.fade = 1 - ease(38, 39, t);
    },
    view(J) {
      const t = J.t, f = ease(20, 24, t) * (1 - ease(33.2, 33.4, t)), late = ease(28, 33, t), boom = Math.exp(-(((t - 33.4) / .28) ** 2)) + .25 * Math.exp(-Math.max(t - 33.4, 0) * 1.1) * (t > 33.4), g = .06 + 1.6 * late * late, R = 1.7 + 11 * late;
      return { disk: 1 - ease(1, 9, t), jet: 0, stars: (1 - ease(8, 20, t)) * (1 - .4 * ease(5, 9, t)) + .9 * ease(35.4, 38, t), gain: 1 + 40 * boom, bodies: f > .002 || boom > .002 ? [[0, 0, 0, R * (1 + 6 * boom), (g * f + boom) * .8, (g * f + boom) * .95, (g * f + boom) * 1.5, 3]] : [] };
    },
    rows: ['year', 'starsLeft'],
  },
};

// Values for the read-outs that only journeys use
export const READ = {
  left: (S, O) => seconds(O.hole, 2 / 3 * S.r ** 1.5),
  // log10 of the year in the far future, by the usual estimates: stars end near 14, a hole of this size near 87
  year: J => curve([[0, 10.1], [8, 12], [20, 14], [24, 40], [33.4, 87], [40, 87.1]], J.t),
  apart: J => J.p.after > .1 ? 0 : J.p.d * PAIR.rs,
};
