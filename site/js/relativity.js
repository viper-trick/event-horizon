// Spinning black holes and free fall: the Kerr metric in Kerr-Schild coordinates, g = flat + f l l.
// Units: horizon radius of the non-spinning hole = 1, so the mass M is 1/2. The spin axis is y.
import { dot, nrm, DISK_OUT } from './physics.js';

const M = .5;
// Innermost stable orbit for a spin from 0 to 1 (Bardeen, Press and Teukolsky 1972)
export function innerEdge(spin) {
  const s2 = spin * spin, z1 = 1 + Math.cbrt(1 - s2) * (Math.cbrt(1 + spin) + Math.cbrt(1 - spin)), z2 = Math.sqrt(3 * s2 + z1 * z1);
  return M * (3 + z2 - Math.sqrt((3 - z1) * (3 + z1 + 2 * z2)));
}
export const horizon = spin => M * (1 + Math.sqrt(1 - spin * spin));
// Orbits per unit time become slower with spin at the same radius
export const orbitTime = (r, spin) => 2 * Math.PI * (r ** 1.5 + spin * M * Math.sqrt(M)) / Math.sqrt(M);

// f and the null vector l at a point
function shape(p, a, k) {
  const a2 = a * a, R2 = dot(p, p) - a2, r2 = Math.max(.5 * (R2 + Math.sqrt(R2 * R2 + 4 * a2 * p[1] * p[1])), 1e-9), r = Math.sqrt(r2), A = r2 + a2;
  return { r, f: k * r * r2 / (r2 * r2 + a2 * p[1] * p[1]), l: [(r * p[0] + a * p[2]) / A, p[1] / r, (r * p[2] - a * p[0]) / A, 1] };
}

// The observer's four axes (forward, right, up and time) as vectors with lowered index [x, y, z, t].
// fall: 0 hovers in place, 1 falls freely as if dropped from far away. turn: 0 hovers, 1 circles with the gas.
export function frame(C, look, spin, k, fall, turn = 0) {
  const { f, l } = shape(C.pos, spin * M, k);
  const lower = v => { const s = f * (v[0] * l[0] + v[1] * l[1] + v[2] * l[2] + v[3]); return [v[0] + s * l[0], v[1] + s * l[1], v[2] + s * l[2], -v[3] + s]; };
  const inner = (v, w) => { const q = lower(v); return q[0] * w[0] + q[1] * w[1] + q[2] * w[2] + q[3] * w[3]; };
  let u;
  if (turn > 0) {
    const R = Math.hypot(...C.pos), w = turn * Math.sqrt(M) / (R ** 1.5 + spin * M * Math.sqrt(M)), x = [-C.pos[2] * w, 0, C.pos[0] * w, 1], s = x[0] * l[0] + x[2] * l[2] + 1;
    const T = 1 / Math.sqrt(Math.max(1 - x[0] * x[0] - x[2] * x[2] - f * s * s, 1e-3));
    u = x.map(q => q * T);
  } else if (fall > 0) {
    const E2 = 1 - f * (1 - fall * fall), ur = fall * Math.sqrt(f), n = nrm(C.pos);
    u = [...n.map(x => -x * ur), (E2 * (1 + f) + f * f) / (Math.sqrt(Math.max(E2, 0)) + f * ur)];
  } else u = [0, 0, 0, 1 / Math.sqrt(Math.max(1 - f, 1e-4))];
  const axes = [];
  for (const seed of [look.F, look.R, look.U]) {
    let e = [...seed, 0];
    const along = inner(e, u);
    e = e.map((x, i) => x + along * u[i]);
    for (const q of axes) { const s = inner(e, q); e = e.map((x, i) => x - s * q[i]); }
    const size = Math.sqrt(Math.max(inner(e, e), 1e-12));
    axes.push(e.map(x => x / size));
  }
  return { uE0: lower(u), uEF: lower(axes[0]), uER: lower(axes[1]), uEU: lower(axes[2]) };
}

// Where a ray meets the disk around a spinning hole: [radius, angle] or null (x, y as in physics.pick)
export function pickSpin(pos, ax, spin, k, inner, x, y) {
  const a = spin * M, d = nrm([1, x, y]), k4 = ax.uE0.map((v, i) => v - ax.uEF[i] * d[0] - ax.uER[i] * d[1] - ax.uEU[i] * d[2]), kt = k4[3];
  const H = (p, q) => { const { f, l } = shape(p, a, k), s = dot(l, q) - kt; return .5 * (dot(q, q) - f * s * s); };
  const rate = (p, q) => {
    const { f, l, r } = shape(p, a, k), s = dot(l, q) - kt, e = 1e-4 * r;
    const g = [0, 1, 2].map(i => { const u = p.slice(), w = p.slice(); u[i] += e; w[i] -= e; return -(H(u, q) - H(w, q)) / (2 * e); });
    return [q.map((v, i) => v - f * s * l[i]), g, r, s];
  };
  let p = pos.slice(), q = k4.slice(0, 3);
  for (let i = 0; i < 300; i++) {
    const [v, g, r, s] = rate(p, q);
    if (Math.abs(s) > 150 * Math.abs(kt) || (r > 45 && dot(p, v) < 0)) return null;
    const h = -.06 * r / Math.hypot(...v), [v2, g2] = rate(p.map((z, j) => z + v[j] * h / 2), q.map((z, j) => z + g[j] * h / 2));
    const n = p.map((z, j) => z + v2[j] * h);
    q = q.map((z, j) => z + g2[j] * h);
    if (p[1] * n[1] < 0) {
      const t = p[1] / (p[1] - n[1]), X = p[0] + (n[0] - p[0]) * t, Z = p[2] + (n[2] - p[2]) * t, R = Math.sqrt(Math.max(X * X + Z * Z - a * a, 0));
      if (R > inner + .2 && R < DISK_OUT - 1) return [R, Math.atan2(Z, X)];
    }
    p = n;
  }
  return null;
}
