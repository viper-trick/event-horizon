// Camera, picking and real-world numbers. All lengths are in Schwarzschild radii (r_s = 1), c = 1.

export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const nrm = a => { const l = Math.hypot(...a); return a.map(x => x / l); };
export const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export const ease = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };

export const DISK_IN = 3, DISK_OUT = 13.5, ROLL = -.16;
const C_KM = 299792.458;

// rs: horizon radius in km (2.953 km per solar mass)
export const HOLES = {
  earth: { rs: 8.87e-6, temp: 9200, jets: false, spin: 0 },
  cyg: { rs: 62.6, temp: 11000, jets: true, spin: .95 },
  sgr: { rs: 1.27e7, temp: 4600, jets: false, spin: 0 },
  m87: { rs: 1.92e10, temp: 3700, jets: true, spin: .9 },
  ton: { rs: 1.2e11, temp: 6400, jets: false, spin: .6 },
  gaia: { rs: 28.4, temp: 4600, jets: false, spin: 0, bare: true },
  gw: { rs: 183, temp: 4600, jets: false, spin: .67, bare: true },
  phx: { rs: 2.95e11, temp: 5200, jets: true, spin: .5 },
};

export const kmOf = (hole, r) => HOLES[hole].rs * r;
// A span of time given in units of r_s / c, in seconds
export const seconds = (hole, x) => x * HOLES[hole].rs / C_KM;
// Difference in pull between the head and feet of a 2 m person, in g
export const tideG = (hole, r) => 2 * (C_KM * 1000) ** 2 / (r ** 3 * (HOLES[hole].rs * 1000) ** 2) / 9.81;
// Something of a known size to put next to each hole: [name, radius in km, colour]
export const BESIDE = { earth: ['ball', 3.3e-5, [1.5, 1.9, .35]], cyg: ['vesta', 262, [.8, .74, .66]], sgr: ['rigel', 5.4e7, [1.3, 1.8, 3]], m87: ['neptune', 4.5e9, [.4, .8, 1.7]], ton: ['lightday', 2.59e10, [.4, .8, 1.7]], gaia: ['deimos', 6.2, [.95, .8, .66]], gw: ['vesta', 262, [.8, .74, .66]], phx: ['lightday', 2.59e10, [.4, .8, 1.7]] };
// How much faster clocks far away run, compared with someone hovering at r
export const gamma = (r, k) => 1 / Math.sqrt(Math.max(1 - k / r, 1e-4));

export function camera(S, aspect) {
  const ce = Math.cos(S.el), dir = [ce * Math.cos(S.az), Math.sin(S.el), ce * Math.sin(S.az)], pos = dir.map(x => x * S.r);
  const inward = dir.map(x => -x), side = nrm(cross(inward, [0, 1, 0])), c = Math.cos(S.look), s = Math.sin(S.look);
  const F = inward.map((x, i) => x * c + side[i] * s), R = nrm(cross(F, [0, 1, 0])), U = cross(R, F);
  const p = S.pitch || 0;
  if (p) { const cp = Math.cos(p), sp = Math.sin(p); F.forEach((f, i) => { F[i] = f * cp + U[i] * sp; U[i] = U[i] * cp - f * sp; }); }
  const turn = ROLL + (S.roll || 0), a = Math.cos(turn), b = Math.sin(turn);
  const right = R.map((x, i) => x * a + U[i] * b), up = U.map((x, i) => x * a - R[i] * b), tan = .56 * Math.max(1, 1.15 / aspect) * S.wide * (S.lens || 1);
  // shiftX, shiftY slide the picture sideways, so an open panel does not cover the hole
  return { pos, F: F.map((x, i) => x - (right[i] * S.shiftX + up[i] * S.shiftY) * tan), R: right, U: up, tan, straight: F, inward, side };
}

// Follow one ray through the same bent space and return where it meets the disk: [radius, angle] or null.
// x, y are screen coordinates from -1 to 1 (x already multiplied by the aspect ratio).
export function pick(S, C, x, y, from = DISK_IN + .2, to = DISK_OUT - 1) {
  const d = nrm(C.F.map((f, i) => f + C.R[i] * x * C.tan + C.U[i] * y * C.tan));
  let p = C.pos.slice(), r = Math.hypot(...p);
  const n = p.map(q => q / r), nr = dot(d, n), E = Math.sqrt(Math.max(1 - S.k / r, 1e-4));
  let v = d.map((q, i) => q - n[i] * nr + n[i] * nr * E);
  const L = cross(p, v), h = 1.5 * S.k * dot(L, L);
  for (let i = 0; i < 500 && r > 1 && r < 80; i++) {
    const dt = .04 * r / Math.hypot(...v), k = -h / r ** 5;
    v = v.map((q, j) => q + p[j] * k * dt * .5);
    const q = p.map((w, j) => w + v[j] * dt), rq = Math.hypot(...q), kq = -h / rq ** 5;
    v = v.map((w, j) => w + q[j] * kq * dt * .5);
    if (p[1] * q[1] < 0) {
      const t = p[1] / (p[1] - q[1]), X = p[0] + (q[0] - p[0]) * t, Z = p[2] + (q[2] - p[2]) * t, R = Math.hypot(X, Z);
      if (R > from && R < to) return [R, Math.atan2(Z, X)];
    }
    p = q; r = rq;
  }
  return null;
}

// Radius of the shadow on screen, as a fraction of half the screen height (null when it fills the view)
export function shadowSize(r, tan) {
  if (r < 2.2) return null;
  const s = Math.min(1, 2.598 * Math.sqrt(1 - 1 / r) / r);
  return Math.tan(Math.asin(s)) / tan;
}
