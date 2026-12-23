// Things the visitor can throw: stars that land in the gas, a clock, a probe on its own orbit, and a beam of light.
import { nrm, clamp, DISK_IN } from './physics.js';

const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
// One step of free motion around a non-spinning hole. q = {x, v}. light: follow a light ray instead of an object.
// The shape of the orbit is exact: a = -(M / r^3 + 3 M L^2 / r^5) x, without the first term for light.
export function fallPath(q, h, light = false) {
  const n = Math.max(1, Math.ceil(h / (.05 * Math.max(Math.hypot(...q.x), .6)))), d = h / n;
  const pull = x => { const r2 = dot3(x, x), r = Math.sqrt(r2), c = [q.x[1] * q.v[2] - q.x[2] * q.v[1], q.x[2] * q.v[0] - q.x[0] * q.v[2], q.x[0] * q.v[1] - q.x[1] * q.v[0]], L2 = dot3(c, c); return -((light ? 0 : .5 / (r2 * r)) + 1.5 * L2 / (r2 * r2 * r)); };
  for (let i = 0; i < n; i++) {
    let a = pull(q.x);
    q.v = q.v.map((v, j) => v + q.x[j] * a * d / 2);
    q.x = q.x.map((x, j) => x + q.v[j] * d);
    a = pull(q.x);
    q.v = q.v.map((v, j) => v + q.x[j] * a * d / 2);
    if (light) { const s = Math.hypot(...q.v); q.v = q.v.map(v => v / s); }
  }
}

export const TOOLS = ['star', 'giant', 'comet', 'handful', 'clock', 'probe', 'light'];
// kind of splash, size, colour in flight
const THROWN = { star: [0, 1, [5, 3.6, 2.1]], giant: [1, 1.9, [2.4, 3.6, 7]], comet: [2, .75, [1.2, 3.8, 3.4]], handful: [0, .55, [4.6, 3.3, 2]] };

// events(name, detail): 'land', 'tick', 'frozen', 'lap', 'lost', 'away', 'lightAway', 'lightLost'
export function createToys(S, events) {
  let flights = [], clocks = [], probes = [], beams = [], plan = null;

  function toss(tool, C, r, a, size = 1) {
    if (tool === 'handful') { for (let i = 0; i < 6; i++) one('handful', C, clamp(r + (Math.random() - .5) * 3.4, DISK_IN + .4, 12), a + (Math.random() - .5) * 1.3, size, i * .11); return; }
    one(THROWN[tool] ? tool : 'star', C, r, a, size, 0);
  }
  function one(tool, C, r, a, size, wait) {
    const to = [r * Math.cos(a), 0, r * Math.sin(a)], reach = Math.min(3, S.r * .2);
    const from = C.pos.map((x, i) => x + C.F[i] * reach - C.U[i] * reach * .45);
    let via = from.map((x, i) => (x + to[i]) / 2);
    via[1] += Math.sign(S.el || 1) * 2.5;
    // Keep the path clear of the hole itself
    const l = Math.hypot(...via);
    if (l < 7) via = via.map(x => x * 7 / l);
    flights.push({ tool, from, via, to, r, a, size, s: -wait });
    if (flights.length > 7) land(flights.shift());
  }
  function land(f) { const [kind, size] = THROWN[f.tool]; events('land', { r: f.r, a: f.a, kind, size: clamp(size * f.size, .3, 4), tool: f.tool }); }

  function dropClock(C) {
    const side = Math.random() < .5 ? 1 : -1, n = nrm(C.pos.map((x, i) => x / S.r + C.R[i] * side * .75 + C.U[i] * .28));
    clocks = [{ n, r: Math.min(S.r * .62, 11), beat: 0, age: 0, told: false }];
  }
  // start and end are points in the plane of the disk
  function aim(tool, a, b) {
    if (!a || !b) { plan = null; return; }
    const d = b.map((x, i) => x - a[i]), l = Math.hypot(...d);
    plan = l < .15 ? null : { tool, x: a, v: d.map(x => x / l * (tool === 'light' ? 1 : Math.min(l * .075, .8))) };
  }
  function launch() {
    if (!plan) return false;
    const q = { x: plan.x.slice(), v: plan.v.slice(), tail: [], turned: 0, laps: 0, age: 0, low: 99, last: Math.atan2(plan.x[2], plan.x[0]) };
    if (plan.tool === 'light') { beams = [q]; q.path = [q.x.slice()]; } else { probes.push(q); if (probes.length > 2) probes.shift(); }
    plan = null; return true;
  }

  function step(dt) {
    for (const f of flights) f.s += dt / 1.5;
    flights = flights.filter(f => { if (f.s < 1) return true; land(f); return false; });
    clocks = clocks.filter(c => {
      const g = Math.max(1 - 1 / c.r, 0); c.age += dt;
      c.r -= g * Math.sqrt(1 / c.r) * dt * 1.9; c.r = Math.max(c.r, 1.0005);
      const before = Math.floor(c.beat); c.beat += dt * 2.2 * Math.max(g, 0) ** .75; c.glow = Math.exp(-(c.beat % 1) * 3.2); c.g = g;
      if (Math.floor(c.beat) > before) events('tick', { pitch: Math.sqrt(g), n: Math.floor(c.beat) });
      if (g < .06 && !c.told) { c.told = true; events('frozen', { n: Math.floor(c.beat) }); }
      return c.age < 34;
    });
    const move = (q, h, light) => {
      fallPath(q, h, light);
      const r = Math.hypot(...q.x), a = Math.atan2(q.x[2], q.x[0]); let d = a - q.last; d -= Math.round(d / (2 * Math.PI)) * 2 * Math.PI; q.last = a; q.turned += d; q.low = Math.min(q.low, r); q.age += dt; q.r = r;
      const laps = Math.floor(Math.abs(q.turned) / (2 * Math.PI)); if (laps > q.laps) { q.laps = laps; events('lap', { laps, light, low: q.low }); }
      return r;
    };
    probes = probes.filter(q => {
      if (q.gone) return (q.gone -= dt) > 0;
      const r = move(q, dt * 3.6, false);
      q.tail.unshift(q.x.slice()); if (q.tail.length > 90) q.tail.pop();
      if (r < 1.03) { q.gone = 1.4; events('lost', q); } else if (r > 44) { events('away', q); return false; } else if (q.age > 150) return false;
      return true;
    });
    beams = beams.filter(q => {
      if (!q.done) { const r = move(q, dt * 5.5, true); q.path.push(q.x.slice()); if (q.path.length > 600) q.path.shift(); if (r < 1.02) { q.done = 5; events('lightLost', q); } else if (r > 40) { q.done = 5; events('lightAway', q); } }
      else q.done -= dt;
      return !(q.done <= 0) && q.age < 40;
    });
  }

  // Everything as glowing bodies for the renderer: [x, y, z, radius, r, g, b, kind]
  function bodies(room) {
    const out = [];
    for (const f of flights) {
      const col = THROWN[f.tool][2], many = f.tool === 'handful', n = many ? 2 : f.tool === 'comet' ? 7 : 5;
      for (let i = 0; i < n; i++) {
        const s = f.s - i * (f.tool === 'comet' ? .05 : .035) * (1 + f.s);
        if (s < 0) continue;
        const q = s * s * (1.6 - .6 * s), a = (1 - q) ** 2, b = 2 * q * (1 - q), c = q * q, dim = i ? .5 / i : 1, big = Math.sqrt(THROWN[f.tool][1] * f.size), near = Math.min(1, .3 + s * 2.2);
        out.push([...f.from.map((x, j) => x * a + f.via[j] * b + f.to[j] * c), (.25 - .025 * i) * (1 - .3 * q) * big * near, ...col.map(x => x * dim * near), 2]);
      }
    }
    for (const c of clocks) { const w = Math.sqrt(c.g), b = w ** 2.2 * (.5 + 4.5 * c.glow), red = 1 - w; out.push([...c.n.map(x => x * c.r), .17 + .1 * w, b * (1 + red * 1.5), b * w * .95, b * w * w * .8, 2]); }
    for (const q of probes) { const d = q.gone ? q.gone / 1.4 : 1; out.push([...q.x, .2, 1 * d, 3.4 * d, 2.3 * d, 2]); for (let i = 1; i < 11; i++) { const p = q.tail[i * 8]; if (p) out.push([...p, .13, .28 * d * (1 - i / 11), 1.1 * d * (1 - i / 11), .8 * d * (1 - i / 11), 2]); } }
    for (const q of beams) { const n = 22, d = q.done ? q.done / 5 : 1; for (let i = 0; i < n; i++) { const p = q.path[Math.floor(i / (n - 1) * (q.path.length - 1))]; if (p) out.push([...p, .11 + .12 * (i === n - 1), .9 * d, 3 * d, .7 * d, 2]); } }
    if (plan) {
      const q = { x: plan.x.slice(), v: plan.v.slice() }, light = plan.tool === 'light', c = light ? [.5, 1.7, .4] : [.25, 1.3, 1];
      for (let i = 0; i < 18; i++) { out.push([...q.x, i ? .09 : .2, ...c.map(x => x * (1 - i / 22)), 2]); fallPath(q, light ? .8 : 1.7, light); if (Math.hypot(...q.x) < 1.05) break; }
    }
    return out.slice(0, room);
  }
  const clear = () => { flights = []; clocks = []; probes = []; beams = []; plan = null; };
  return { toss, dropClock, aim, launch, step, bodies, clear, busy: () => flights.length + clocks.length + probes.length + beams.length > 0 || !!plan, state: () => ({ flights, clocks, probes, beams, plan }) };
}
