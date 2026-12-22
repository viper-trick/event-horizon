// State, main loop, controls. The renderers (gl.js, cpu.js) only draw the view they are handed.
import { HOLES, DISK_IN, ROLL, camera, pick, shadowSize, kmOf, seconds, tideG, gamma, clamp, ease, cross, nrm } from './physics.js';
import { frame, pickSpin, innerEdge, horizon, orbitTime } from './relativity.js';
import { JOURNEYS, READ, PAIR } from './journeys.js';
import { t, applyLang, getLang, lengthText, timeText, tideText } from './i18n.js';
import { toggleSound, soundOn, tune, drop, hum } from './audio.js';

const $ = id => document.getElementById(id), body = document.body, root = document.documentElement;
const still = matchMedia('(prefers-reduced-motion:reduce)').matches, touch = matchMedia('(pointer:coarse)').matches;
const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch { /* private mode */ } } };

// Everything the visitor can change, with its starting value
const START = { hole: 'sgr', k: 1, spin: 0, dop: true, grid: false, disk: true, temp: 4600, jet: false, star: false, speed: 1, orbit: !still, expo: 1, glow: 1 };
const O = { ...START };
// The camera and the moving parts. rT and elT are where the camera is heading.
const S = { r: 34, rT: 19, az: .5, el: .13, elT: .13, azV: 0, look: 0, lookT: 0, k: 1, t: 200, real: 0, fade: 0, wide: 1, fall: 0, roll: 0, l: 13, lT: 13, planet: [0, 0, 50, 12], sun: [1, 0, 0], drag: false, paused: still, shiftX: 0, shiftY: 0 };
const mix = { spin: 0, dop: 1, grid: 0, disk: 1, jet: 0, star: 0 };
// place: 'hole', or 'worm' while the visitor is at the wormhole. trip: the journey that is playing, if any.
let place = 'hole', trip = null, picAxes = null;
let spots = [], flights = [], tour = null, R = null, shooting = false, cv = $('c');

// ---------- What the renderer sees ----------

const starDir = (a, inc, r) => [r * Math.cos(a), r * Math.sin(a) * Math.sin(inc), r * Math.sin(a) * Math.cos(inc)];
function bodies() {
  const out = [];
  if (mix.star > .01) {
    const w = r => Math.sqrt(.5 / r ** 3);
    out.push([...starDir(S.t * w(16) + 2.1, .42, 16), .8 * mix.star, 3.2, 2.3, 1.35, 1]);
    out.push([...starDir(-S.t * w(15) + .4, -.7, 15), .5 * mix.star, .3, .42, .62, 0]);
  }
  if (tour?.ring) {
    const C = nrm(starDir(S.az, 0, 1)), side = nrm(cross([C[0], 0, C[2]], [0, 1, 0])), s = Math.sin((S.real - tour.since - 3.5) * .4) * 2.4;
    const dir = [Math.cos(S.el) * Math.cos(S.az), Math.sin(S.el), Math.cos(S.el) * Math.sin(S.az)];
    out.push([...dir.map((x, i) => -x * 15 + side[i] * s), .75, 2.6, 2.1, 1.5, 1]);
  }
  // A thrown star: a bright head with a stream of gas stretching out behind it
  for (const f of flights) for (let i = 0; i < 5; i++) {
    const s = f.s - i * .035 * (1 + f.s);
    if (s < 0) continue;
    const q = s * s * (1.6 - .6 * s), a = (1 - q) ** 2, b = 2 * q * (1 - q), c = q * q, dim = i ? .5 / i : 1;
    out.push([...f.from.map((x, j) => x * a + f.via[j] * b + f.to[j] * c), (.25 - .025 * i) * (1 - .3 * q), 5 * dim, 3.6 * dim, 2.1 * dim, 2]);
  }
  return out;
}
const aspect = () => innerWidth / innerHeight;
// The wormhole camera: sideways part (xyz) and part along the tunnel (w) of each axis
function tunnelAxes(C) {
  const c = Math.cos(S.look), s = Math.sin(S.look), up = cross(C.side, C.inward), a = Math.cos(ROLL), b = Math.sin(ROLL);
  const right = [...C.side.map(x => x * c), s], top = [...up, 0];
  return { uAxF: [...C.side.map(x => x * s), -c], uAxR: right.map((x, i) => x * a + top[i] * b), uAxU: top.map((x, i) => x * a - right[i] * b) };
}
function view(C) {
  const scene = trip?.def.scene || place, V = {
    pos: C.pos, F: C.F, R: C.R, U: C.U, tan: C.tan, mode: 'hole', t: S.t, k: S.k, temp: trip?.def.temp || O.temp,
    gain: Math.pow(Math.max(1 - S.k / S.r, 1e-4), 1.35 * (1 - S.fall)) * 1.06 * O.expo * (1 + ((trip?.def.light || 1) - 1) * (trip ? ease(0, 5, trip.t) : 0)), bloom: .045 * O.glow,
    dop: mix.dop, disk: mix.disk, grid: mix.grid, jet: mix.jet, fade: S.fade, bodies: [], spots, more: { uRI: DISK_IN },
  };
  const uShift = [-S.shiftX * C.tan, -S.shiftY * C.tan];
  if (scene === 'worm') {
    const n = nrm(C.pos);
    Object.assign(V, { mode: 'worm', pos: n, gain: O.expo, spots: [] });
    V.more = { uL: S.l, uW: 1.5, uLen: .45, uSoft: .32, uPlanet: S.planet, uSun: S.sun, uShift, ...tunnelAxes(C) };
  } else if (scene === 'pair') {
    Object.assign(V, { mode: 'pair', gain: O.expo * trip.def.light, spots: [], disk: 1, dop: 1, grid: 0 });
    V.more = trip.def.view(trip);
  } else {
    V.bodies = bodies();
    if (R.kind === 'gpu' && (scene === 'kerr' || mix.spin > .002)) {
      V.mode = 'kerr';
      if (S.fall) { const deep = 1 - ease(.04, .5, S.r); V.effort = 1 + .9 * deep; V.gain *= 1 + 1.6 * deep; }
      V.more = { uA: mix.spin * .5, uRH: horizon(mix.spin), uRI: innerEdge(mix.spin), uShift, ...frame(C, { F: C.straight, R: C.R, U: C.U }, mix.spin, S.k, S.fall) };
    }
  }
  if (picture) {
    // The picture stays behind the hole as the visitor orbits, and stays put during a journey
    if (!trip || !picAxes) picAxes = { uPicF: C.straight, uPicR: C.R.map(x => x * picture.flip), uPicU: C.U, uPicAsp: picture.aspect };
    Object.assign(V.more, picAxes);
  }
  return V;
}

// ---------- Throwing stars ----------

function land(r, a) { spots.push([r, a, S.t, 0]); if (spots.length > 8) spots.shift(); drop(); }
function toss(r, a) {
  if (R.kind !== 'gpu') return land(r, a);
  const C = camera(S, aspect()), to = [r * Math.cos(a), 0, r * Math.sin(a)], reach = Math.min(3, S.r * .2);
  const from = C.pos.map((x, i) => x + C.F[i] * reach - C.U[i] * reach * .45);
  let via = from.map((x, i) => (x + to[i]) / 2);
  via[1] += Math.sign(S.el || 1) * 2.5;
  // Keep the path clear of the hole itself
  const l = Math.hypot(...via);
  if (l < 7) via = via.map(x => x * 7 / l);
  flights.push({ from, via, to, r, a, s: 0 });
  if (flights.length > 2) { const f = flights.shift(); land(f.r, f.a); }
}
function moveFlights(dt) {
  for (const f of flights) f.s += dt / 1.5;
  flights = flights.filter(f => { if (f.s < 1) return true; land(f.r, f.a); return false; });
}

// ---------- Journeys ----------

const say = s => { const e = $('say'); if (s) e.textContent = s; e.style.opacity = s ? 1 : 0; };
async function startTrip(id) {
  const def = JOURNEYS[id];
  if (starting || (R.kind !== 'gpu' && def.scene)) return;
  if (tour) endTour();
  if (trip) endTrip(false);
  closeCard(); closePanels();
  if (def.scene) {
    starting = true; toast(t('getReady'), 0);
    try { await R.prepare(def.scene); } catch (e) { console.error(e); toast(t('fail')); return; } finally { starting = false; }
    toast('', 1);
  }
  setPaused(false); flights = [];
  trip = { id, def, t: 0, said: -1, saved: { ...O }, cam: { rT: Math.min(S.rT, 30), elT: S.elT } };
  apply({ ...O, k: 1, spin: 0, grid: id === 'worm' ? false : O.grid }); mix.spin = 0;
  if (place !== 'hole') { place = 'hole'; S.r = 19; S.look = 0; }
  if (def.stays) place = id;
  def.start(trip, S); S.azV = 0;
  body.classList.add('cinema'); label(); rows(def.rows);
  cv.focus({ preventScroll: true, focusVisible: false });
  if (id === 'pair' && !soundOn()) toast(t('soundOffer'), 7000, [t('soundOnBtn'), sound]);
}
// done: the journey played to its end. Otherwise the visitor stopped it.
function endTrip(done) {
  const { id, def, saved, cam } = trip, old = trip;
  trip = null; say(''); hum(100, 0); body.classList.remove('cinema'); if (S.paused && !still) setPaused(false);
  if (def.stays && done) { apply({ ...saved, grid: false }); label(); rows(def.rows); closing(old); return; }
  place = 'hole'; apply(saved); mix.spin = O.spin;
  Object.assign(S, { look: 0, lookT: 0, wide: 1, fall: 0, roll: 0, fade: still ? 1 : 0, r: done ? 60 : 30, rT: cam.rT, el: cam.elT, elT: cam.elT });
  label(); rows();
  if (done) closing(old);
}
function goHome() { place = 'hole'; closeCard(); Object.assign(S, { look: 0, lookT: 0, wide: 1, fade: still ? 1 : 0, r: 45, rT: 19, el: .13, elT: .13 }); label(); rows(); }
function stepTrip(dt) {
  const { def } = trip, lines = t('lines')[trip.id];
  trip.t += dt;
  def.step(trip, S, dt);
  let i = -1;
  if (def.line) i = def.line(trip, S); else lines.forEach((s, j) => { if (trip.t >= s[0]) i = j; });
  if (i !== trip.said) { trip.said = i; say(def.line ? lines[i] : lines[i]?.[1]); }
  if (trip.id === 'pair') { const p = trip.p, e = p.after; hum(p.pitch, e ? Math.exp(-e * 2.2) : .25 + .75 * ease(6, PAIR.T, trip.t)); }
  if (trip.t > def.length) endTrip(true);
}
const named = () => '\u2068' + t('h_' + O.hole) + '\u2069';
function closing({ id, home }) {
  const again = [t('again2'), () => startTrip(id), ''], close = [t('close'), closeCard, 'quiet end'], gpu = R.kind === 'gpu';
  if (id === 'dive') {
    const g = tideG(O.hole, 1), x = Math.cbrt(g / 10);
    const line = g < .1 ? t('endSoft', { hole: named() }) : x > 1 ? t('endHard', { hole: named(), x: lengthText(kmOf(O.hole, x)) }) : '';
    openCard('', t('endTitle'), [t('endTime', { a: Math.round(JOURNEYS.dive.length), b: timeText(home) }), line], [...(gpu ? [[t('j_fall'), () => startTrip('fall'), 'hot']] : []), again, close]);
  } else if (id === 'fall') openCard('', t('fallTitle'), [t('fallTime', { hole: named(), a: timeText(seconds(O.hole, 2 / 3)) }), t('fallNote')], [[t('viaWorm'), () => startTrip('worm'), 'hot'], again, close]);
  else if (id === 'worm') openCard('', t('wormTitle'), [t('wormText'), t('wormNote')], [[t('look'), closeCard, 'hot'], again, [t('home'), goHome, 'quiet end']]);
  else openCard('', t('pairTitle'), [t('pairText'), t('pairNote')], [[t('again2'), () => startTrip(id), 'hot'], close]);
}

// ---------- The visitor's own picture as the sky ----------

let picture = null, starting = false;
function showPicture(source, width, height, flip) {
  stopCamera(); picture = { source, aspect: width / height, flip };
  picAxes = null; R.picture(source); if (tour) endTour(); if (place !== 'hole' && !trip) goHome();
  S.rT = clamp(S.rT, 12, 22); closeCard(); $('unpic').hidden = false;
}
function stopCamera() { picture?.source.srcObject?.getTracks().forEach(x => x.stop()); }
function removePicture() { stopCamera(); picture = null; R.picture(null); $('unpic').hidden = true; closeCard(); }
$('file').onchange = async e => {
  const f = e.target.files[0];
  e.target.value = '';
  if (!f) return;
  try {
    const full = await createImageBitmap(f), s = Math.min(1, 2048 / Math.max(full.width, full.height));
    const img = s < 1 ? await createImageBitmap(full, { resizeWidth: Math.round(full.width * s), resizeHeight: Math.round(full.height * s), resizeQuality: 'high' }) : full;
    showPicture(img, img.width, img.height, 1);
  } catch { toast(t('badPic')); }
};
async function useCamera() {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 1280 } }, audio: false }), v = document.createElement('video');
    v.muted = v.playsInline = true; v.srcObject = stream; await v.play();
    showPicture(v, v.videoWidth || 4, v.videoHeight || 3, -1);
  } catch { toast(t('noCamera')); }
}
function pictureCard() {
  if (tour) endTour();
  if (trip) endTrip(false);
  closePanels();
  openCard('', t('photoTitle'), [t('photoText'), t('photoSafe')], [[t('choose'), () => $('file').click(), 'hot'], [t('camera'), useCamera, ''], ...(picture ? [[t('removePic'), removePicture, '']] : []), [t('close'), closeCard, 'quiet end']]);
}

// ---------- The guided tour ----------

const wave = s => .5 + .5 * Math.cos(s);
const STOPS = [
  { r: 15, el: .1, mark: 1 },
  { r: 8, el: .16, expo: .65, mark: 1 },
  { r: 19, el: .1, live: s => { S.k = ease(.05, .95, wave(s * .7)); } },
  { r: 15, el: .16, live: s => { mix.dop = ease(.1, .9, wave(s * .9)); } },
  { r: 17, el: 1.15 },
  { r: 11, el: .25, disk: false, grid: true, jet: false },
  { r: 15, el: .12, disk: false, jet: false, ring: true, gpu: true },
  { r: 8.5, el: .07, spin: .97, expo: .7, gpu: true },
  { r: 1.35, el: .22, look: 2.25 },
].map((s, text) => ({ ...s, text }));
const stops = () => STOPS.filter(s => !s.gpu || R.kind === 'gpu');
function startTour() {
  if (tour) return endTour();
  if (trip) endTrip(false);
  if (place !== 'hole') goHome();
  if (picture) removePicture();
  closePanels(); setPaused(false); R.prepare?.('kerr'); flights = [];
  tour = { i: 0, saved: { ...O }, cam: { rT: S.rT, elT: S.elT } };
  body.classList.add('touring');
  goTo(0);
}
function goTo(i) {
  const s = stops()[i], n = stops().length, [title, text] = t('tourStops')[s.text];
  Object.assign(tour, { i, mark: s.mark, ring: !!s.ring, live: s.live, since: S.real });
  S.rT = s.r; S.elT = s.el; S.lookT = s.look || 0;
  apply({ ...tour.saved, k: 1, spin: s.spin || 0, dop: true, disk: s.disk ?? true, grid: s.grid ?? false, jet: s.jet ?? tour.saved.jet, star: false, orbit: !still, speed: 1, expo: s.expo ?? 1 });
  const last = i === n - 1, buttons = [];
  if (i) buttons.push([t('back'), () => goTo(i - 1), '']);
  buttons.push(last ? [t(R.kind === 'gpu' ? 'j_fall' : 'j_dive'), () => startTrip(R.kind === 'gpu' ? 'fall' : 'dive'), 'hot'] : [t('next'), () => goTo(i + 1), 'hot']);
  buttons.push([t('exit'), endTour, 'quiet end']);
  openCard(`${i + 1} ${t('step')} ${n}`, title, [text], buttons);
}
function endTour() {
  if (!tour) return;
  const { saved, cam } = tour;
  tour = null; S.lookT = 0; Object.assign(S, cam);
  apply(saved); closeCard(); body.classList.remove('touring');
}
// A dashed circle around the shadow, while the camera is steady
function drawMarks(C) {
  const m = tour?.mark, z = m && S.real - tour.since > 1.4 && shadowSize(S.r, C.tan), svg = $('marks');
  svg.classList.toggle('on', !!z);
  if (!z) return;
  if (!svg.firstChild) svg.append(document.createElementNS('http://www.w3.org/2000/svg', 'circle'));
  const c = svg.firstChild;
  c.setAttribute('cx', (innerWidth + S.shiftX * innerHeight) / 2); c.setAttribute('cy', innerHeight * (1 - S.shiftY) / 2); c.setAttribute('r', z * innerHeight / 2 * 1.1);
}

// Where the middle of the picture should be: the middle of the part no panel covers
let goalX = 0, goalY = 0;
function findRoom() {
  goalX = goalY = 0;
  const open = !$('lab').hidden ? $('lab') : !$('trips').hidden ? $('trips') : !$('card').hidden ? $('card') : null;
  if (!open || trip) return;
  const b = open.getBoundingClientRect(), W = innerWidth, H = innerHeight;
  if (open.id === 'lab' && b.width < W * .7) goalX = (b.left > W / 2 ? -1 : 1) * Math.min(W - b.left, b.right) / H;
  else goalY = Math.min(.6, (H - b.top) / H * .85);
}

// ---------- Cards, toasts, panels ----------

function openCard(step, title, lines, buttons) {
  $('cardStep').textContent = step; $('cardTitle').textContent = title;
  $('cardText').replaceChildren(...lines.filter(Boolean).map(s => Object.assign(document.createElement('p'), { textContent: s })));
  $('cardRow').replaceChildren(...buttons.map(([s, onclick, className]) => Object.assign(document.createElement('button'), { type: 'button', textContent: s, onclick, className })));
  $('card').hidden = false;
  ($('cardRow').querySelector('.hot') || $('card')).focus({ preventScroll: true });
}
function closeCard() { if ($('card').contains(document.activeElement)) cv.focus({ preventScroll: true, focusVisible: false }); $('card').hidden = true; }
let toastTimer;
function toast(text, ms = 2600, action) {
  const e = $('toast'), [s, b] = e.children;
  s.textContent = text; b.hidden = !action;
  if (action) { b.textContent = action[0]; b.onclick = () => { action[1](); e.classList.remove('on'); }; }
  e.classList.add('on'); clearTimeout(toastTimer);
  if (ms) toastTimer = setTimeout(() => e.classList.remove('on'), ms);
}
// The two side panels: the lab and the list of journeys. Only one is open at a time.
function openPanel(id, open) {
  const e = $(id), opener = $(id + 'Btn');
  if (open) { if (tour) endTour(); closePanels(); closeCard(); }
  else if (e.contains(document.activeElement)) opener.focus({ preventScroll: true });
  e.hidden = !open; opener.setAttribute('aria-expanded', open);
  body.classList.toggle('labbing', !$('lab').hidden);
}
const closePanels = () => { for (const id of ['lab', 'trips']) if (!$(id).hidden) openPanel(id, false); };
const openLab = open => { if (open && trip) return; if (open && place !== 'hole') goHome(); openPanel('lab', open); };
function setPaused(p) {
  S.paused = p; body.classList.toggle('paused', p);
  $('pause').dataset.l = p ? 'play' : 'pause';
  const s = t(p ? 'play' : 'pause'); $('pause').title = s; $('pause').setAttribute('aria-label', s);
}

// ---------- Settings ----------

const SHOW = { spin: v => Math.round(v * 100) + '%', k: v => Math.round(v * 100) + '%', temp: v => Number(v).toLocaleString('en-US') + ' K', speed: v => '×' + (+v).toFixed(1), expo: v => Math.round(v * 100) + '%', glow: v => Math.round(v * 100) + '%' };
function set(key, v) {
  O[key] = v;
  if (key === 'k') S.k = v;
  if (key === 'spin' && v > 0) R?.prepare?.('kerr').catch(console.error);
  const e = $(key);
  if (!e || key === 'hole') return;
  if (e.type === 'checkbox') e.checked = v;
  else { e.value = v; e.parentElement.querySelector('output').textContent = SHOW[key](v); }
}
function apply(all) { for (const k in START) set(k, all[k]); describe(); }
function setHole(id) {
  set('hole', id); set('temp', HOLES[id].temp);
  if (R?.kind !== 'cpu') { set('jet', HOLES[id].jets); set('spin', HOLES[id].spin); }
  describe();
}
function describe() {
  const e = $('holes').querySelector(`[value="${O.hole}"]`);
  if (e) e.checked = true;
  $('holeName').textContent = t('h_' + O.hole);
  $('fact').textContent = t('f_' + O.hole);
  $('size').textContent = lengthText(kmOf(O.hole, horizon(O.spin)));
  $('lap').textContent = timeText(seconds(O.hole, orbitTime(innerEdge(O.spin), O.spin)));
}
for (const id in HOLES) {
  const l = document.createElement('label'), i = Object.assign(document.createElement('input'), { type: 'radio', name: 'hole', value: id }), s = document.createElement('span');
  s.dataset.t = 'h_' + id; s.dir = 'auto'; i.onchange = () => setHole(id);
  l.append(i, s); $('holes').append(l);
}
for (const key of ['k', 'spin', 'temp', 'speed', 'expo', 'glow']) $(key).oninput = e => { set(key, +e.target.value); if (key === 'spin') describe(); };
for (const key of ['dop', 'grid', 'disk', 'jet', 'star', 'orbit']) $(key).onchange = e => set(key, e.target.checked);
$('quality').onchange = e => { store.set('quality', e.target.value); R?.setQuality(e.target.value); };
$('reset').onclick = () => {
  const old = { ...O }, cam = { rT: S.rT, elT: S.elT };
  apply(START); S.rT = 19; S.elT = .13; spots = [];
  toast(t('wasReset'), 6000, [t('undo'), () => { apply(old); Object.assign(S, cam); }]);
};

// ---------- Links to an exact view ----------

const FLAGS = ['dop', 'grid', 'disk', 'jet', 'star', 'orbit'], RANGES = { k: [0, 1], spin: [0, .99], temp: [2600, 13000], speed: [0, 6], expo: [.3, 2.5], glow: [0, 3] };
function link() {
  const q = new URLSearchParams({ hole: O.hole, r: S.rT.toFixed(2), az: (S.az % (2 * Math.PI)).toFixed(3), el: S.elT.toFixed(3) });
  for (const k in RANGES) if (O[k] !== START[k]) q.set(k, O[k]);
  q.set('on', FLAGS.filter(k => O[k]).join('.'));
  return location.origin + '/?lang=' + getLang() + '#' + q;
}
function readLink() {
  const q = new URLSearchParams(location.hash.slice(1)), n = (k, a, b, d) => { const x = parseFloat(q.get(k)); return Number.isFinite(x) ? clamp(x, a, b) : d; };
  if (!q.has('hole')) return;
  const o = { ...START };
  if (Object.hasOwn(HOLES, q.get('hole'))) o.hole = q.get('hole');
  for (const k in RANGES) o[k] = n(k, ...RANGES[k], o[k]);
  if (q.has('on')) { const on = q.get('on').split('.'); for (const k of FLAGS) o[k] = on.includes(k); }
  S.rT = n('r', 1.6, 60, 19); S.az = n('az', -7, 7, .5); S.el = S.elT = n('el', -1.5, 1.5, .13);
  apply(o);
}
async function share() {
  const url = link();
  if (touch && navigator.share) { try { await navigator.share({ title: t('title'), url }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(url); toast(t('copied')); }
  catch { history.replaceState(null, '', url); toast(t('copyFail'), 5000); }
}

async function photo() {
  if (shooting || recorder || !R) return;
  shooting = true; toast(t('shot'), 0);
  if (!trip) S.fade = 1; // never a half-faded picture
  try {
    const V = view(camera(S, aspect())), blob = await R.photo(V, p => { $('toast').firstElementChild.textContent = `${t('shot')} ${Math.round(p * 100)}%`; });
    save(blob, 'png');
    toast(t('shotDone'));
  } catch (e) { console.error(e); toast(t('shotFail')); }
  shooting = false; last = performance.now();
}

// ---------- Video ----------

let recorder = null;
function video() {
  if (recorder) return recorder.stop();
  const type = ['video/mp4;codecs=avc1.42E01E', 'video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'].find(x => window.MediaRecorder?.isTypeSupported(x));
  if (!type || !cv.captureStream) return toast(t('videoFail'));
  const stream = cv.captureStream(60), parts = [], began = performance.now();
  try { recorder = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 14e6 }); } catch { recorder = null; return toast(t('videoFail')); }
  const show = () => toast(`● ${t('recording')} ${Math.round((performance.now() - began) / 1000)}`, 0, [t('stopVideo'), video]);
  const clock = setInterval(() => { show(); if (performance.now() - began > 60000) video(); }, 1000);
  recorder.ondataavailable = e => { if (e.data.size) parts.push(e.data); };
  recorder.onstop = () => {
    clearInterval(clock); recorder = null; $('video').setAttribute('aria-pressed', false); stream.getTracks().forEach(x => x.stop());
    save(new Blob(parts, { type }), type.includes('mp4') ? 'mp4' : 'webm'); toast(t('videoDone'));
  };
  recorder.start(500); $('video').setAttribute('aria-pressed', true); show();
}
function save(blob, ending) {
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: `event-horizon-${place === 'worm' ? 'wormhole' : O.hole}-${Date.now()}.${ending}` });
  a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}

// ---------- Read-outs ----------

const HOME_ROWS = ['dist', 'clock', 'tide'];
let shownRows = HOME_ROWS;
const VALUE = {
  dist: () => [S.r.toFixed(S.r < 2 ? 3 : 1) + ' ' + t('radii'), lengthText(kmOf(O.hole, S.r))],
  clock: g => { const m = g * 60, h = Math.floor(m / 60); return [`${h}:${String(Math.floor(m - h * 60)).padStart(2, '0')} ${t('hours')}`]; },
  tide: () => [tideText(tideG(O.hole, S.r))],
  left: () => [timeText(READ.left(S, O))],
  throat: () => [(Math.abs(S.l) / 1.5).toFixed(1) + ' ' + t('tunnel')],
  side: () => [t(Math.abs(S.l) < .8 ? 'sideIn' : S.l > 0 ? 'sideHome' : 'sideFar')],
  apart: () => { const d = READ.apart(trip); return [d ? lengthText(d) : t('merged')]; },
  pitch: () => [trip.p.after > 1.5 ? t('silent') : Math.round(trip.p.pitch) + ' Hz'],
  pace: () => [trip.p.after > .1 ? t('merged') : Math.round(trip.p.speed * 100) + '% ' + t('ofLight')],
};
function rows(list = place === 'worm' ? JOURNEYS.worm.rows : HOME_ROWS) {
  shownRows = list;
  $('hud').replaceChildren(...list.flatMap(id => {
    const a = document.createElement('dt'), b = document.createElement('dd');
    a.textContent = t(id); b.append(document.createElement('span'), document.createElement('span'));
    if (id === 'tide') a.className = b.className = 'wide';
    return [a, b];
  }));
  readOut(gamma(S.r, S.k));
}
function readOut(g) {
  [...$('hud').querySelectorAll('dd')].forEach((e, i) => VALUE[shownRows[i]](g).forEach((s, j) => { if (e.children[j].textContent !== s) e.children[j].textContent = s; }));
}

// ---------- Main loop ----------

let last = 0, tick = 0;
function step(dt) {
  S.real += dt;
  if (trip) { if (!S.paused) stepTrip(dt); S.shiftX *= Math.exp(-dt * 3); S.shiftY *= Math.exp(-dt * 3); }
  else {
    const e = 1 - Math.exp(-dt * (S.r > S.rT * 1.5 && !tour ? 1.5 : tour ? 1.6 : 5));
    S.r += (S.rT - S.r) * e; S.el += (S.elT - S.el) * e; S.look += (S.lookT - S.look) * e; S.l += (S.lT - S.l) * e;
    S.az += S.azV * dt; S.azV *= Math.exp(-dt * 3);
    if (O.orbit && !S.drag && !S.paused && place === 'hole') S.az += dt * .018;
    S.shiftX += (goalX - S.shiftX) * e; S.shiftY += (goalY - S.shiftY) * e;
    if (Math.abs(goalX - S.shiftX) + Math.abs(goalY - S.shiftY) < 1e-4) { S.shiftX = goalX; S.shiftY = goalY; }
    if (S.fade < 1) S.fade = still ? 1 : Math.min(1, S.fade + dt * .9);
    for (const [now, goal] of [['r', 'rT'], ['el', 'elT'], ['look', 'lookT'], ['l', 'lT']]) if (Math.abs(S[goal] - S[now]) < 1e-4) S[now] = S[goal];
    if (Math.abs(S.azV) < 1e-4) S.azV = 0;
  }
  for (const k in mix) {
    const goal = +O[k] * (k === 'star' && trip ? 0 : 1);
    mix[k] += (goal - mix[k]) * (1 - Math.exp(-dt * 5));
    if (Math.abs(goal - mix[k]) < .004) mix[k] = goal;
  }
  tour?.live?.(S.real - tour.since);
  const g = gamma(S.r, S.k);
  if (!S.paused) { S.t += dt * 3.2 * O.speed * Math.min(S.fall ? 1 : g, 9); moveFlights(dt); }
  spots = spots.filter(s => S.t - s[2] < 150);
  if (tick++ % 6 === 0) {
    findRoom();
    readOut(g);
    tune(S.fall ? 1 + 2 * (1 - Math.min(S.r / 6, 1)) : place === 'worm' ? 1 : g, place === 'worm' ? 6 : S.r);
  }
}
let shown = false;
function loop(now) {
  requestAnimationFrame(loop);
  if (shooting || !R) return;
  if (R.warmUp()) { last = now; return; }
  if (R.busy()) return;
  const ms = now - last;
  last = now;
  step(Math.min(ms / 1000, .1));
  const C = camera(S, aspect());
  R.draw(view(C)); drawMarks(C); R.pace(ms);
  if (!shown) { shown = true; $('load').classList.add('done'); }
}

// ---------- Input ----------

const pts = new Map();
let moved = 0, pinch = 0, two = 0;
const zoom = f => {
  if (trip || tour) return;
  if (place === 'worm') S.lT = clamp(S.lT - Math.cos(S.lookT) * (Math.abs(S.lT) + 1.2) * (1 - f), -24, 22);
  else S.rT = clamp(1 + (S.rT - 1) * f, 1.6, 60);
};
const turn = (x, y) => { if (trip) return; S.az += x; S.elT = clamp(S.elT + y, -1.5, 1.5); };
let hinted = false;
const fadeHint = () => { if (!hinted) { hinted = true; setTimeout(() => { $('hint').style.opacity = 0; }, 6000); } };
function listen() {
  cv.addEventListener('pointerdown', e => {
    cv.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (pts.size === 1) moved = 0; else { moved = 99; two = performance.now(); }
    S.drag = true; pinch = 0; fadeHint();
  });
  cv.addEventListener('pointermove', e => {
    const o = pts.get(e.pointerId);
    if (!o) return;
    const dx = e.clientX - o[0], dy = e.clientY - o[1];
    pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (pts.size === 2) {
      const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (pinch) { zoom(pinch / d); if (Math.abs(d - pinch) > 1.5) two = 0; }
      pinch = d; return;
    }
    moved += Math.hypot(dx, dy);
    if (trip) return;
    turn(dx * .005, dy * .005); S.azV = dx * .12;
  });
  const lift = e => {
    if (!pts.delete(e.pointerId)) return;
    pinch = 0; S.drag = pts.size > 0;
    if (e.type !== 'pointerup') return;
    if (!pts.size && two && performance.now() - two < 350) { two = 0; bare(!body.classList.contains('bare')); return; }
    if (moved < 6 && !trip && !tour && place === 'hole') {
      const C = camera(S, aspect()), x = (e.clientX * 2 - innerWidth) / innerHeight, y = (innerHeight - e.clientY * 2) / innerHeight;
      const h = O.disk && (O.spin && R.kind === 'gpu' ? pickSpin(C.pos, frame(C, { F: C.straight, R: C.R, U: C.U }, O.spin, S.k, 0), O.spin, S.k, innerEdge(O.spin), (x - S.shiftX) * C.tan, (y - S.shiftY) * C.tan) : pick(S, C, x, y));
      if (h) toss(...h); else if (O.disk && !picture) toast(t('missed'), 1600);
    }
  };
  cv.addEventListener('pointerup', lift); cv.addEventListener('pointercancel', lift);
  cv.addEventListener('wheel', e => { e.preventDefault(); fadeHint(); zoom(Math.exp(clamp(e.deltaY * (e.deltaMode ? 30 : 1), -120, 120) * .0012)); }, { passive: false });
}
function bare(on) { body.classList.toggle('bare', on); if (on) { closePanels(); toast(t('hidden'), 3500); } }
const fullscreen = () => { const p = document.fullscreenElement ? document.exitFullscreen() : root.requestFullscreen?.(); if (p) p.catch(() => toast(t('noFull'))); else if (!root.requestFullscreen) toast(t('noFull')); };
const sound = () => $('snd').setAttribute('aria-pressed', toggleSound());
// The main button: opens the journeys, or leads out of the current one
const mainButton = () => { if (trip) endTrip(false); else if (place === 'worm') goHome(); else openPanel('trips', $('trips').hidden); };
const go = id => id === 'tour' ? startTour() : id === 'photo' ? pictureCard() : startTrip(id);
const pause = () => { setPaused(!S.paused); toast(S.paused ? t('pausedMsg') : t('play'), 1200); };

// Letters go by key position, so they also work with a Hebrew keyboard layout
const KEYS = {
  KeyJ: () => { if (!trip) openPanel('trips', $('trips').hidden); }, KeyD: () => trip ? endTrip(false) : startTrip(R.kind === 'gpu' ? 'fall' : 'dive'), KeyT: startTour, KeyL: () => openLab($('lab').hidden),
  KeyP: photo, KeyV: video, KeyM: sound, KeyF: fullscreen, KeyH: () => bare(!body.classList.contains('bare')),
};
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey || !R || $('about').open) return;
  const tag = e.target.tagName, field = tag === 'INPUT' || tag === 'SELECT', k = e.key;
  if (k === 'Escape') { if (trip) endTrip(false); else if (tour) endTour(); else if (!$('lab').hidden || !$('trips').hidden) closePanels(); else closeCard(); return; }
  if (field && (k.startsWith('Arrow') || k === ' ' || tag === 'SELECT')) return;
  if (tag === 'BUTTON' && k === ' ') return;
  if (k === 'ArrowLeft') S.azV = trip ? 0 : -1.2; else if (k === 'ArrowRight') S.azV = trip ? 0 : 1.2;
  else if (k === 'ArrowUp') turn(0, .12); else if (k === 'ArrowDown') turn(0, -.12);
  else if (k === '+' || k === '=') zoom(.85); else if (k === '-' || k === '_') zoom(1.18);
  else if (k === ' ') { if (!e.repeat) pause(); }
  else if (KEYS[e.code]) { if (!e.repeat) KEYS[e.code](); }
  else return;
  e.preventDefault();
});

// In full screen the controls step aside while the mouse rests
let idleTimer;
function wake() {
  body.classList.remove('idle'); clearTimeout(idleTimer);
  if (document.fullscreenElement) idleTimer = setTimeout(() => { if ($('lab').hidden && $('trips').hidden && $('card').hidden && !$('about').open) body.classList.add('idle'); }, 4000);
}
for (const e of ['pointermove', 'pointerdown', 'keydown']) addEventListener(e, wake);
document.addEventListener('fullscreenchange', wake);
let resizeFrame;
addEventListener('resize', () => { cancelAnimationFrame(resizeFrame); resizeFrame = requestAnimationFrame(() => { if (!shooting) R?.resize(); }); });

$('tripsBtn').onclick = mainButton; $('video').onclick = video; $('unpic').onclick = removePicture; $('pause').onclick = pause; $('snd').onclick = sound;
$('photo').onclick = photo; $('share').onclick = share; $('full').onclick = fullscreen;
$('labBtn').onclick = () => openLab($('lab').hidden); $('holeName').onclick = () => openLab(true);
for (const e of document.querySelectorAll('[data-close]')) e.onclick = closePanels;
for (const e of document.querySelectorAll('[data-go]')) e.onclick = () => go(e.dataset.go);
$('aboutBtn').onclick = () => $('about').showModal();
$('about').onclick = e => { if (e.target === $('about')) $('about').close(); };
$('theme').onclick = () => { const v = root.dataset.theme === 'light' ? 'dark' : 'light'; root.dataset.theme = v; store.set('theme', v); };
$('lang').onclick = () => { const l = getLang() === 'he' ? 'en' : 'he'; store.set('lang', l); setLang(l); };

function label() { $('tripsBtn').lastElementChild.textContent = t(trip ? 'out' : place === 'worm' ? 'home' : 'journeys'); body.classList.toggle('away', !!trip || place !== 'hole'); }
function setLang(l) {
  applyLang(l);
  $('hint').textContent = t(touch ? 'hintTouch' : 'hintMouse');
  label(); describe(); setPaused(S.paused); rows(shownRows);
  if (tour) goTo(tour.i); else closeCard();
  if (trip) trip.said = -2;
}

// ---------- Start ----------

async function start() {
  setLang(getLang()); apply(START); readLink(); S.r = S.rT * 1.8;
  Object.assign(mix, { spin: O.spin, dop: +O.dop, grid: +O.grid, disk: +O.disk, jet: +O.jet, star: +O.star });
  const forced = new URLSearchParams(location.search).get('renderer') === 'cpu';
  try {
    if (!forced) R = await (await import('./gl.js')).createGL(cv);
  } catch (e) { console.error(e); }
  if (!R) {
    // A canvas that already tried WebGL2 cannot switch, so start again with a clean one
    const clean = cv.cloneNode(false);
    cv.replaceWith(clean); cv = clean;
    R = (await import('./cpu.js')).createCPU(cv);
    for (const k of ['jet', 'star', 'spin']) { set(k, START[k]); $(k).disabled = true; }
    for (const e of document.querySelectorAll('[data-go]')) if (e.dataset.go === 'photo' || JOURNEYS[e.dataset.go]?.scene) { e.disabled = true; e.title = t('needGpu'); }
    $('gpuNote').hidden = false;
    toast(t('slow'), 5000);
  }
  const q = store.get('quality') || 'auto';
  $('quality').value = q; if (!$('quality').value) $('quality').value = 'auto';
  R.setQuality($('quality').value);
  listen(); last = performance.now(); requestAnimationFrame(loop);
  if (!location.hash) setTimeout(() => { if (!trip && !tour && !S.paused && place === 'hole') toss(6.5, S.az + 2.2); }, 3200);
  window.eventHorizon = { S, O, mix, info: () => R.info(), toss, go, trip: () => trip };
}
start().catch(e => { console.error(e); $('load').classList.add('failed'); $('load').lastElementChild.textContent = t('fail'); });
