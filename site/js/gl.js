// Graphics-card renderer (WebGL2).
import { VS, SKY, HOLE, DOWN, UP, OUT } from './shaders.js';
import { noiseBytes, JITTER } from './noise.js';

const MAX_BODIES = 12, SETTLE = 64;
// size: share of the canvas resolution, step/steps: ray accuracy, dpr: highest screen density used
export const QUALITY = {
  auto: { size: 0, step: .065, steps: 190, dpr: 1.5 },
  low: { size: .4, step: .09, steps: 140, dpr: 1 },
  high: { size: 1, step: .055, steps: 230, dpr: 1.5 },
  ultra: { size: 1, step: .04, steps: 320, dpr: 2.5 },
};

export async function createGL(cv) {
  const gl = cv.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' }) || cv.getContext('webgl2');
  if (!gl) return null;
  const coarse = matchMedia('(pointer:coarse)').matches;

  let HF, par, P, cube, noise, skyFb, face = 0, SN, RT = [], W = 0, H = 0, scale = .75, ceil = 1, quality = 'auto';
  let jit = 0, settled = 0, lastKey = '', prev = null, fresh = true, lost = false;
  const tri = () => gl.drawArrays(gl.TRIANGLES, 0, 3);

  async function programs(sources) {
    const made = Object.entries(sources).map(([name, src]) => {
      const p = gl.createProgram(), sh = [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, src]].map(([t, s]) => {
        const h = gl.createShader(t);
        gl.shaderSource(h, s); gl.compileShader(h); gl.attachShader(p, h);
        return h;
      });
      gl.linkProgram(p);
      return { name, p, sh };
    });
    const out = {};
    for (const { name, p, sh } of made) {
      // Compile in the background where the browser can, so the page stays responsive
      if (par) while (!gl.isContextLost() && gl.getProgramParameter(p, par.COMPLETION_STATUS_KHR) === false) await new Promise(r => setTimeout(r, 16));
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(name + ': ' + (gl.getProgramInfoLog(p) || '') + sh.map(h => gl.getShaderInfoLog(h)).join('\n'));
      const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
      for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i).name; u[a.replace('[0]', '')] = gl.getUniformLocation(p, a); }
      out[name] = { p, u };
    }
    return out;
  }

  // Also runs again after the browser resets the graphics card, which drops extensions too
  async function setup() {
    HF = !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'));
    par = gl.getExtension('KHR_parallel_shader_compile');
    P = await programs({ sky: SKY, hole: HOLE, down: DOWN, up: UP, out: OUT });
    gl.bindVertexArray(gl.createVertexArray());
    noise = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, noise);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, 256, 256, 0, gl.RED, gl.UNSIGNED_BYTE, noiseBytes());
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    SN = Math.min(coarse ? 1024 : 2048, gl.getParameter(gl.MAX_CUBE_MAP_TEXTURE_SIZE));
    cube = gl.createTexture(); skyFb = gl.createFramebuffer(); face = 0;
    gl.bindTexture(gl.TEXTURE_CUBE_MAP, cube);
    gl.texStorage2D(gl.TEXTURE_CUBE_MAP, Math.log2(SN) + 1 | 0, gl.RGBA8, SN, SN);
    gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    RT = [];
    resize();
  }

  // One face of the sky per call, so nothing stalls. Returns true while there is more to paint.
  function warmUp() {
    if (face > 5) return false;
    gl.bindFramebuffer(gl.FRAMEBUFFER, skyFb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_CUBE_MAP_POSITIVE_X + face, cube, 0);
    gl.viewport(0, 0, SN, SN); gl.useProgram(P.sky.p);
    gl.uniform1i(P.sky.u.uFace, face); gl.uniform1f(P.sky.u.uN, SN); tri();
    if (++face === 6) { gl.bindTexture(gl.TEXTURE_CUBE_MAP, cube); gl.generateMipmap(gl.TEXTURE_CUBE_MAP); }
    return true;
  }

  function target(w, h) {
    const t = gl.createTexture(), f = gl.createFramebuffer();
    gl.bindTexture(gl.TEXTURE_2D, t);
    if (HF) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    return { t, f, w, h };
  }

  // The scene, then a chain of halves for the glow
  function allocate(w, h, s) {
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    W = Math.max(64, w * s | 0); H = Math.max(64, h * s | 0);
    RT.forEach(r => { gl.deleteTexture(r.t); gl.deleteFramebuffer(r.f); });
    RT = [];
    for (let i = 0, a = W, b = H; i < 7 && a > 3 && b > 3; i++) { RT.push(target(a, b)); a >>= 1; b >>= 1; }
    fresh = true;
  }
  function resize() {
    const q = QUALITY[quality], dpr = Math.min(devicePixelRatio || 1, q.dpr);
    allocate(Math.max(2, innerWidth * dpr | 0), Math.max(2, innerHeight * dpr | 0), q.size || scale);
  }

  function scene(V, blend, q) {
    const u = P.hole.u, [jx, jy] = JITTER[jit = (jit + 1) % JITTER.length];
    gl.enable(gl.BLEND); gl.blendColor(0, 0, 0, blend); gl.blendFunc(gl.CONSTANT_ALPHA, gl.ONE_MINUS_CONSTANT_ALPHA);
    gl.bindFramebuffer(gl.FRAMEBUFFER, RT[0].f); gl.viewport(0, 0, W, H); gl.useProgram(P.hole.p);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_CUBE_MAP, cube);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, noise);
    gl.uniform1i(u.uSky, 0); gl.uniform1i(u.uNoise, 1);
    gl.uniform2f(u.uRes, W, H); gl.uniform2f(u.uJit, jx, jy);
    gl.uniform3fv(u.uCam, V.pos); gl.uniform3fv(u.uF, V.F); gl.uniform3fv(u.uR, V.R); gl.uniform3fv(u.uU, V.U);
    for (const [k, v] of [['uTan', V.tan], ['uT', V.t], ['uK', V.k], ['uTemp', V.temp], ['uGain', V.gain], ['uH', q.step], ['uDop', V.dop], ['uDisk', V.disk], ['uGrid', V.grid], ['uJet', V.jet]]) gl.uniform1f(u[k], v);
    gl.uniform1i(u.uSteps, q.steps);
    const n = Math.min(V.bodies.length, MAX_BODIES), a = new Float32Array(MAX_BODIES * 4), b = new Float32Array(MAX_BODIES * 4), sp = new Float32Array(32);
    for (let i = 0; i < n; i++) { a.set(V.bodies[i].slice(0, 4), i * 4); b.set(V.bodies[i].slice(4, 8), i * 4); }
    V.spots.slice(-8).forEach((s, i) => sp.set(s, i * 4));
    gl.uniform1i(u.uNB, n); gl.uniform4fv(u.uBody, a); gl.uniform4fv(u.uBodyC, b); gl.uniform4fv(u.uSpot, sp);
    tri();
    gl.disable(gl.BLEND);
  }

  function finish(V) {
    const { down, up, out } = P;
    gl.activeTexture(gl.TEXTURE0); gl.useProgram(down.p); gl.uniform1i(down.u.uA, 0);
    for (let i = 1; i < RT.length; i++) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, RT[i].f); gl.viewport(0, 0, RT[i].w, RT[i].h); gl.bindTexture(gl.TEXTURE_2D, RT[i - 1].t);
      gl.uniform2f(down.u.uPx, 1 / RT[i].w, 1 / RT[i].h); tri();
    }
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.useProgram(up.p); gl.uniform1i(up.u.uA, 0);
    for (let i = RT.length - 1; i > 1; i--) {
      const a = RT[i], b = RT[i - 1];
      gl.bindFramebuffer(gl.FRAMEBUFFER, b.f); gl.viewport(0, 0, b.w, b.h); gl.bindTexture(gl.TEXTURE_2D, a.t);
      gl.uniform2f(up.u.uPx, 1 / b.w, 1 / b.h); gl.uniform2f(up.u.uS, 1 / a.w, 1 / a.h); tri();
    }
    gl.disable(gl.BLEND);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, cv.width, cv.height); gl.useProgram(out.p);
    gl.bindTexture(gl.TEXTURE_2D, RT[0].t); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, RT[1].t);
    gl.uniform1i(out.u.uA, 0); gl.uniform1i(out.u.uGlow, 1); gl.uniform2f(out.u.uRes, cv.width, cv.height);
    gl.uniform1f(out.u.uFade, V.fade); gl.uniform1f(out.u.uBloom, V.bloom); tri();
  }

  // Each frame is nudged by a sub-pixel and blended into the kept image: smooth edges for free.
  // Moving fast keeps less of the old image (no trails); standing still averages up to 64 frames and then rests.
  function draw(V) {
    if (lost) return;
    const key = JSON.stringify(V);
    let blend;
    if (key === lastKey && !fresh) {
      if (settled >= SETTLE) return;
      blend = 1 / (++settled + 2);
    } else {
      settled = 0;
      const moved = prev ? Math.hypot(...V.pos.map((x, i) => x - prev.pos[i])) / Math.hypot(...V.pos) + Math.hypot(...V.F.map((x, i) => x - prev.F[i])) : 1;
      blend = fresh ? 1 : Math.min(.8, .32 + moved * 50);
    }
    lastKey = key; prev = V; fresh = false;
    scene(V, blend, QUALITY[quality]);
    finish(V);
  }

  // Trade resolution for smoothness on whatever graphics card this is
  let acc = 0, cnt = 0;
  function pace(ms) {
    if (quality !== 'auto' || ms > 400 || settled) { acc = cnt = 0; return; }
    acc += ms;
    if (++cnt < 24) return;
    const a = acc / 24; acc = cnt = 0;
    let s = scale;
    if (a > 25) { ceil = Math.max(.3, scale * .95); s = Math.max(.3, scale * Math.max(.7, Math.sqrt(19 / a))); }
    else if (a < 17.6 && scale < ceil - .02) s = Math.min(ceil, scale * 1.12);
    if (Math.abs(s - scale) > .015) { scale = s; resize(); }
  }

  // A large, clean still: the same moment rendered many times and averaged
  async function photo(V, onProgress) {
    const long = coarse || (quality === 'auto' && scale < .5) ? 1920 : 3840, asp = innerWidth / innerHeight;
    let w = asp > 1 ? long : Math.round(long * asp), h = Math.round(w / asp);
    const q = { step: .045, steps: 280 }, frames = 24;
    allocate(w, h, 1);
    try {
      for (let i = 0; i < frames; i++) {
        await new Promise(requestAnimationFrame);
        if (lost) throw new Error('context lost');
        scene(V, 1 / (i + 1), q); finish(V);
        onProgress((i + 1) / frames);
      }
      finish(V);
      return await new Promise((ok, no) => cv.toBlob(b => b ? ok(b) : no(new Error('no image')), 'image/png'));
    } finally { if (!lost) resize(); }
  }

  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; });
  cv.addEventListener('webglcontextrestored', () => setup().then(() => { lost = false; }).catch(() => location.reload()));

  await setup();
  return {
    kind: 'gpu', draw, pace, resize, warmUp, photo,
    busy: () => lost,
    setQuality(q) { quality = QUALITY[q] ? q : 'auto'; acc = cnt = 0; resize(); },
    info: () => ({ kind: 'gpu', W, H, cw: cv.width, ch: cv.height, scale, quality, settled }),
  };
}
