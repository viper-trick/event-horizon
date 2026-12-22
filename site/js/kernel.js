// Processor renderer, used when the browser has no WebGL2. Runs in a pool of workers (worker.js).
// Light paths around the hole are planar and depend only on the angle to the hole, so each
// frame integrates ~700 of them once (u'' = -u + 1.5 K u^2, u = 1/r) and every pixel looks its own up.
export function kernel() {
  const PI = Math.PI, NS = 360, NP = 200, DP = PI / 56, PM = (NP - 1) * DP, RI = 3, RO = 13.5;
  const U = new Float64Array(NS * 2 * NP), END = new Float64Array(NS * 2);
  let tr = -1, tk = -1, psc = 0, sky, noise;
  const SW = 2048, SH = 1024;
  const dec = new Float32Array(256);
  for (let i = 0; i < 256; i++) dec[i] = (i / 255) ** 2 * 4;
  const tone = new Float32Array(2049);
  for (let i = 0; i <= 2048; i++) {
    const c = Math.min(i / 2048 / (1.0001 - i / 2048), 60), t = c * (2.51 * c + .03) / (c * (2.43 * c + .59) + .14);
    tone[i] = 255 * Math.pow(Math.min(1, Math.max(0, t)), 1 / 2.2);
  }
  // Colour of glowing gas by temperature
  const pl = new Float32Array(1024 * 3);
  for (let i = 0; i < 1024; i++) {
    const T = 600 * Math.pow(200, i / 1023), b = [.62, .54, .455].map(l => 1 / (l ** 5 * (Math.exp(Math.min(14388 / (l * T), 60)) - 1))), m = Math.max(...b);
    b.forEach((x, j) => pl[i * 3 + j] = x / m);
  }
  const pI = T => Math.max(0, Math.min(1023, Math.log(T / 600) * (1023 / Math.log(200)) | 0)) * 3;
  const fA = new Float32Array(1025), fB = new Float32Array(1025);
  for (let i = 0; i <= 1024; i++) {
    const x = RI / (RI + (RO - RI) * i / 1024), f = x * x * x * Math.max(1 - Math.sqrt(x), 0) / .0567;
    fA[i] = f ** .62; fB[i] = (f + 1e-4) ** .25;
  }
  const ss = (a, b, x) => { x = (x - a) / (b - a); x = x < 0 ? 0 : x > 1 ? 1 : x; return x * x * (3 - 2 * x); };

  function table(r0, K) {
    if (tr === r0 && tk === K) return;
    tr = r0; tk = K;
    const E = Math.sqrt(Math.max(1 - K / r0, 1e-4)), rp = Math.max(1.5 * K, 1), bc = rp / Math.sqrt(1 - K / rp || 1e-9), a = Math.asin(Math.min(1, bc * E / r0));
    psc = r0 >= rp ? a : PI - a;
    const u0 = 1 / r0, q = 1.5 * K, h = DP;
    for (let row = 0; row < NS * 2; row++) {
      const out = row >= NS, s = ((row % NS) + .15) / (NS - .85), c = s * s * s, ps = Math.min(PI - 1e-5, Math.max(1e-5, out ? psc + c * (PI - psc) : psc - c * psc));
      let u = u0, w = u0 * E * Math.cos(ps) / Math.sin(ps), done = false;
      const o = row * NP;
      U[o] = u; END[row] = PM;
      for (let j = 1; j < NP; j++) {
        if (done) { u += w * DP; U[o + j] = u; continue; }
        const k1 = -u + q * u * u, w2 = w + k1 * h / 2, u2 = u + w * h / 2, k2 = -u2 + q * u2 * u2, w3 = w + k2 * h / 2, u3 = u + w2 * h / 2, k3 = -u3 + q * u3 * u3, w4 = w + k3 * h, u4 = u + w3 * h, k4 = -u4 + q * u4 * u4;
        const un = u + (w + 2 * w2 + 2 * w3 + w4) * h / 6, wn = w + (k1 + 2 * k2 + 2 * k3 + k4) * h / 6;
        if (out ? un <= 0 : un >= 1) { const e = out ? 0 : 1; END[row] = (j - 1 + (u - e) / (u - un)) * DP; w = (un - u) / DP; done = true; } else w = wn;
        u = un; U[o + j] = u;
      }
    }
  }
  function nz(x, y) {
    x = x * 256 - .5; y = y * 256 - .5;
    let i = Math.floor(x), j = Math.floor(y);
    const a = x - i, b = y - j, i1 = i + 1 & 255, j1 = (j + 1 & 255) << 8;
    i &= 255; j = (j & 255) << 8;
    return ((noise[j + i] * (1 - a) + noise[j + i1] * a) * (1 - b) + (noise[j1 + i] * (1 - a) + noise[j1 + i1] * a) * b) / 255;
  }
  const streak = (r, a) => { const u = a / 6.2831853; return nz(u * 2, r * .11) * .45 + nz(u * 4 + .3, r * .31) * .3 + nz(u * 9, r * .83) * .17 + nz(u * 20, r * 2.1) * .08; };
  let sr = 0, sg = 0, sb = 0;
  function skyAt(x, y, z) {
    let a = (Math.atan2(z, x) / (2 * PI) + 1) * SW - .5, b = Math.acos(y < -1 ? -1 : y > 1 ? 1 : y) / PI * SH - .5;
    if (b < 0) b = 0;
    if (b > SH - 1.001) b = SH - 1.001;
    const i = Math.floor(a), j = b | 0, f = a - i, g = b - j, m = SW - 1, p = (j * SW + (i & m)) * 3, q = (j * SW + (i + 1 & m)) * 3, n = SW * 3, A = (1 - f) * (1 - g), B = f * (1 - g), D = (1 - f) * g, F = f * g;
    sr = dec[sky[p]] * A + dec[sky[q]] * B + dec[sky[p + n]] * D + dec[sky[q + n]] * F;
    sg = dec[sky[p + 1]] * A + dec[sky[q + 1]] * B + dec[sky[p + n + 1]] * D + dec[sky[q + n + 1]] * F;
    sb = dec[sky[p + 2]] * A + dec[sky[q + 2]] * B + dec[sky[p + n + 2]] * D + dec[sky[q + n + 2]] * F;
  }
  const line = (x, w) => { x -= .5; x = Math.abs(x - Math.floor(x) - .5); return 1 - ss(w * .4, w, x); };

  function frame(m) {
    const { W, H, pos, F, R, U: Up, tan, t: T, k: K, temp, gain, spots, jx, jy, glow, fade, dop, disk, grid, i: me, n: N } = m, CH = 8, GW = W / 8, GH = Math.ceil(H / 8);
    const r0 = Math.hypot(...pos), E = Math.sqrt(Math.max(1 - K / r0, 1e-4)), nx = pos[0] / r0, ny = pos[1] / r0, nz_ = pos[2] / r0;
    table(r0, K);
    const mine = [];
    for (let c = me; c < GH; c += N) mine.push(c);
    const px = new Uint8ClampedArray(mine.length * CH * W * 4), bl = new Float32Array(mine.length * GW * 3);
    const P = 70, ph = T % P, ph2 = (T + 35) % P, mixK = Math.abs(ph / P * 2 - 1), sg0 = Math.min(1 / (E * E * E), 300) * gain * (1 - .6 * grid), bs = Math.max(0, Math.min(1, 1 / E - 1));
    const skR = sg0 * (1 - .2 * bs), skG = sg0 * (1 - .08 * bs), skB = sg0 * (1 + .25 * bs), live = spots.filter(s => T - s[2] < 150 && T >= s[2]);
    const Kf = 1.5 * K, block = Math.min(disk * 1.5, 1);
    for (let ci = 0; ci < mine.length; ci++) for (let yy = 0; yy < CH; yy++) {
      const y = mine[ci] * CH + yy;
      if (y >= H) break;
      const sy = (H - 2 * (y + .5 + jy)) / H * tan, gy = Math.max(0, Math.min(GH - 1.001, (y + .5) / 8 - .5)), gj = gy | 0, gf = gy - gj, vy = (y / H - .5) ** 2;
      for (let x = 0; x < W; x++) {
        const sx = (2 * (x + .5 + jx) - W) / H * tan;
        let dx = F[0] + R[0] * sx + Up[0] * sy, dy = F[1] + R[1] * sx + Up[1] * sy, dz = F[2] + R[2] * sx + Up[2] * sy;
        const il = 1 / Math.sqrt(dx * dx + dy * dy + dz * dz);
        dx *= il; dy *= il; dz *= il;
        const nr = dx * nx + dy * ny + dz * nz_, nt = Math.sqrt(Math.max(1 - nr * nr, 1e-12)), ps = Math.acos(nr < -1 ? 1 : nr > 1 ? -1 : -nr);
        const ex = (dx - nx * nr) / nt, ey = (dy - ny * nr) / nt, ez = (dz - nz_ * nr) / nt, out = ps > psc;
        let s = Math.cbrt(out ? (ps - psc) / (PI - psc) : (psc - ps) / psc) * (NS - .85) - .15;
        s = s < 0 ? 0 : s > NS - 1.001 ? NS - 1.001 : s;
        const si = s | 0, sf = s - si, row = (out ? NS : 0) + si, o1 = row * NP, o2 = o1 + NP, end = END[row] * (1 - sf) + END[row + 1] * sf;
        let r = 0, g = 0, b = 0, tra = 1, sign = 1, f0 = Math.atan2(-ny, ey);
        if (f0 < 0) f0 += PI;
        if (f0 >= PI) f0 -= PI;
        const c0 = Math.cos(f0), s0 = Math.sin(f0);
        // Every half turn the path crosses the plane of the disk
        if (disk > 0) for (let f = f0; f < end && f < PM - DP; f += PI, sign = -sign) {
          const j = f / DP, i = j | 0, qq = j - i, u = (U[o1 + i] * (1 - qq) + U[o1 + i + 1] * qq) * (1 - sf) + (U[o2 + i] * (1 - qq) + U[o2 + i + 1] * qq) * sf;
          if (u <= 0) continue;
          const rr = 1 / u, X = rr * sign * (nx * c0 + ex * s0), Z = rr * sign * (nz_ * c0 + ez * s0);
          if (!(rr > RI && rr < RO)) continue;
          const an = Math.atan2(Z, X), w = Math.sqrt(.5 / (rr * rr * rr));
          let n = mixK > .98 ? streak(rr + 3.7, an - w * (ph2 - 35)) : mixK < .02 ? streak(rr, an - w * (ph - 35)) : streak(rr, an - w * (ph - 35)) * (1 - mixK) + streak(rr + 3.7, an - w * (ph2 - 35)) * mixK;
          n = ss(.28, .74, n);
          const li = (rr - RI) / (RO - RI) * 1024 | 0, Ly = r0 * nt * (nz_ * ex - nx * ez), q = Math.sqrt(Math.max(1 - Kf * u, .02)) / (1 - dop + dop * Math.max(1 - w * Ly / E, .08)) / E, q3 = q * q * q;
          const ed = ss(RI, RI + .35, rr) * (1 - ss(RO * .55, RO, rr + n * 2 - 1)), br = fA[li] * q3 * (.06 + 1.75 * n * n) * 1.25 * ed * tra * gain * disk, pi = pI(Math.max(temp * fB[li] * q, 900));
          r += pl[pi] * br; g += pl[pi + 1] * br; b += pl[pi + 2] * br;
          for (const S of live) {
            const age = T - S[2], A = (rr + age * .012 - S[0]) / .55;
            if (A > 2.5 || A < -2.5) continue;
            let d = an - w * age - S[1] + PI;
            d = d - 2 * PI * Math.floor(d / (2 * PI)) - PI;
            const B = S[0] * d / .75;
            if (B > 2.6 || B < -2.6) continue;
            const h = q3 * Math.exp(-A * A - B * B - age / 38) * 7 * ss(RI, RI + .3, rr) * ed * tra * gain * disk, p2 = pI(temp * 2.2 * q);
            r += pl[p2] * h; g += pl[p2 + 1] * h; b += pl[p2 + 2] * h;
          }
          tra *= 1 - ed * Math.min(.96, .35 + .75 * n) * block;
          if (tra < .02) break;
        }
        if (out && tra > .02 && end < PM - DP) {
          const c = Math.cos(end), q = Math.sin(end), vx = nx * c + ex * q, vY = ny * c + ey * q, vz = nz_ * c + ez * q;
          skyAt(vx, vY, vz);
          r += sr * skR * tra; g += sg * skG * tra; b += sb * skB * tra;
          if (grid > 0) {
            const cl = Math.sqrt(Math.max(1 - vY * vY, 1e-3)), la = Math.asin(Math.max(-1, Math.min(1, vY))) * 3.8197186, lo = Math.atan2(vz, vx) * 3.8197186;
            const l = Math.max(line(la, .05), cl > .2 ? line(lo, .05 / cl) : 0) * .8 * grid * tra * gain;
            if (vY > 0) { r += l * .1; g += l * .55; b += l * .75; } else { r += l * .8; g += l * .32; b += l * .08; }
          }
        }
        const bi = (ci * GW + (x >> 3)) * 3;
        bl[bi] += r < 12 ? r : 12; bl[bi + 1] += g < 12 ? g : 12; bl[bi + 2] += b < 12 ? b : 12;
        if (glow) {
          let gx = (x + .5) / 8 - .5;
          gx = gx < 0 ? 0 : gx > GW - 1.001 ? GW - 1.001 : gx;
          const gi = gx | 0, a = gx - gi, p = (gj * GW + gi) * 3, n = GW * 3, A = (1 - a) * (1 - gf), B = a * (1 - gf), D = (1 - a) * gf, Q = a * gf;
          r += glow[p] * A + glow[p + 3] * B + glow[p + n] * D + glow[p + n + 3] * Q;
          g += glow[p + 1] * A + glow[p + 4] * B + glow[p + n + 1] * D + glow[p + n + 4] * Q;
          b += glow[p + 2] * A + glow[p + 5] * B + glow[p + n + 2] * D + glow[p + n + 5] * Q;
        }
        const v = (1 - ((x / W - .5) ** 2 + vy) * .27) * fade, h = ((x * 37 + y * 73 & 63) / 64) - .5, o = ((ci * CH + yy) * W + x) * 4;
        px[o] = tone[r / (1 + r) * 2048 | 0] * v + h; px[o + 1] = tone[g / (1 + g) * 2048 | 0] * v + h; px[o + 2] = tone[b / (1 + b) * 2048 | 0] * v + h; px[o + 3] = 255;
      }
    }
    for (let i = 0; i < bl.length; i++) bl[i] /= 64;
    return { i: me, mine, px, bl };
  }
  return { init(d) { sky = d.sky; noise = d.noise; }, frame };
}
