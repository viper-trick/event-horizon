// State, main loop, controls. The renderers (gl.js, cpu.js) only draw the view they are handed.
import { HOLES, BESIDE, DISK_IN, DISK_OUT, ROLL, camera, pick, shadowSize, kmOf, seconds, tideG, gamma, clamp, ease, cross, nrm } from './physics.js';
import { frame, pickSpin, innerEdge, horizon, orbitTime } from './relativity.js';
import { JOURNEYS, READ, PAIR } from './journeys.js';
import { t, applyLang, getLang, lengthText, timeText, tideText } from './i18n.js';
import { toggleSound, soundOn, tune, drop, hum, tick as tickSound, chime, swell, setMood, setRoot, setVolume, sink } from './audio.js';
import { createToys, TOOLS } from './toys.js';
import { createCapture } from './capture.js';
import { TINTS, LOOKS, SKIES, PRESETS, SHOW, FINDS, QUIZ } from './extras.js';

const $ = id => document.getElementById(id), body = document.body, root = document.documentElement;
const still = matchMedia('(prefers-reduced-motion:reduce)').matches, touch = matchMedia('(pointer:coarse)').matches;
const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch { /* private mode */ } } };

// Everything the visitor can change, with its starting value
const START = {
  hole: 'sgr', k: 1, spin: 0, dop: true, grid: false, disk: true, temp: 4600, jet: false, star: false, speed: 1, orbit: !still, expo: 1, glow: 1,
  look: 'natural', eyes: false, flare: .25, grain: 0, sky: 'milky', stars: 1, comets: true, edge: DISK_OUT, wild: 1, tint: 'none', flares: true, guide: false, beside: false, reader: true, lens: 1,
};
const O = { ...START };
// The camera and the moving parts. rT and elT are where the camera is heading.
const S = { r: 34, rT: 19, az: .5, el: .13, elT: .13, azV: 0, look: 0, lookT: 0, k: 1, t: 200, real: 0, fade: 0, wide: 1, fall: 0, turn: 0, roll: 0, rollT: 0, pitch: 0, pitchT: 0, lens: 1, off: 0, mine: 0, home: 0, l: 13, lT: 13, planet: [0, 0, 50, 12], sun: [1, 0, 0], drag: false, paused: still, shiftX: 0, shiftY: 0 };
const mix = { spin: 0, dop: 1, grid: 0, disk: 1, jet: 0, star: 0, guide: 0, beside: 0, edge: DISK_OUT, wild: 1, stars: 1, flare: 0, lens: 1 };
// place: 'hole', or 'worm' while the visitor is at the wormhole. trip: the journey that is playing, if any.
let place = 'hole', trip = null, picAxes = null;
let spots = [], tour = null, show = null, R = null, shooting = false, cv = $('c'), tool = 'star', mark = null, floor = false;
const gpu = () => R?.kind === 'gpu';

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
  if (mix.beside > .02 && place === 'hole') {
    const [, km, c] = BESIDE[O.hole], r = km / HOLES[O.hole].rs, C = camera(S, aspect()), s = mix.beside;
    const at = C.R.map((x, i) => -x * (r + 5.5) + C.U[i] * (r * .5 + 4));
    out.push([...at, r * s, ...c, O.hole === 'sgr' ? 1 : 0]);
  }
  for (const b of sights) out.push(...b.bodies(b));
  return out;
}
const aspect = () => innerWidth / innerHeight;

// Now and then a comet passes, a distant star explodes, or the gas flares up
let sights = [], nextSight = 14, nextFlare = 9;
function comet() {
  const a = Math.random() * 6.28, up = (Math.random() - .35) * 9, dir = nrm([Math.cos(a), (Math.random() - .5) * .3, Math.sin(a)]), side = nrm(cross(dir, [0, 1, 0])), miss = (Math.random() < .5 ? 1 : -1) * (6 + Math.random() * 7);
  return { age: 0, life: 13, bodies: b => {
    const x = -34 + b.age * 5.3, at = i => dir.map((d, j) => d * (x - i * 1.15) + side[j] * miss) .map((q, j) => j === 1 ? q + up : q), f = Math.min(1, b.age, b.life - b.age), n = 7;
    return Array.from({ length: n }, (_, i) => [...at(i), .16 + i * .1, 1.3 * f / (1 + i * 1.3), 2.5 * f / (1 + i * 1.3), 3 * f / (1 + i * 1.2), 2]);
  } };
}
function nova() {
  const C = camera(S, aspect()), n = nrm(C.F.map((x, i) => x + C.R[i] * (Math.random() - .5) * 1.1 + C.U[i] * (Math.random() - .5) * .7)).map(x => x * 37);
  return { age: 0, life: 9, bodies: b => { const f = ease(0, .5, b.age) * Math.exp(-Math.max(b.age - .5, 0) * .55); return [[...n, .5 + 1.3 * f, 9 * f, 9 * f, 11 * f, 2]]; } };
}
function wonders(dt) {
  sights = sights.filter(b => (b.age += dt) < b.life);
  if (!gpu() || trip || tour || place !== 'hole') return;
  if (O.comets && (nextSight -= dt) < 0) { nextSight = 22 + Math.random() * 26; if (S.r < 34) sights.push(Math.random() < .68 ? comet() : nova()); }
  if (O.flares && O.disk && (nextFlare -= dt) < 0) { nextFlare = 11 + Math.random() * 12; if (spots.length < 5) spots.push([innerEdge(O.spin) + .5 + Math.random() * 1.6, Math.random() * 6.28, S.t, .5 + Math.random() * .35]); }
}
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
    edge: trip ? DISK_OUT : mix.edge, wild: trip ? 1 : mix.wild, guide: trip ? 0 : mix.guide, stars: mix.stars * (touch ? .7 : 1), tint: TINTS[O.tint], mark: mark && !trip ? [...mark, 1] : [0, 0, 0],
    look: Math.max(LOOKS.indexOf(O.look), 0), flare: mix.flare, grain: O.grain, eyes: O.eyes ? Math.min(S.r * .011, .3) : 0,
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
    V.bodies = trip ? [] : [...bodies(), ...toys.bodies(20)].slice(0, 28);
    // What a journey changes in the scene
    const over = trip?.def.view?.(trip, S);
    if (over) { V.bodies = over.bodies || []; V.disk = over.disk ?? V.disk; V.jet = over.jet ?? V.jet; V.wild = over.wild ?? 1; V.stars *= over.stars ?? 1; V.gain *= over.gain ?? 1; }
    if (R.kind === 'gpu' && (scene === 'kerr' || mix.spin > .002)) {
      V.mode = 'kerr';
      if (S.fall) { const deep = 1 - ease(.04, .5, S.r); V.effort = 1 + .9 * deep; V.gain *= 1 + 1.6 * deep; }
      V.more = { uA: mix.spin * .5, uRH: horizon(mix.spin), uRI: innerEdge(mix.spin), uShift, ...frame(C, { F: C.straight, R: C.R, U: C.U }, mix.spin, S.k, S.fall, S.turn) };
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

const splash = (r, a, w = 1) => { spots.push([r, a, S.t, w]); if (spots.length > 8) spots.shift(); };
const buzz = ms => { if (touch) navigator.vibrate?.(ms); };
const toys = createToys(S, (what, d) => {
  if (what === 'land') { splash(d.r, d.a, d.kind * 10 + d.size); drop(d.size); buzz(18); found({ giant: 'giant', comet: 'comet' }[d.tool] || 'feed'); }
  else if (what === 'tick') tickSound(d.pitch);
  else if (what === 'frozen') { toast(t('clockStuck'), 6000); found('clock'); }
  else if (what === 'lap') { const vars = { n: d.laps, r: d.low.toFixed(1) }; toast(t(d.laps === 1 ? 'lap1' : 'laps', vars), 3000); chime(5); if (d.light) found('loop'); else if (d.laps >= 3) found('orbit'); }
  else if (what === 'lost') { toast(t('probeLost', { n: d.laps }), 4000); drop(.6); buzz(30); found('lost'); }
  else if (what === 'away') toast(t('probeAway', { r: d.low.toFixed(1) }), 4000);
  else if (what === 'lightAway') toast(t('lightAway', { a: lightTurn(d) }), 4000);
  else if (what === 'lightLost') toast(t('lightLost'), 4000);
});
// How far a beam was turned: the angle between its first and last direction, plus full circles
function lightTurn(q) {
  let sum = 0;
  for (let i = 8; i < q.path.length; i += 4) { const a = q.path[i - 8], b = q.path[i - 4], c = q.path[i], u = Math.atan2(b[2] - a[2], b[0] - a[0]), v = Math.atan2(c[2] - b[2], c[0] - b[0]); let d = v - u; d -= Math.round(d / 6.2831853) * 6.2831853; sum += d; }
  return Math.round(Math.abs(sum) * 57.29578);
}
const toss = (r, a, size = 1, what = 'star') => gpu() ? toys.toss(what, camera(S, aspect()), r, a, size) : (splash(r, a, size), drop());

// The point under the pointer: on the gas as [radius, angle], or anywhere in the plane of the disk
const screen = e => [(e.clientX * 2 - innerWidth) / innerHeight, (innerHeight - e.clientY * 2) / innerHeight];
function onDisk(e) {
  const C = camera(S, aspect()), [x, y] = screen(e);
  if (!O.disk) return null;
  return O.spin && gpu() ? pickSpin(C.pos, frame(C, { F: C.straight, R: C.R, U: C.U }, O.spin, S.k, 0), O.spin, S.k, innerEdge(O.spin), (x - S.shiftX) * C.tan, (y - S.shiftY) * C.tan) : pick(S, C, x, y, DISK_IN + .2, O.edge - 1);
}
function onPlane(e) { const C = camera(S, aspect()), [x, y] = screen(e), h = pick(S, C, x, y, 1.2, 32); return h && [h[0] * Math.cos(h[1]), 0, h[0] * Math.sin(h[1])]; }

// ---------- Journeys ----------

// Captions arrive word by word
const say = s => {
  const e = $('say');
  if (s) e.replaceChildren(...s.split(' ').flatMap((w, i) => { const x = document.createElement('span'); x.textContent = w; x.style.animationDelay = i * 55 + 'ms'; return i ? [' ', x] : [x]; }));
  e.style.opacity = s ? 1 : 0;
};
const MOOD = { fall: 'deep', dive: 'deep', worm: 'wonder', ride: 'drive', ring: 'wonder', birth: 'deep', tear: 'drive', end: 'last', pair: 'home' };
const TRIPS = ['birth', 'ride', 'tear', 'ring', 'fall', 'worm', 'pair', 'end'];
let queue = null;
async function startTrip(id) {
  const def = JOURNEYS[id];
  if (starting || (R.kind !== 'gpu' && def.scene)) return;
  if (show) endShow();
  if (tour) endTour();
  if (trip) endTrip(false);
  closeCard(); closePanels();
  if (def.scene) {
    starting = true; toast(t('getReady'), 0);
    try { await R.prepare(def.scene); } catch (e) { console.error(e); toast(t('fail')); return; } finally { starting = false; }
    toast('', 1);
  }
  setPaused(false); toys.clear(); sights = []; hideTip();
  trip = { id, def, t: 0, said: -1, moments: {}, saved: { ...O }, cam: { rT: Math.min(S.rT, 30), elT: S.elT } };
  apply({ ...O, k: 1, spin: 0, disk: true, dop: true, speed: 1, jet: false, star: false, grid: id === 'worm' ? false : O.grid }); mix.spin = 0;
  if (place !== 'hole') { place = 'hole'; S.r = 19; }
  Object.assign(S, { look: 0, pitch: 0, pitchT: 0, roll: 0, rollT: 0, turn: 0, fall: 0 });
  if (def.stays) place = id;
  trip.begin = structuredClone({ ...S });
  def.start(trip, S); S.azV = 0;
  body.classList.add('cinema'); label(); rows(def.rows); setMood(MOOD[id]);
  const lines = t('lines')[id];
  $('track').hidden = false; $('ticks').replaceChildren(...(def.line ? [] : lines).filter(x => x[1]).map(([at]) => { const i = document.createElement('i'); i.style.left = at / def.length * 100 + '%'; return i; }));
  shots.tripStarted();
  cv.focus({ preventScroll: true, focusVisible: false });
  if (id === 'pair' && !soundOn()) toast(t('soundOffer'), 7000, [t('soundOnBtn'), sound]);
}
// done: the journey played to its end. Otherwise the visitor stopped it.
function endTrip(done) {
  const { id, def, saved, cam } = trip, old = trip;
  trip = null; say(''); hum(100, 0); body.classList.remove('cinema'); $('track').hidden = true; setMood('home'); if (S.paused && !still) setPaused(false);
  shots.tripEnded(); if (done) { seen(id); found(id); } else queue = null;
  if (def.stays && done && !queue) { apply({ ...saved, grid: false }); label(); rows(def.rows); closing(old); return; }
  place = 'hole'; apply(saved); mix.spin = O.spin; mix.disk = +O.disk;
  Object.assign(S, { look: 0, lookT: 0, wide: 1, fall: 0, turn: 0, roll: 0, fade: still ? 1 : 0, r: done ? 60 : 30, rT: cam.rT, el: cam.elT, elT: cam.elT });
  label(); rows();
  if (done && queue) { if (queue.length) return startTrip(queue.shift()); queue = null; }
  if (done) closing(old);
}
function goHome() { place = 'hole'; closeCard(); Object.assign(S, { look: 0, lookT: 0, wide: 1, fade: still ? 1 : 0, r: 45, rT: 19, el: .13, elT: .13 }); label(); rows(); }
// Sounds and shakes at certain moments of a journey: [id, second, what]
const MOMENTS = [['fall', 13.5, () => swell(41, 7, .55)], ['fall', 27, () => swell(33, 6, .5)], ['worm', 13.6, () => swell(98, 6, .4)], ['pair', PAIR.T, () => { swell(36, 7, .7); buzz([60, 40, 140]); }], ['birth', 13.9, () => { swell(30, 9, .8); buzz([200]); }], ['tear', 14, () => swell(55, 6, .5)], ['ride', 8, () => swell(65, 6, .45)], ['ring', 9.5, () => swell(82, 6, .4)], ['end', 33.3, () => { swell(49, 8, .7); buzz([120]); }], ['dive', 22, () => swell(37, 8, .5)]];
function stepTrip(dt) {
  const { def } = trip, before = trip.t;
  trip.t += dt;
  def.step(trip, S, dt);
  for (const [id, at, what] of MOMENTS) if (id === trip.id && before < at && trip.t >= at) what();
  caption();
  if (trip.id === 'pair') { const p = trip.p, e = p.after; hum(p.pitch, e ? Math.exp(-e * 2.2) : .25 + .75 * ease(6, PAIR.T, trip.t)); }
  if (trip.t > def.length) endTrip(true);
}
function caption() {
  const { def } = trip, lines = t('lines')[trip.id]; let i = -1;
  if (def.line) i = def.line(trip, S); else lines.forEach((s, j) => { if (trip.t >= s[0]) i = j; });
  if (i !== trip.said) { trip.said = i; say(def.line ? lines[i] : lines[i]?.[1]); }
}
// Jump to another moment: play the journey again from its start, without drawing
function seek(to) {
  if (!trip) return;
  const { def } = trip;
  to = clamp(to, 0, def.length - .3);
  if (to < trip.t) { const keep = { paused: S.paused, real: S.real, mine: S.mine, home: S.home }; Object.assign(S, structuredClone(trip.begin), keep); trip.t = 0; def.start(trip, S); }
  while (to - trip.t > 1e-3) { const d = Math.min(.04, to - trip.t); trip.t += d; def.step(trip, S, d); S.t += d * 3.2; }
  trip.said = -2; caption(); showTrack(); R.cut?.();
}
function showTrack() { const p = trip.t / trip.def.length; $('track').style.setProperty('--p', p); if (document.activeElement !== $('seek') || !S.drag) $('seek').value = p; }
$('seek').oninput = e => seek(e.target.value * trip.def.length);
const allSeen = () => { try { return JSON.parse(store.get('seen')) || []; } catch { return []; } };
function seen(id) { const a = allSeen(); if (!a.includes(id)) { store.set('seen', JSON.stringify([...a, id])); badges(); } }
function badges() {
  const a = allSeen();
  for (const e of document.querySelectorAll('[data-go]')) {
    const id = e.dataset.go, def = JOURNEYS[id];
    e.classList.toggle('seen', a.includes(id));
    if (def && !e.querySelector('.time')) e.append(Object.assign(document.createElement('i'), { className: 'time', textContent: '0:' + String(Math.round(def.length)).padStart(2, '0') }));
  }
}
const nextTrip = id => { const a = allSeen(); return TRIPS.find(x => x !== id && !a.includes(x)) || TRIPS[(TRIPS.indexOf(id) + 1) % TRIPS.length]; };
const tripLink = async id => { try { await navigator.clipboard.writeText(`${location.origin}/?lang=${getLang()}#go=${id}`); toast(t('copiedTrip')); } catch { toast(t('copyFail')); } };
const named = () => '\u2068' + t('h_' + O.hole) + '\u2069';
function closing({ id, home }) {
  const to = nextTrip(id), again = [t('again2'), () => startTrip(id), ''], link = [t('linkTrip'), () => tripLink(id), ''], close = [t('close'), closeCard, 'quiet end'];
  const next = gpu() ? [[t('nextTrip', { j: t('j_' + to) }), () => startTrip(to), 'hot']] : [];
  if (id === 'dive') {
    const g = tideG(O.hole, 1), x = Math.cbrt(g / 10);
    const line = g < .1 ? t('endSoft', { hole: named() }) : x > 1 ? t('endHard', { hole: named(), x: lengthText(kmOf(O.hole, x)) }) : '';
    openCard('', t('endTitle'), [t('endTime', { a: Math.round(JOURNEYS.dive.length), b: timeText(home) }), line], [...next, again, link, close]);
  } else if (id === 'fall') openCard('', t('fallTitle'), [t('fallTime', { hole: named(), a: timeText(seconds(O.hole, 2 / 3)) }), t('fallNote')], [[t('viaWorm'), () => startTrip('worm'), 'hot'], again, link, close]);
  else if (id === 'worm') openCard('', t('wormTitle'), [t('wormText'), t('wormNote')], [[t('look'), closeCard, 'hot'], again, link, [t('home'), goHome, 'quiet end']]);
  else { const k = id === 'end' ? ['endTitle2', 'endText2', 'endNote2'] : [id + 'Title', id + 'Text', id + 'Note']; openCard('', t(k[0]), [t(k[1]), t(k[2])], [...next, again, link, close]); }
}

// ---------- The visitor's own picture as the sky ----------

let picture = null, starting = false;
function showPicture(source, width, height, flip) {
  stopCamera(); picture = { source, aspect: width / height, flip };
  picAxes = null; R.picture(source); if (tour) endTour(); if (place !== 'hole' && !trip) goHome();
  S.rT = clamp(S.rT, 12, 22); closeCard(); $('unpic').hidden = false; found('picture');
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
  if (show) endShow();
  closePanels(); setPaused(false); R.prepare?.('kerr'); toys.clear(); sights = []; hideTip();
  tour = { i: 0, saved: { ...O }, cam: { rT: S.rT, elT: S.elT } };
  body.classList.add('touring');
  goTo(0);
}
function goTo(i) {
  const s = stops()[i], n = stops().length, [title, text] = t('tourStops')[s.text];
  Object.assign(tour, { i, mark: s.mark, ring: !!s.ring, live: s.live, since: S.real });
  S.rT = s.r; S.elT = s.el; S.lookT = s.look || 0; S.pitchT = S.rollT = 0;
  apply({ ...START, hole: tour.saved.hole, temp: tour.saved.temp, flares: false, k: 1, spin: s.spin || 0, dop: true, disk: s.disk ?? true, grid: s.grid ?? false, jet: s.jet ?? tour.saved.jet, star: false, orbit: !still, speed: 1, expo: s.expo ?? 1 });
  const last = i === n - 1, buttons = [];
  if (last) { found('tour'); seen('tour'); }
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
  if (press?.grow) return;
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
  const open = !$('lab').hidden ? $('lab') : !$('trips').hidden ? $('trips') : !$('tools').hidden ? $('tools') : !$('snaps').hidden ? $('snaps') : !$('card').hidden ? $('card') : null;
  if (!open || trip) return;
  const b = open.getBoundingClientRect(), W = innerWidth, H = innerHeight;
  if (open.id === 'lab' && b.width < W * .7) goalX = (b.left > W / 2 ? -1 : 1) * Math.min(W - b.left, b.right) / H;
  else goalY = Math.min(.6, (H - b.top) / H * .85);
}

// ---------- Cards, toasts, panels ----------

function openCard(step, title, lines, buttons, mood = '') {
  $('card').className = 'panel ui ' + mood;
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
// The panels: the lab, the journeys, what to throw, and what to photograph. Only one is open at a time.
function openPanel(id, open) {
  const e = $(id), opener = $(id + 'Btn');
  if (open) { if (tour) endTour(); if (show) endShow(); closePanels(); closeCard(); hideTip(); if (id === 'trips') badges(); }
  else if (e.contains(document.activeElement)) opener.focus({ preventScroll: true });
  e.hidden = !open; opener.setAttribute('aria-expanded', open);
  body.classList.toggle('labbing', !$('lab').hidden);
}
const closePanels = () => { for (const id of ['lab', 'trips', 'tools', 'snaps']) if (!$(id).hidden) openPanel(id, false); };
const openLab = open => { if (open && trip) return; if (open && place !== 'hole') goHome(); openPanel('lab', open); };
function setPaused(p) {
  S.paused = p; body.classList.toggle('paused', p); sink(p);
  $('pause').dataset.l = p ? 'play' : 'pause';
  const s = t(p ? 'play' : 'pause'); $('pause').title = s; $('pause').setAttribute('aria-label', s);
}

// ---------- Settings ----------

const pct = v => Math.round(v * 100) + '%';
const FORMAT = { spin: pct, k: pct, temp: v => Number(v).toLocaleString('en-US') + ' K', speed: v => (v < 0 ? '−' : '') + '×' + Math.abs(+v).toFixed(1), expo: pct, glow: pct, flare: pct, grain: pct, stars: pct, wild: pct, edge: v => (+v).toFixed(1), lens: v => Math.round(35 / v) + ' mm' };
const CHOICES = { hole: Object.keys(HOLES), look: LOOKS, sky: SKIES, tint: Object.keys(TINTS) };
function set(key, v) {
  O[key] = v;
  if (key === 'k') S.k = v;
  if (key === 'spin' && v > 0) R?.prepare?.('kerr').catch(console.error);
  if (key === 'sky') R?.setSky?.(SKIES.indexOf(v));
  if (key === 'look') $('lookHelp').textContent = t('lh_' + v);
  if (CHOICES[key]) { const e = $(key).querySelector(`[value="${v}"]`); if (e) e.checked = true; return; }
  const e = $(key);
  if (!e) return;
  if (e.type === 'checkbox') e.checked = v;
  else { e.value = v; e.parentElement.querySelector('output').textContent = FORMAT[key](v); }
}
function apply(all) { for (const k in START) set(k, all[k]); describe(); }
const cpuSafe = o => gpu() ? o : { ...o, jet: false, star: false, spin: 0 };
function setHole(id) {
  set('hole', id); set('temp', HOLES[id].temp); set('disk', !HOLES[id].bare);
  if (R?.kind !== 'cpu') { set('jet', HOLES[id].jets); set('spin', HOLES[id].spin); }
  describe();
  const been = new Set((store.get('been') || '').split('.').filter(Boolean)).add(id);
  store.set('been', [...been].join('.')); if (been.size >= Object.keys(HOLES).length) found('holes');
}
// Warm the buttons with the colour of the gas (Planck's law, as in the shader)
function gasColour() {
  const w = [.62, .54, .455].map(l => 1 / (l ** 5 * (Math.exp(Math.min(14388 / (l * O.temp * .66), 60)) - 1))), top = Math.max(...w), tint = TINTS[O.tint];
  const c = w.map((x, i) => tint[3] ? tint[i] / Math.max(...tint.slice(0, 3)) : x / top).map(x => Math.round(255 * (.36 + .64 * Math.pow(x, .75))));
  root.style.setProperty('--gas', `rgb(${c.join(' ')})`);
}
function describe() {
  $('holeName').textContent = t('h_' + O.hole);
  $('fact').textContent = t('f_' + O.hole);
  $('size').textContent = lengthText(kmOf(O.hole, horizon(O.spin)));
  $('lap').textContent = timeText(seconds(O.hole, orbitTime(innerEdge(O.spin), O.spin)));
  setRoot({ earth: 1.335, gaia: 1.189, cyg: 1.122, gw: 1.059, sgr: 1, m87: .891, ton: .794, phx: .749 }[O.hole]);
  gasColour(); legend();
}
function legend() {
  const items = [...(O.guide ? [['c1', 'g_light'], ['c2', 'g_last'], ['c3', 'g_five']] : []), ...(O.beside ? [['c4', BESIDE[O.hole][0]]] : [])];
  $('legend').hidden = !items.length;
  $('legend').replaceChildren(...items.map(([c, k]) => Object.assign(document.createElement('li'), { className: c, textContent: t(k) })));
}
// Rows of buttons where one is chosen
function choices(box, name, ids, word, onpick) {
  for (const id of ids) {
    const l = document.createElement('label'), i = Object.assign(document.createElement('input'), { type: 'radio', name, value: id }), s = document.createElement('span');
    s.dataset.t = word + id; s.dir = 'auto'; i.onchange = () => onpick(id);
    l.append(i, s); $(box).append(l);
  }
}
choices('hole', 'hole', CHOICES.hole, 'h_', id => { setHole(id); touched(); });
choices('look', 'look', LOOKS, 'l_', id => { set('look', id); touched(); });
choices('sky', 'sky', SKIES, 's_', id => { set('sky', id); touched(); });
choices('tint', 'tint', CHOICES.tint, 'c_', id => { set('tint', id); describe(); touched(); });
choices('tool', 'tool', TOOLS, 'w_', id => setTool(id));
for (const id in PRESETS) { const b = Object.assign(document.createElement('button'), { type: 'button', onclick: () => { usePreset(id); touched(); } }); b.dataset.t = 'p_' + id; $('preset').append(b); }
function usePreset(id) { const h = HOLES[O.hole]; apply(cpuSafe({ ...START, reader: O.reader, hole: O.hole, temp: h.temp, spin: h.spin, jet: h.jets, ...PRESETS[id] })); }
for (const key in FORMAT) $(key).oninput = e => { set(key, +e.target.value); if (key === 'spin' || key === 'temp') describe(); touched(); };
for (const key of ['dop', 'grid', 'disk', 'jet', 'star', 'orbit', 'eyes', 'comets', 'flares', 'guide', 'beside', 'reader']) $(key).onchange = e => { set(key, e.target.checked); legend(); hideTip(); touched(); };
$('quality').onchange = e => { store.set('quality', e.target.value); R?.setQuality(e.target.value); };
$('saver').onchange = e => store.set('saver', e.target.checked ? '1' : '');
$('volume').oninput = e => { const v = +e.target.value; setVolume(v); store.set('volume', v); $('volume').parentElement.querySelector('output').textContent = pct(v); };

// Undo and redo for everything set by hand
let past = [], future = [], base = { ...O }, touchTimer;
const differ = (a, b) => Object.keys(START).some(k => a[k] !== b[k]);
function settle() { clearTimeout(touchTimer); if (differ(base, O)) { past.push(base); if (past.length > 60) past.shift(); future = []; base = { ...O }; } undoState(); }
function touched() { clearTimeout(touchTimer); touchTimer = setTimeout(settle, 450); }
function undoState() { $('undoBtn').disabled = !past.length; $('redoBtn').disabled = !future.length; }
function undo(back = true) {
  if (trip || tour || show) return;
  settle();
  const from = back ? past : future, to = back ? future : past;
  if (!from.length) return toast(t('noUndo'), 1400);
  to.push({ ...O }); base = from.pop(); apply(base); undoState();
}
$('undoBtn').onclick = () => undo(); $('redoBtn').onclick = () => undo(false);
$('reset').onclick = () => {
  settle(); const cam = { rT: S.rT, elT: S.elT };
  apply(START); touched(); recentre(); S.rT = 19; S.elT = .13; spots = []; toys.clear();
  toast(t('wasReset'), 6000, [t('undo'), () => { undo(); Object.assign(S, cam); }]);
};
const recentre = () => { S.lookT = S.pitchT = S.rollT = 0; };

// ---------- Links to an exact view ----------

const FLAGS = ['dop', 'grid', 'disk', 'jet', 'star', 'orbit', 'eyes', 'comets', 'flares', 'guide', 'beside'], RANGES = { k: [0, 1], spin: [0, .99], temp: [2600, 13000], speed: [-6, 6], expo: [.3, 2.5], glow: [0, 3], flare: [0, 3], grain: [0, 1], stars: [0, 3], edge: [6, 24], wild: [.3, 2.5], lens: [.35, 1.8] };
function viewCode() {
  const q = new URLSearchParams({ hole: O.hole, r: S.rT.toFixed(2), az: (S.az % (2 * Math.PI)).toFixed(3), el: S.elT.toFixed(3) });
  for (const k in RANGES) if (O[k] !== START[k]) q.set(k, O[k]);
  for (const k of ['look', 'sky', 'tint']) if (O[k] !== START[k]) q.set(k, O[k]);
  for (const [k, v] of [['side', S.lookT], ['up', S.pitchT], ['roll', S.rollT]]) if (Math.abs(v) > .001) q.set(k, v.toFixed(3));
  q.set('on', FLAGS.filter(k => O[k]).join('.'));
  return q.toString();
}
const link = () => location.origin + '/?lang=' + getLang() + '#' + viewCode();
function readView(code) {
  const q = new URLSearchParams(code), n = (k, a, b, d) => { const x = parseFloat(q.get(k)); return Number.isFinite(x) ? clamp(x, a, b) : d; };
  if (!q.has('hole')) return false;
  const o = { ...START, reader: O.reader };
  for (const k in CHOICES) if (CHOICES[k].includes(q.get(k))) o[k] = q.get(k);
  for (const k in RANGES) o[k] = n(k, ...RANGES[k], o[k]);
  if (q.has('on')) { const on = q.get('on').split('.'); for (const k of FLAGS) o[k] = on.includes(k); }
  S.rT = n('r', 1.6, 60, 19); S.az = n('az', -7, 7, .5); S.el = S.elT = n('el', -1.5, 1.5, .13);
  S.lookT = n('side', -3.2, 3.2, 0); S.pitchT = n('up', -1.4, 1.4, 0); S.rollT = n('roll', -3.2, 3.2, 0);
  apply(cpuSafe(o)); return true;
}
async function share() {
  const id = trip?.id || (show ? 'show' : place === 'worm' && 'worm'), url = id ? `${location.origin}/?lang=${getLang()}#go=${id}` : link();
  if (touch && navigator.share) { try { await navigator.share({ title: t('title'), url }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(url); toast(t(id ? 'copiedTrip' : 'copied')); }
  catch { history.replaceState(null, '', url); toast(t('copyFail'), 5000); }
}

const shots = createCapture({
  cv: () => cv, ready: () => !!R && !shooting, toast, found: id => found(id),
  hold(on) { shooting = on; last = performance.now(); },
  name: () => place === 'worm' ? 'wormhole' : trip?.id || O.hole,
  facts: () => ({ title: place === 'worm' ? t('j_worm') : trip ? t('j_' + trip.id) : t('h_' + O.hole), rows: [[t('size'), lengthText(kmOf(O.hole, horizon(O.spin)))], [t('dist'), S.r.toFixed(1) + ' ' + t('radii')], [t('lap'), timeText(seconds(O.hole, orbitTime(innerEdge(O.spin), O.spin)))], [t('spin'), pct(O.spin)]] }),
  render(asp, progress) { if (!trip) S.fade = 1; /* never a half-faded picture */ const saved = [S.shiftX, S.shiftY]; S.shiftX = S.shiftY = 0; const V = view(camera(S, asp)); V.mark = [0, 0, 0]; [S.shiftX, S.shiftY] = saved; return R.photo(V, progress, asp); },
});
const snap = id => { closePanels(); if (id === 'video') shots.video(); else if (id === 'film') { shots.filmNext(); openPanel('trips', true); toast(t('filmTripOn'), 5000, [t('undo'), shots.cancelFilm]); } else shots.photo(id); };

// ---------- My views ----------

let wantThumb = null;
const views = () => { try { return JSON.parse(store.get('views')) || []; } catch { return []; } };
function listViews() {
  $('views').replaceChildren(...views().map((v, i) => {
    const d = document.createElement('div'), see = Object.assign(document.createElement('button'), { type: 'button', className: 'see', title: t('open'), onclick: () => { settle(); readView(v.code); touched(); S.fade = still ? 1 : .15; } }), del = Object.assign(document.createElement('button'), { type: 'button', className: 'del', textContent: '×', title: t('drop'), onclick: () => { const old = views(), a = old.filter((_, j) => j !== i); store.set('views', JSON.stringify(a)); listViews(); toast(t('undone'), 5000, [t('undo'), () => { store.set('views', JSON.stringify(old)); listViews(); }]); } });
    see.setAttribute('aria-label', `${t('open')} ${i + 1}`); del.setAttribute('aria-label', `${t('drop')} ${i + 1}`);
    see.append(Object.assign(new Image(), { src: v.img, alt: '' })); d.append(see, del); return d;
  }));
}
$('keep').onclick = () => {
  if (views().length >= 6) return toast(t('viewsFull'), 4000);
  wantThumb = img => { store.set('views', JSON.stringify([...views(), { code: viewCode(), img }])); listViews(); toast(t('kept')); };
  if (R.kind === 'gpu') R.wakeUp();
};
function takeThumb() { const c = Object.assign(document.createElement('canvas'), { width: 240, height: 150 }), a = Math.max(240 / cv.width, 150 / cv.height); c.getContext('2d').drawImage(cv, (240 - cv.width * a) / 2, (150 - cv.height * a) / 2, cv.width * a, cv.height * a); const done = wantThumb; wantThumb = null; done(c.toDataURL('image/jpeg', .8)); }

// ---------- Logbook ----------

const allFound = () => { try { return JSON.parse(store.get('found')) || []; } catch { return []; } };
function found(id) {
  const a = allFound();
  if (!FINDS.includes(id) || a.includes(id)) return;
  store.set('found', JSON.stringify([...a, id]));
  setTimeout(() => { if (!trip && !show) toast(t('found', { d: t('finds')[id][0] }), 4200, [t('book'), openBook]); chime(4); }, id === 'clock' ? 5200 : 1500);
}
function openBook() {
  closePanels(); const a = allFound();
  $('bookLine').textContent = t('bookLine', { n: a.length, m: FINDS.length });
  $('finds').replaceChildren(...FINDS.map(id => { const [name, how] = t('finds')[id], l = document.createElement('li'), got = a.includes(id); l.className = got ? 'got' : ''; l.append(Object.assign(document.createElement('b'), { textContent: name }), Object.assign(document.createElement('small'), { textContent: how })); if (!got) l.setAttribute('aria-label', `${name}. ${how}. ${t('bookHint')}`); return l; }));
  $('book').showModal();
}
$('book').onclick = e => { if (e.target === $('book')) $('book').close(); };

// ---------- True or false ----------

function startQuiz() { if (trip) endTrip(false); if (tour) endTour(); if (show) endShow(); if (place !== 'hole') goHome(); closePanels(); ask(0, 0); }
function ask(i, score) {
  const n = QUIZ.length;
  if (i === n) { if (score === n) found('quiz'); return openCard('', t('quizEnd', { n: score, m: n }), [t(score === n ? 'quizAll' : 'quizMore')], [[t('quizAgain'), startQuiz, 'hot'], [t('close'), closeCard, 'quiet end']]); }
  const [truth, look] = QUIZ[i], [q, why] = t('quizQ')[i]; S.rT = look.r; S.elT = look.el; recentre();
  const step = `${i + 1} ${t('step')} ${n}`, answer = a => { const ok = a === truth; chime(ok ? 4 : 11); buzz(ok ? 15 : 60); openCard(step, t(ok ? 'right' : 'wrong'), [why], [[t('next'), () => ask(i + 1, score + ok), 'hot'], [t('close'), closeCard, 'quiet end']], ok ? 'good' : 'bad'); };
  openCard(step, q, [], [[t('yes'), () => answer(true), ''], [t('no'), () => answer(false), ''], [t('close'), closeCard, 'quiet end']]);
}

// ---------- Sit back: a show that runs by itself ----------

function startShow() {
  if (trip) endTrip(false); if (tour) endTour(); if (place !== 'hole') goHome();
  closePanels(); closeCard(); toys.clear(); hideTip(); setPaused(false); R.prepare('kerr');
  show = { i: Math.random() * SHOW.length | 0, t: 99, saved: { ...O }, cam: { rT: S.rT, elT: S.elT }, fact: 0 };
  body.classList.add('cinema', 'show'); setMood('wonder'); toast(t('sitOut'), 4000);
  if (!soundOn()) setTimeout(() => { if (show) toast(t('soundOffer'), 5000, [t('soundOnBtn'), sound]); }, 4200);
}
const SHOT = 15;
function stepShow(dt) {
  show.t += dt;
  if (show.t > SHOT) {
    const [hole, r, el, drift, o] = SHOW[show.i = (show.i + 1) % SHOW.length], h = HOLES[hole];
    apply({ ...START, hole, temp: h.temp, spin: h.spin, jet: h.jets, orbit: false, ...o });
    for (const k of ['spin', 'dop', 'grid', 'disk', 'jet', 'star', 'guide', 'beside', 'edge', 'wild', 'stars', 'flare']) mix[k] = +O[k];
    Object.assign(show, { t: 0, r, drift }); recentre(); S.r = r * 1.12; S.rT = r * .9; S.el = el; S.elT = el * .8 + .02; S.az = Math.random() * 6.28; S.look = S.pitch = S.roll = 0; spots = [];
    say(show.i % 2 ? t('facts')[(show.fact++) % 6] : t('h_' + hole)); setTimeout(() => { if (show) say(''); }, 8500);
  }
  S.r += (S.rT - S.r) * dt * .09; S.el += (S.elT - S.el) * dt * .1; S.az += show.drift * dt; S.look = .1 * Math.sin(show.t * .2);
  S.fade = Math.min(ease(0, 1.6, show.t), 1 - ease(SHOT - 1.2, SHOT, show.t));
}
function endShow() {
  const { saved, cam } = show; show = null; body.classList.remove('cinema', 'show'); say(''); setMood('home');
  apply(saved); Object.assign(S, cam, { look: 0, fade: still ? 1 : 0 });
}
// Somewhere nobody has been: random, but always a good-looking picture
function lucky() {
  if (trip) return; if (tour) endTour(); if (show) endShow(); if (place !== 'hole') goHome();
  closePanels(); closeCard(); settle();
  const one = a => a[Math.random() * a.length | 0], r = (a, b) => a + Math.random() * (b - a), id = one(['sgr', 'cyg', 'm87', 'ton', 'phx']);
  apply(cpuSafe({ ...START, reader: O.reader, hole: id, temp: Math.round(r(3000, 11000) / 100) * 100, spin: one([0, 0, .6, .95, .99]), jet: Math.random() < .4, sky: one(SKIES), tint: one(['none', 'none', 'none', 'rose', 'emerald', 'violet', 'ice']), look: one(['natural', 'natural', 'natural', 'natural', 'silver', 'infra', 'map', 'dots']), wild: +r(.6, 2).toFixed(2), edge: Math.round(r(10, 20)), flare: +r(0, 1.5).toFixed(2), glow: +r(.7, 1.8).toFixed(2), expo: +r(.75, 1).toFixed(2), star: Math.random() < .3 }));
  S.rT = r(7, 24); S.elT = one([r(.04, .2), r(.2, .6), r(.9, 1.3), -r(.08, .4)]); S.az += r(1, 4); S.fade = still ? 1 : .1; recentre(); S.rollT = r(-.35, .35); touched();
}

// ---------- Read-outs ----------

const HOME_ROWS = ['dist', 'clock', 'tide', 'visit'];
const span = s => { const m = Math.floor(s / 60), h = Math.floor(m / 60); return (h ? h + ':' + String(m % 60).padStart(2, '0') : m) + ':' + String(Math.floor(s % 60)).padStart(2, '0'); };
const raise = n => String(n).replace(/\d/g, d => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]);
let shownRows = HOME_ROWS;
const VALUE = {
  dist: () => [S.r.toFixed(S.r < 2 ? 3 : 1) + ' ' + t('radii'), lengthText(kmOf(O.hole, S.r))],
  clock: g => { const m = g * 60, h = Math.floor(m / 60); return [`${h}:${String(Math.floor(m - h * 60)).padStart(2, '0')} ${t('hours')}`]; },
  tide: () => [tideText(tideG(O.hole, S.r))],
  visit: () => [span(S.mine), span(S.home)],
  speedNow: () => [Math.round(S.turn * Math.sqrt(.5 / Math.max(S.r - 1, .6)) * 100) + '% ' + t('ofLight')],
  stage: () => { const x = trip.t; return [t(x < 5.5 ? 'st_burn' : x < 13 ? 'st_old' : x < 13.9 ? 'st_fall' : x < 23 ? 'st_boom' : 'st_hole')]; },
  core: () => { const x = trip.t; return [x > 13.9 ? t('beyond') : Math.round(40 * Math.pow(250, ease(3, 13.8, x))).toLocaleString('en-US') + ' ' + t('mdeg')]; },
  starAt: () => [trip.bits ? t('torn') : Math.hypot(...trip.head.x).toFixed(1) + ' ' + t('radii')],
  pull: () => { const b = trip.bits ? Math.min(...trip.bits.map(q => Math.hypot(...q.x))) : Math.hypot(...trip.head.x); trip.near = Math.min(trip.near || 99, b); return [t('times', { n: Math.round((22 / trip.near) ** 3).toLocaleString('en-US') })]; },
  year: () => ['10' + raise(Math.round(READ.year(trip)))],
  starsLeft: () => { const p = 1 - ease(8, 20, trip.t); return [p > .005 ? pct(p) : t('none')]; },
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
    if (id === 'tide' || id === 'visit') a.className = b.className = 'wide';
    a.dataset.row = b.dataset.row = id;
    return [a, b];
  }));
  readOut(gamma(S.r, S.k));
}
function readOut(g) {
  [...$('hud').querySelectorAll('dd')].forEach((e, i) => VALUE[shownRows[i]](g).forEach((s, j) => { if (e.children[j].textContent !== s) e.children[j].textContent = s; }));
  $('hud').querySelector('dd[data-row=tide]')?.classList.toggle('deadly', tideG(O.hole, S.r) > 10);
  if (document.activeElement !== $('depth') || !S.gauging) $('depth').value = Math.log(S.r * 2) / 4.7875;
}
// The scale under the numbers can be dragged: horizon, light ring, last safe orbit, edge of the disk
['g0', 'g1', 'g2', 'g3'].forEach((c, i) => { document.querySelector('.' + c).style.left = Math.log([1, 1.5, 3, 13.5][i] * 2) / 4.7875 * 100 + '%'; });
$('depth').oninput = e => { if (!trip && !tour && place === 'hole') S.rT = clamp(Math.exp(e.target.value * 4.7875) / 2, 1.6, 60); };
$('depth').onpointerdown = () => { S.gauging = true; }; addEventListener('pointerup', () => { S.gauging = false; });

// ---------- Main loop ----------

let last = 0, tick = 0;
function step(dt) {
  S.real += dt;
  if (!S.paused) { S.mine += dt; S.home += dt * gamma(S.r, S.k); }
  if (trip) { if (!S.paused) stepTrip(dt); if (trip) showTrack(); S.shiftX *= Math.exp(-dt * 3); S.shiftY *= Math.exp(-dt * 3); }
  else if (show) { stepShow(dt); S.shiftX *= Math.exp(-dt * 3); S.shiftY *= Math.exp(-dt * 3); }
  else {
    if (!tour) { S.off += ((floor ? 1 : 0) - S.off) * (1 - Math.exp(-dt * 7)); if (S.off < .003 && !floor) S.off = 0; S.k = O.k * (1 - S.off); if (S.off > .9) found('off'); }
    const e = 1 - Math.exp(-dt * (S.gliding ? .85 : S.r > S.rT * 1.5 && !tour ? 1.5 : tour ? 1.6 : 5));
    S.r += (S.rT - S.r) * e; S.el += (S.elT - S.el) * e; S.look += (S.lookT - S.look) * e; S.pitch += (S.pitchT - S.pitch) * e; S.roll += (S.rollT - S.roll) * e; S.l += (S.lT - S.l) * e;
    S.az += S.azV * dt; S.azV *= Math.exp(-dt * 3);
    if (O.orbit && !S.drag && !S.paused && place === 'hole') S.az += dt * .018;
    S.shiftX += (goalX - S.shiftX) * e; S.shiftY += (goalY - S.shiftY) * e;
    if (Math.abs(goalX - S.shiftX) + Math.abs(goalY - S.shiftY) < 1e-4) { S.shiftX = goalX; S.shiftY = goalY; }
    if (S.fade < 1) S.fade = still ? 1 : Math.min(1, S.fade + dt * .9);
    for (const [now, goal] of [['r', 'rT'], ['el', 'elT'], ['look', 'lookT'], ['pitch', 'pitchT'], ['roll', 'rollT'], ['l', 'lT']]) if (Math.abs(S[goal] - S[now]) < 1e-4) S[now] = S[goal];
    if (Math.abs(S.azV) < 1e-4) S.azV = 0;
  }
  for (const k in mix) {
    const goal = +O[k] * ((k === 'star' || k === 'beside') && trip ? 0 : 1);
    mix[k] += (goal - mix[k]) * (1 - Math.exp(-dt * 5));
    if (Math.abs(goal - mix[k]) < .004) mix[k] = goal;
  }
  S.lens = trip || tour ? 1 : mix.lens;
  tour?.live?.(S.real - tour.since);
  const g = gamma(S.r, S.k);
  if (!S.paused) { const before = S.t; S.t += dt * 3.2 * O.speed * Math.min(S.fall || S.turn ? 1 : g, 9); toys.step(dt); wonders(dt); laps(before); }
  spots = spots.filter(s => S.t - s[2] < 150 && s[2] - S.t < 60);
  if (tick++ % 6 === 0) {
    findRoom();
    readOut(g);
    tune(S.fall ? 1 + 2 * (1 - Math.min(S.r / 6, 1)) : place === 'worm' ? 1 : g, place === 'worm' ? 6 : S.r);
  }
}
// A soft note each time a glowing patch passes in front of the visitor
function laps(before) {
  if (!soundOn() || trip) return;
  for (const [r, a] of spots) { const w = Math.sqrt(.5 / r ** 3), at = s => Math.floor((a + w * s - S.az) / 6.2831853); if (at(S.t) !== at(before)) chime(r); }
}
let shown = false;
function loop(now) {
  requestAnimationFrame(loop);
  if (shooting || !R) return;
  if ($('saver').checked && now - last < 31) return;
  gamepad();
  if (R.warmUp()) { last = now; return; }
  if (R.busy()) return;
  const ms = now - last;
  last = now;
  step(Math.min(ms / 1000, .1));
  const C = camera(S, aspect());
  R.draw(view(C)); if (wantThumb) takeThumb(); drawMarks(C); if (!$('saver').checked) R.pace(ms);
  if (!shown) { shown = true; $('load').classList.add('done'); }
}

// ---------- Input ----------

const pts = new Map();
let moved = 0, pinch = 0, two = 0;
const zoom = f => {
  if (trip || tour || show) return;
  if (place === 'worm') S.lT = clamp(S.lT - Math.cos(S.lookT) * (Math.abs(S.lT) + 1.2) * (1 - f), -24, 22);
  else S.rT = clamp(1 + (S.rT - 1) * f, 1.6, 60);
};
const turn = (x, y) => { if (trip || show) return; S.az += x; S.elT = clamp(S.elT + y, -1.5, 1.5); };
// Look away from the hole without moving
const lookAside = (x, y) => { if (trip || tour || show || place !== 'hole') return; S.lookT = clamp(S.lookT + x, -3.2, 3.2); S.pitchT = clamp(S.pitchT + y, -1.4, 1.4); };
let hinted = false, press = null;
const fadeHint = () => { if (!hinted) { hinted = true; setTimeout(() => { $('hint').style.opacity = 0; }, 6000); setTimeout(nextFact, 26000); } };
let fact = 0;
function nextFact() { if (!document.hidden && !trip && !tour && !show && !S.paused) { const list = t('facts').slice(0, touch ? 6 : 8); $('hint').textContent = list[fact++ % list.length]; $('hint').style.opacity = 1; setTimeout(() => { $('hint').style.opacity = 0; }, 9000); } setTimeout(nextFact, 40000); }
const aims = () => gpu() && (tool === 'probe' || tool === 'light');
function setTool(id) {
  tool = id; $('tool').querySelector(`[value=${id}]`).checked = true; $('toolHelp').textContent = t('wh_' + id); store.set('tool', id);
  if (aims() && Math.abs(S.elT) < .6) S.elT = .75;
}
const idle = () => !trip && !tour && !show && place === 'hole';

// Point at the gas to read it
let tipTimer, tipAt = 0;
function hideTip() { clearTimeout(tipTimer); mark = null; $('tip').classList.remove('on'); }
function readGas(e) {
  if (!O.reader || !idle() || !gpu() || S.drag || e.buttons || performance.now() - tipAt < 60) return;
  tipAt = performance.now(); clearTimeout(tipTimer);
  const h = onDisk(e);
  if (!h) return hideTip();
  mark = h;
  if ($('tip').classList.contains('on')) showTip(e, h); else tipTimer = setTimeout(() => showTip(e, h), 260);
}
function showTip(e, [r]) {
  const tip = $('tip'), v = Math.sqrt(.5 / Math.max(r - 1, .3));
  tip.textContent = `${t('aimR', { r: r.toFixed(1) })} ${t('atSpeed', { v: Math.round(Math.min(v, .99) * 100) })}\n${t('lapIs', { t: timeText(seconds(O.hole, orbitTime(r, O.spin))) })}`;
  tip.classList.add('on');
  const w = tip.offsetWidth, x = e.clientX + 20 + w > innerWidth - 8 ? e.clientX - 20 - w : e.clientX + 20;
  tip.style.transform = `translate(${x}px,${Math.min(e.clientY + 18, innerHeight - 80)}px)`;
}
// Holding the pointer down makes a bigger star
const SVG = 'http://www.w3.org/2000/svg';
function growRing() {
  if (!press?.grow) return;
  const age = (performance.now() - press.at) / 1000, size = press.size = 1 + 2.2 * ease(.35, 1.9, age), svg = $('marks');
  if (!svg.firstChild) svg.append(document.createElementNS(SVG, 'circle'));
  const c = svg.firstChild; c.setAttribute('class', 'grow'); c.setAttribute('cx', press.x); c.setAttribute('cy', press.y); c.setAttribute('r', age < .35 ? 0 : 9 + size * 11); svg.classList.add('live');
  press.frame = requestAnimationFrame(growRing);
}
function stopGrow() { if (press?.frame) cancelAnimationFrame(press.frame); if (press) press.grow = false; const svg = $('marks'); svg.classList.remove('live'); svg.firstChild?.removeAttribute('class'); svg.firstChild?.setAttribute('r', 0); }
let twoAt = null;
function listen() {
  cv.addEventListener('contextmenu', e => e.preventDefault());
  cv.addEventListener('pointerleave', hideTip);
  cv.addEventListener('pointerdown', e => {
    cv.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (skipIntro()) { pts.delete(e.pointerId); return; }
    if (show) { endShow(); pts.delete(e.pointerId); return; }
    if (pts.size === 1) moved = 0; else { moved = 99; two = performance.now(); stopGrow(); toys.aim(); press = null; twoAt = null; }
    S.drag = true; pinch = 0; fadeHint(); hideTip();
    if (pts.size > 1) return;
    press = { x: e.clientX, y: e.clientY, at: performance.now(), size: 1, side: e.button === 2 || e.shiftKey };
    if (press.side || !idle() || e.button) return;
    if (aims()) { press.from = onPlane(e); if (!press.from) toast(t('aimPlane'), 1800); }
    else if (tool !== 'clock') { press.grow = !!onDisk(e); growRing(); }
  });
  cv.addEventListener('pointermove', e => {
    const o = pts.get(e.pointerId);
    if (!o) return e.pointerType === 'mouse' ? readGas(e) : undefined;
    const dx = e.clientX - o[0], dy = e.clientY - o[1];
    pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (pts.size === 2) {
      const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      if (pinch) { zoom(pinch / d); if (Math.abs(d - pinch) > 1.5) two = 0; }
      if (twoAt) { const x = m[0] - twoAt[0], y = m[1] - twoAt[1]; if (Math.hypot(x, y) > 1.5) two = 0; lookAside(-x * .003, y * .003); }
      pinch = d; twoAt = m; return;
    }
    moved += Math.hypot(dx, dy);
    if (trip || !press) return;
    if (press.from) { const to = onPlane(e); if (to) toys.aim(tool, press.from, to); return; }
    if (moved > 6 && press.grow) stopGrow();
    if (press.side || e.shiftKey) { lookAside(-dx * .003, dy * .003); return; }
    if (moved > 6 || !press.grow) { turn(dx * .005, dy * .005); S.azV = dx * .12; }
  });
  const lift = e => {
    if (!pts.delete(e.pointerId)) return;
    pinch = 0; twoAt = null; S.drag = pts.size > 0;
    const p = press; stopGrow(); press = null;
    if (e.type !== 'pointerup') { toys.aim(); return; }
    if (p?.from) { if (!toys.launch()) toast(t('wh_' + tool), 3500); return; }
    if (!pts.size && two && performance.now() - two < 350) { two = 0; bare(!body.classList.contains('bare')); return; }
    if (moved < 6 && idle() && p && !p.side && !e.button) {
      if (tool === 'clock' && gpu()) { toys.dropClock(camera(S, aspect())); toast(t('clockGo'), 3500); return; }
      const h = onDisk(e);
      if (h) toss(...h, p.size, aims() ? 'star' : tool); else if (O.disk && !picture) toast(t('missed'), 1600);
    }
  };
  cv.addEventListener('pointerup', lift); cv.addEventListener('pointercancel', lift);
  cv.addEventListener('wheel', e => { e.preventDefault(); fadeHint(); hideTip(); if (skipIntro()) return; if (show) return endShow(); zoom(Math.exp(clamp(e.deltaY * (e.deltaMode ? 30 : 1), -120, 120) * .0012)); }, { passive: false });
}

// A game controller: left stick orbits, right stick looks aside, triggers move, A throws, B leaves, Y surprises
let padWas = [];
function gamepad() {
  const p = navigator.getGamepads?.().find?.(Boolean);
  if (!p) return;
  const [x = 0, y = 0, u = 0, v = 0] = p.axes.map(a => Math.abs(a) < .14 ? 0 : a), down = i => p.buttons[i]?.value || 0, hit = i => down(i) > .5 && !padWas[i];
  if (x || y) turn(x * .035, y * .025);
  if (u || v) lookAside(u * .03, -v * .025);
  if (down(6) || down(7)) zoom(1 + (down(6) - down(7)) * .022);
  if (hit(0) && idle() && O.disk) toss(4 + Math.random() * 7, Math.random() * 6.28, 1, aims() ? 'star' : tool);
  if (hit(1)) leave(); if (hit(3)) lucky(); if (hit(9)) mainButton(); if (hit(2)) cycleLook(); if (hit(10) || hit(11)) recentre();
  padWas = p.buttons.map(b => b.value > .5);
}

// Moving the phone moves the view
let tilting = false, tilt0 = null;
async function tiltOn() {
  if (tilting) { tilting = false; $('tilt').classList.remove('hot'); recentre(); return; }
  try { if (window.DeviceOrientationEvent?.requestPermission && await DeviceOrientationEvent.requestPermission() !== 'granted') throw 0; } catch { return toast(t('tiltNo')); }
  tilting = true; tilt0 = null; $('tilt').classList.add('hot');
  setTimeout(() => { if (tilting && !tilt0) { tilting = false; $('tilt').classList.remove('hot'); toast(t('tiltNo')); } }, 1500);
}
addEventListener('deviceorientation', e => {
  if (!tilting || e.beta === null || !idle()) return;
  const flat = Math.abs(screen_angle()) === 90, a = flat ? e.beta * Math.sign(screen_angle()) : e.gamma, b = flat ? -e.gamma * Math.sign(screen_angle()) : e.beta;
  tilt0 ||= [a, b]; S.lookT = clamp((a - tilt0[0]) * .02, -1.2, 1.2); S.pitchT = clamp((b - tilt0[1]) * .015, -.7, .7);
});
const screen_angle = () => window.screen.orientation?.angle === 270 ? -90 : window.screen.orientation?.angle || 0;
function bare(on) { body.classList.toggle('bare', on); if (on) { closePanels(); toast(t('hidden'), 3500); } }
const fullscreen = () => { const p = document.fullscreenElement ? document.exitFullscreen() : root.requestFullscreen?.(); if (p) p.catch(() => toast(t('noFull'))); else if (!root.requestFullscreen) toast(t('noFull')); };
const sound = () => $('snd').setAttribute('aria-pressed', toggleSound());
// The main button: opens the journeys, or leads out of the current one
const mainButton = () => { if (trip) endTrip(false); else if (place === 'worm') goHome(); else openPanel('trips', $('trips').hidden); };
const go = id => id === 'tour' ? startTour() : id === 'photo' ? pictureCard() : startTrip(id);
const pause = () => { setPaused(!S.paused); toast(S.paused ? t('pausedMsg') : t('play'), 1200); };
const cycleLook = () => { if (!gpu()) return; set('look', LOOKS[(LOOKS.indexOf(O.look) + 1) % LOOKS.length]); toast(t('l_' + O.look), 1500); touched(); };
const leave = () => { if (trip) endTrip(false); else if (show) endShow(); else if (tour) endTour(); else if (['lab', 'trips', 'tools', 'snaps'].some(id => !$(id).hidden)) closePanels(); else closeCard(); };
const freeze = on => { if (on && !idle()) return; floor = on; $('grav').classList.toggle('on', on); };

// Letters go by key position, so they also work with a Hebrew keyboard layout
const KEYS = {
  KeyJ: () => { if (!trip) openPanel('trips', $('trips').hidden); }, KeyD: () => trip ? endTrip(false) : startTrip(gpu() ? 'fall' : 'dive'), KeyT: startTour, KeyL: () => openLab($('lab').hidden),
  KeyP: () => shots.photo(), KeyV: () => shots.video(), KeyM: () => sound(), KeyF: () => fullscreen(), KeyH: () => bare(!body.classList.contains('bare')),
  KeyK: cycleLook, KeyR: lucky, KeyB: openBook, KeyI: () => { if (gpu()) startShow(); }, KeyC: recentre, KeyX: () => { if (idle() && gpu()) { setTool(TOOLS[(TOOLS.indexOf(tool) + 1) % TOOLS.length]); toast(t('w_' + tool) + ': ' + t('wh_' + tool), 3500); } },
};
addEventListener('keydown', e => {
  if (!R || document.querySelector('dialog[open]')) return;
  if ((e.ctrlKey || e.metaKey) && !e.altKey && (e.code === 'KeyZ' || e.code === 'KeyY')) { e.preventDefault(); undo(e.code === 'KeyZ' && !e.shiftKey); return; }
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const tag = e.target.tagName, field = tag === 'INPUT' || tag === 'SELECT', k = e.key;
  if (skipIntro()) { e.preventDefault(); return; }
  if (show) { endShow(); e.preventDefault(); return; }
  if (k === 'Escape') { leave(); return; }
  if (field && (k.startsWith('Arrow') || k === ' ' || tag === 'SELECT')) return;
  if ((tag === 'BUTTON' || tag === 'SUMMARY') && k === ' ') return;
  if (trip && (k === 'ArrowLeft' || k === 'ArrowRight')) seek(trip.t + (k === 'ArrowRight' ? 5 : -5));
  else if (e.shiftKey && k.startsWith('Arrow')) lookAside(k === 'ArrowLeft' ? -.12 : k === 'ArrowRight' ? .12 : 0, k === 'ArrowUp' ? .1 : k === 'ArrowDown' ? -.1 : 0);
  else if (k === 'ArrowLeft') S.azV = -1.2; else if (k === 'ArrowRight') S.azV = 1.2;
  else if (k === 'ArrowUp') turn(0, .12); else if (k === 'ArrowDown') turn(0, -.12);
  else if (k === '+' || k === '=') zoom(.85); else if (k === '-' || k === '_') zoom(1.18);
  else if (k === ' ') { if (!e.repeat) pause(); }
  else if (k === '?' ) $('about').showModal();
  else if (e.code === 'Period' && S.paused) { S.paused = false; step(1 / 20); S.paused = true; }
  else if (e.code === 'KeyG') freeze(true);
  else if (e.code === 'KeyQ' || e.code === 'KeyE') { if (idle()) S.rollT = clamp(S.rollT + (e.code === 'KeyQ' ? .08 : -.08), -3.14, 3.14); }
  else if (/^Digit[1-8]$/.test(e.code)) { if (idle()) { setHole(CHOICES.hole[e.code[5] - 1]); touched(); toast(t('h_' + O.hole), 1500); } }
  else if (KEYS[e.code]) { if (!e.repeat) KEYS[e.code](); }
  else return;
  e.preventDefault();
});
addEventListener('keyup', e => { if (e.code === 'KeyG') freeze(false); });
addEventListener('blur', () => freeze(false));
$('grav').onpointerdown = () => freeze(true);
for (const e of ['pointerup', 'pointercancel']) addEventListener(e, () => freeze(false));
$('grav').onkeydown = e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); freeze(true); } }; $('grav').onkeyup = () => freeze(false);

// In full screen the controls step aside while the mouse rests
let idleTimer;
function wake() {
  body.classList.remove('idle'); clearTimeout(idleTimer);
  if (document.fullscreenElement) idleTimer = setTimeout(() => { if (['lab', 'trips', 'tools', 'snaps', 'card'].every(id => $(id).hidden) && !document.querySelector('dialog[open]')) body.classList.add('idle'); }, 4000);
}
for (const e of ['pointermove', 'pointerdown', 'keydown']) addEventListener(e, wake);
document.addEventListener('fullscreenchange', wake);
let resizeFrame;
addEventListener('resize', () => { cancelAnimationFrame(resizeFrame); resizeFrame = requestAnimationFrame(() => { if (!shooting) R?.resize(); }); });

$('tripsBtn').onclick = mainButton; $('unpic').onclick = removePicture; $('pause').onclick = pause; $('snd').onclick = sound;
$('share').onclick = share; $('full').onclick = fullscreen; $('tilt').onclick = tiltOn;
for (const id of ['tools', 'snaps']) $(id + 'Btn').onclick = () => openPanel(id, $(id).hidden);
for (const e of document.querySelectorAll('[data-snap]')) e.onclick = () => snap(e.dataset.snap);
$('playAll').onclick = () => { queue = [...TRIPS]; startTrip(queue.shift()); }; $('sit').onclick = startShow; $('lucky').onclick = lucky; $('quizBtn').onclick = startQuiz; $('bookBtn').onclick = openBook;
$('labBtn').onclick = () => openLab($('lab').hidden); $('holeName').onclick = () => openLab(true);
for (const e of document.querySelectorAll('[data-close]')) e.onclick = closePanels;
for (const e of document.querySelectorAll('[data-go]')) e.onclick = () => go(e.dataset.go);
$('aboutBtn').onclick = () => $('about').showModal();
$('about').onclick = e => { if (e.target === $('about')) $('about').close(); };
$('theme').onclick = () => { const v = root.dataset.theme === 'light' ? 'dark' : 'light'; root.dataset.theme = v; store.set('theme', v); };
$('lang').onclick = () => { const l = getLang() === 'he' ? 'en' : 'he'; store.set('lang', l); setLang(l); };

function label() { $('tripsBtn').lastElementChild.textContent = t(trip ? 'out' : place === 'worm' ? 'home' : 'journeys'); body.classList.toggle('away', !!trip || place !== 'hole'); if (place !== 'hole' || trip) hideTip(); }
// The key for each button, shown with its name
const HOTKEY = { tripsBtn: 'J', labBtn: 'L', toolsBtn: 'X', pause: 'Space', snd: 'M', snapsBtn: 'P', full: 'F', lucky: 'R', bookBtn: 'B', sit: 'I' };
function hotkeys() { if (touch) return; for (const id in HOTKEY) { const e = $(id), name = e.dataset.l ? t(e.dataset.l) : e.querySelector('span')?.textContent; if (name) e.title = `${name} (${HOTKEY[id]})`; } }
function setLang(l) {
  applyLang(l);
  $('hint').textContent = t(touch ? 'hintTouch' : 'hintMouse');
  label(); describe(); setPaused(S.paused); rows(shownRows); hotkeys(); listViews(); $('lookHelp').textContent = t('lh_' + O.look); $('toolHelp').textContent = t('wh_' + tool);
  if (tour) goTo(tour.i); else closeCard();
  if (trip) trip.said = -2;
}

// ---------- Start ----------

// The opening: a long glide in, with the name across the sky. Any key or touch skips it.
let introTimer;
function opening() {
  $('intro').hidden = false; body.classList.add('intro'); Object.assign(S, { r: 58, rT: 19, el: .62, elT: .13, fade: 0 }); S.gliding = 1;
  introTimer = setTimeout(skipIntro, 5400);
}
function skipIntro() { if ($('intro').hidden) return false; clearTimeout(introTimer); $('intro').hidden = true; body.classList.remove('intro'); S.gliding = 0; return true; }
// Come back to the same view next time
const remember = () => { if (!R || trip || tour || show || place !== 'hole' || picture) return; const code = viewCode(); store.set('last', differ(O, START) ? code : ''); };
document.addEventListener('visibilitychange', () => { if (document.hidden) remember(); }); addEventListener('pagehide', remember);

async function start() {
  setLang(getLang()); apply(START);
  const hash = location.hash.slice(1), wish = new URLSearchParams(hash).get('go'), kept = !hash && store.get('last');
  const linked = readView(hash), resumed = !linked && !wish && kept && readView(kept);
  S.r = S.rT * 1.8;
  for (const k in mix) mix[k] = +O[k];
  const forced = new URLSearchParams(location.search).get('renderer') === 'cpu';
  try {
    if (!forced) R = await (await import('./gl.js')).createGL(cv);
  } catch (e) { console.error(e); }
  if (!R) {
    // A canvas that already tried WebGL2 cannot switch, so start again with a clean one
    const clean = cv.cloneNode(false);
    cv.replaceWith(clean); cv = clean;
    R = (await import('./cpu.js')).createCPU(cv);
    apply(cpuSafe(O)); mix.spin = mix.jet = mix.star = 0;
    for (const e of document.querySelectorAll('.gpu')) { e.classList.add('gpuOff'); for (const c of e.matches('button') ? [e] : e.querySelectorAll('input,button')) c.disabled = true; } $('toolsBtn').hidden = true; set('look', 'natural');
    for (const e of document.querySelectorAll('[data-go]')) if (e.dataset.go === 'photo' || JOURNEYS[e.dataset.go]?.scene) { e.disabled = true; e.title = t('needGpu'); }
    $('gpuNote').hidden = false;
    toast(t('slow'), 5000);
  }
  const q = store.get('quality') || 'auto';
  $('quality').value = q; if (!$('quality').value) $('quality').value = 'auto';
  R.setQuality($('quality').value); R.setSky?.(SKIES.indexOf(O.sky));
  $('saver').checked = !!store.get('saver'); const vol = parseFloat(store.get('volume')); $('volume').value = Number.isFinite(vol) ? clamp(vol, 0, 1) : .7; $('volume').oninput({ target: $('volume') });
  if (TOOLS.includes(store.get('tool'))) setTool(store.get('tool')); else setTool('star');
  if (linked || resumed) S.elT = S.el;
  $('tilt').hidden = !(touch && 'DeviceOrientationEvent' in window); if (touch) $('gravHelp').hidden = true;
  base = { ...O }; undoState();
  listen(); last = performance.now(); requestAnimationFrame(loop);
  if (wish && JOURNEYS[wish]) startTrip(wish); else if (wish === 'tour') startTour(); else if (wish === 'show' && gpu()) startShow();
  else if (resumed) toast(t('resumed'), 6000, [t('fresh'), () => { apply(START); base = { ...O }; past = []; undoState(); recentre(); S.rT = 19; S.elT = .13; }]);
  else if (!linked) { if (!still) opening(); setTimeout(() => { if (idle() && !S.paused && O.disk) toss(6.5, S.az + 2.2); }, still ? 3200 : 6800); }
  window.eventHorizon = { S, O, mix, info: () => R.info(), toss, go, seek, toys, set, setTool, setHole, sight: k => sights.push(k === 'nova' ? nova() : comet()), trip: () => trip, show: () => show };
  if ('serviceWorker' in navigator && !forced) navigator.serviceWorker.register('/sw.js').catch(() => { /* works without it */ });
}
start().catch(e => { console.error(e); $('load').classList.add('failed'); $('load').lastElementChild.textContent = t('fail'); });
