// Fallback renderer on the processor: splits every frame between worker threads (see kernel.js).
import { kernel } from './kernel.js';
import { noiseBytes, JITTER } from './noise.js';

// Star map: smooth dust computed small, then stars splatted on top
function starMap() {
  const SW = 2048, SH = 1024, NW = 256, NH = 128, sky = new Uint8Array(SW * SH * 3), clamp = x => x < 0 ? 0 : x > 1 ? 1 : x;
  let q = 11;
  const rnd = () => (q = (q * 48271) % 2147483647) / 2147483647, tb = Float32Array.from({ length: 4096 }, rnd);
  const h = (x, y, z) => tb[(Math.imul(x, 73) ^ Math.imul(y, 1951) ^ Math.imul(z, 3571)) & 4095];
  const e = t => t * t * (3 - 2 * t), l = (p, q, t) => p + (q - p) * t;
  const ns = (x, y, z) => {
    const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), a = e(x - i), b = e(y - j), c = e(z - k);
    return l(l(l(h(i, j, k), h(i + 1, j, k), a), l(h(i, j + 1, k), h(i + 1, j + 1, k), a), b), l(l(h(i, j, k + 1), h(i + 1, j, k + 1), a), l(h(i, j + 1, k + 1), h(i + 1, j + 1, k + 1), a), b), c);
  };
  const fbm = (x, y, z) => { let a = .5, s = 0; for (let i = 0; i < 5; i++) { s += a * ns(x, y, z); x = x * 2.03 + 7.1; y = y * 2.03 + 7.1; z = z * 2.03 + 7.1; a *= .5; } return s; };
  const st = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); }, A = [.458, .814, -.356], F = new Float32Array(NW * NH * 3);
  for (let j = 0; j < NH; j++) for (let i = 0; i < NW; i++) {
    const t = (j + .5) / NH * Math.PI, p = (i + .5) / NW * 2 * Math.PI, x = Math.sin(t) * Math.cos(p), y = Math.cos(t), z = Math.sin(t) * Math.sin(p), d = x * A[0] + y * A[1] + z * A[2], n = fbm(x * 3 + 2, y * 3 + 2, z * 3 + 2), m = fbm(x * 7 + n * 2, y * 7 + n * 2, z * 7 + n * 2);
    const band = Math.exp(-d * d * 14) * (.35 + 1.1 * n) * (1 - .85 * st(.42, .7, m) * Math.exp(-d * d * 60)), u = Math.max(fbm(x * 2.3 + 11, y * 2.3 + 11, z * 2.3 + 11) - .46, 0) ** 1.6 * Math.exp(-d * d * 5), v = Math.max(fbm(x * 2 - 5, y * 2 - 5, z * 2 - 5) - .48, 0) ** 1.6;
    F.set([band * (.03 + .085 * n) + u * .3 + v * .05, band * (.027 + .058 * n) + u * .07 + v * .17, band * (.036 + .032 * n) + u * .13 + v * .26], (j * NW + i) * 3);
  }
  const G = new Float32Array(SW * SH * 3);
  for (let j = 0; j < SH; j++) {
    const b = Math.max(0, Math.min(NH - 1.001, (j + .5) / 8 - .5)), v = b | 0, g = b - v;
    for (let i = 0; i < SW; i++) {
      const a = (i + .5) / 8 - .5 + NW, u = Math.floor(a), f = a - u;
      for (let k = 0; k < 3; k++) { const P = (v * NW + (u & 255)) * 3 + k, Q = (v * NW + (u + 1 & 255)) * 3 + k, n = NW * 3; G[(j * SW + i) * 3 + k] = (F[P] * (1 - f) + F[Q] * f) * (1 - g) + (F[P + n] * (1 - f) + F[Q + n] * f) * g; }
    }
  }
  for (let s = 0; s < 15000; s++) {
    const y = rnd() * 2 - 1, p = rnd() * 2 * Math.PI, c = Math.sqrt(1 - y * y), d = c * Math.cos(p) * A[0] + y * A[1] + c * Math.sin(p) * A[2];
    if (rnd() > .42 + .58 * Math.exp(-d * d * 10)) continue;
    const m = (.2 + rnd() ** 9 * 6) * 1.1, w0 = rnd(), cr = 1 - .38 * w0, cg = .74 + .05 * w0, cb = .5 + .5 * w0, X = p / (2 * Math.PI) * SW, Y = Math.acos(y) / Math.PI * SH, R = 1.5, rx = Math.min(R / Math.max(c, .02), 60);
    for (let j = Math.max(0, Math.ceil(Y - R - .5)); j <= Math.min(SH - 1, Y + R); j++) for (let i = Math.ceil(X - rx - .5); i <= X + rx; i++) { const a = (i + .5 - X) * c, b = j + .5 - Y, w = m * Math.exp(-(a * a + b * b) * 3), o = (j * SW + (i & SW - 1)) * 3; G[o] += w * cr; G[o + 1] += w * cg; G[o + 2] += w * cb; }
  }
  for (let i = 0; i < G.length; i++) sky[i] = Math.sqrt(clamp(G[i] / 4)) * 255;
  return sky;
}

// Blur the 1/8-size light map; the next frame adds it back as glow
function blur(b, w, h, power) {
  const out = new Float32Array(b.length);
  let src = b;
  for (const [r, k] of [[1, .05], [3, .075], [8, .085]]) {
    for (let pass = 0; pass < 2; pass++) for (const [n, m, sn, sm] of [[w, h, 3, w * 3], [h, w, w * 3, 3]]) {
      const d = new Float32Array(b.length), q = 1 / (2 * r + 1);
      for (let l = 0; l < m; l++) for (let k = 0; k < 3; k++) {
        const o = l * sm + k;
        let s = 0;
        for (let i = -r; i <= r; i++) s += src[o + Math.max(0, Math.min(n - 1, i)) * sn];
        for (let i = 0; i < n; i++) { d[o + i * sn] = s * q; s += src[o + Math.min(n - 1, i + r + 1) * sn] - src[o + Math.max(0, i - r) * sn]; }
      }
      src = d;
    }
    for (let i = 0; i < out.length; i++) out[i] += src[i] * k * power;
  }
  return out;
}

export function createCPU(cv) {
  const ctx = cv.getContext('2d', { alpha: false }), lo = document.createElement('canvas'), lx = lo.getContext('2d'), data = { sky: starMap(), noise: noiseBytes() };
  let pool = [], inline = null, glow = null, got = 0, t0 = 0, W = 0, H = 0, scale = .4, fresh = true, jit = 0, busy = true, cost = 0, F = null, sum = 0, num = 0, quality = 'auto', lastKey = '', settled = 0;
  const FIXED = { low: .25, high: .6, ultra: 1 };
  const N = Math.max(1, Math.min(12, (navigator.hardwareConcurrency || 4) - 2));
  const useInline = () => { if (inline) return; pool.forEach(w => w.terminate()); pool = []; inline = kernel(); inline.init(data); F = null; busy = false; };

  function resize() {
    const s = FIXED[quality] || scale;
    W = Math.max(64, Math.round(innerWidth * s / 8) * 8); H = Math.max(48, Math.round(innerHeight * s)); fresh = true;
  }
  function take(m) {
    if (!F) return;
    const { w, h, gw } = F;
    m.mine.forEach((c, i) => { const rows = Math.min(8, h - c * 8); F.img.data.set(m.px.subarray(i * 8 * w * 4, (i * 8 + rows) * w * 4), c * 8 * w * 4); F.bl.set(m.bl.subarray(i * gw * 3, (i + 1) * gw * 3), c * gw * 3); });
    if (++got < F.n) return;
    const first = F.fresh || cv.width !== w || cv.height !== h;
    if (lo.width !== w || lo.height !== h) { lo.width = w; lo.height = h; }
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    lx.putImageData(F.img, 0, 0);
    ctx.globalAlpha = first ? 1 : settled ? 1 / (settled + 2) : .55; ctx.drawImage(lo, 0, 0);
    glow = { w, h, d: blur(F.bl, gw, Math.ceil(h / 8), F.bloom / .045) };
    cost = performance.now() - t0; F = null; busy = false;
  }
  function draw(V) {
    if (busy) return;
    const key = JSON.stringify(V);
    if (key === lastKey && !fresh) { if (++settled > 12) return; } else settled = 0;
    lastKey = key; busy = true; t0 = performance.now(); got = 0; jit = (jit + 1) % JITTER.length;
    const gw = W / 8, n = pool.length || 1;
    F = { w: W, h: H, gw, n, fresh, bloom: V.bloom, img: new ImageData(W, H), bl: new Float32Array(gw * Math.ceil(H / 8) * 3) };
    const m = { ...V, bodies: null, W, H, jx: JITTER[jit][0], jy: JITTER[jit][1], glow: glow && glow.w === W && glow.h === H ? glow.d : null, n };
    fresh = false;
    if (inline) take(inline.frame({ ...m, i: 0 })); else pool.forEach((w, i) => w.postMessage({ ...m, i }));
  }
  // Aim for about 25-30 frames a second
  function pace() {
    if (!cost || quality !== 'auto' || settled) return;
    sum += cost;
    if (++num < 8) return;
    const f = Math.max(.7, Math.min(1.2, Math.sqrt(34 / (sum / num)))), s = Math.max(.16, Math.min(1, scale * f));
    sum = num = 0;
    if (Math.abs(s / scale - 1) > .07) { scale = s; resize(); }
  }

  resize();
  try {
    let up = 0;
    for (let i = 0; i < N; i++) {
      const w = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
      w.onerror = useInline;
      w.onmessage = e => { if (e.data) take(e.data); else if (++up === N) busy = false; };
      w.postMessage(data); pool.push(w);
    }
  } catch { useInline(); }

  return {
    kind: 'cpu', draw, pace, resize, warmUp: () => false, busy: () => busy,
    photo: () => new Promise((ok, no) => cv.toBlob(b => b ? ok(b) : no(new Error('no image')), 'image/png')),
    setQuality(q) { quality = FIXED[q] ? q : 'auto'; resize(); },
    info: () => ({ kind: 'cpu', W, H, scale, quality, cost, workers: pool.length }),
  };
}
