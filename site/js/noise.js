// Tiling noise (256 x 256 bytes) for the gas in the disk, shared by both renderers.
export function noiseBytes() {
  const N = 256, d = new Uint8Array(N * N), f = new Float32Array(N * N);
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, e = t => t * t * (3 - 2 * t);
  for (const [g, a] of [[8, .42], [16, .28], [32, .18], [64, .12]]) {
    const v = Array.from({ length: g * g }, rnd), s = N / g, q = (i, j) => v[(j % g) * g + i % g];
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const X = x / s | 0, Y = y / s | 0, u = e(x / s - X), w = e(y / s - Y);
      f[y * N + x] += a * ((q(X, Y) * (1 - u) + q(X + 1, Y) * u) * (1 - w) + (q(X, Y + 1) * (1 - u) + q(X + 1, Y + 1) * u) * w);
    }
  }
  for (let i = 0; i < d.length; i++) d[i] = Math.max(0, Math.min(255, (f[i] - .5) * 1.7 * 255 + 128));
  return d;
}

// Halton sequence: evenly spread sub-pixel offsets, so averaging frames gives smooth edges.
const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = i / b | 0; } return r; };
export const JITTER = Array.from({ length: 64 }, (_, i) => [halton(i + 1, 2) - .5, halton(i + 1, 3) - .5]);
