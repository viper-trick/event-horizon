// State, main loop, controls. The renderers (gl.js, cpu.js) only draw the view they are handed.
import { HOLES, camera, pick, shadowSize, kmOf, lapSeconds, tideG, gamma, clamp, ease, cross, nrm, ROLL } from './physics.js';
import { t, TEXT, applyLang, getLang, lengthText, timeText, tideText } from './i18n.js';
import { toggleSound, tune, drop } from './audio.js';

const $ = id => document.getElementById(id), body = document.body, root = document.documentElement;
const still = matchMedia('(prefers-reduced-motion:reduce)').matches, touch = matchMedia('(pointer:coarse)').matches;
const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch { /* private mode */ } } };

// Everything the visitor can change, with its starting value
const START = { hole: 'sgr', k: 1, dop: true, grid: false, disk: true, temp: 4600, jet: false, star: false, speed: 1, orbit: !still, expo: 1, glow: 1 };
const O = { ...START };
// The camera and the moving parts. rT and elT are where the camera is heading.
const S = { r: 34, rT: 19, az: .5, el: .13, elT: .13, azV: 0, look: 0, lookT: 0, k: 1, t: 200, real: 0, fade: 0, dive: -1, drag: false, paused: still, home: 0, shiftX: 0, shiftY: 0 };
const mix = { dop: 1, grid: 0, disk: 1, jet: 0, star: 0 };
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
function view(C) {
  return {
    ...C, t: S.t, k: S.k, temp: O.temp, gain: Math.pow(Math.max(1 - S.k / S.r, 1e-4), 1.35) * 1.06 * O.expo, bloom: .045 * O.glow,
    dop: mix.dop, disk: mix.disk, grid: mix.grid, jet: mix.jet, fade: S.fade, bodies: bodies(), spots,
  };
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

// ---------- The dive ----------

let said = -1, from = null;
const say = s => { const e = $('say'); if (s) e.textContent = s; e.style.opacity = s ? 1 : 0; };
function startDive() {
  if (tour) endTour();
  closeCard(); openLab(false); setPaused(false);
  from = { r: S.r, el: S.el, k: O.k }; S.dive = 0; S.home = 0; said = -1; flights = [];
  set('k', 1); body.classList.add('diving'); label();
}
function endDive(done) {
  const seconds = S.dive;
  S.dive = -1; S.look = S.lookT = 0; S.fade = still ? 1 : .15; S.r = 60; S.rT = 19; S.el = S.elT = .13;
  say(''); set('k', from.k); body.classList.remove('diving'); label();
  if (done) summary(seconds);
}
function stepDive(dt) {
  const d = S.dive += dt, el0 = Math.abs(from.el) < .1 ? .1 : from.el;
  const a = ease(0, 10.5, d), b = ease(8.2, 15, d), c = ease(16, 26, d);
  S.r = 1 + Math.exp(Math.log(from.r - 1) * (1 - a) + Math.log(1.1) * a + b * Math.log(.35 / 1.1) + c * Math.log(.004 / .35));
  S.el = el0 + (Math.sign(el0) * .3 - el0) * a; S.az += dt * .06; S.look = Math.PI * b; S.fade = 1 - ease(24.5, 26.4, d);
  S.home += dt * gamma(S.r, 1);
  let i = -1;
  const lines = t('dives');
  lines.forEach((s, j) => { if (d >= s[0]) i = j; });
  if (i !== said) { said = i; say(lines[i]?.[1]); }
  if (d > 30.5) endDive(true);
}
function summary(seconds) {
  const hole = '\u2068' + t('h_' + O.hole) + '\u2069', g = tideG(O.hole, 1), x = Math.cbrt(g / 10);
  const line = g < .1 ? t('endSoft', { hole }) : x > 1 ? t('endHard', { hole, x: lengthText(kmOf(O.hole, x)) }) : '';
  openCard('', t('endTitle'), [t('endTime', { a: Math.round(seconds), b: timeText(S.home + seconds - Math.min(seconds, 30.5)) }), line], [
    [t('again'), () => startDive(), 'hot'], [t('close'), closeCard, 'quiet end']]);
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
  { r: 15, el: .12, disk: false, jet: false, ring: true },
  { r: 1.35, el: .22, look: 2.25 },
];
function startTour() {
  if (S.dive >= 0) endDive(false);
  if (tour) return endTour();
  openLab(false); setPaused(false); flights = [];
  tour = { i: 0, saved: { ...O }, cam: { rT: S.rT, elT: S.elT } };
  body.classList.add('touring');
  goTo(0);
}
function goTo(i) {
  const s = STOPS[i], n = STOPS.length, [title, text] = t('tourStops')[i];
  Object.assign(tour, { i, ring: !!s.ring && R.kind === 'gpu', live: s.live, since: S.real });
  S.rT = s.r; S.elT = s.el; S.lookT = s.look || 0;
  apply({ ...tour.saved, k: 1, dop: true, disk: s.disk ?? true, grid: s.grid ?? false, jet: s.jet ?? tour.saved.jet, star: false, orbit: !still, speed: 1, expo: s.expo ?? 1 });
  const last = i === n - 1, buttons = [];
  if (i) buttons.push([t('back'), () => goTo(i - 1), '']);
  buttons.push(last ? [t('dive'), () => { endTour(); startDive(); }, 'hot'] : [t('next'), () => goTo(i + 1), 'hot']);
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
  const m = tour && STOPS[tour.i].mark, z = m && S.real - tour.since > 1.4 && shadowSize(S.r, C.tan), svg = $('marks');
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
  const open = !$('lab').hidden ? $('lab') : tour ? $('card') : null;
  if (!open || S.dive >= 0) return;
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
function openLab(open) {
  if (open && tour) endTour();
  if (open) closeCard();
  else if ($('lab').contains(document.activeElement)) $('labBtn').focus({ preventScroll: true });
  $('lab').hidden = !open; body.classList.toggle('labbing', open); $('labBtn').setAttribute('aria-expanded', open);
}
function setPaused(p) {
  S.paused = p; body.classList.toggle('paused', p);
  $('pause').dataset.l = p ? 'play' : 'pause';
  const s = t(p ? 'play' : 'pause'); $('pause').title = s; $('pause').setAttribute('aria-label', s);
}

// ---------- Settings ----------

const SHOW = { k: v => Math.round(v * 100) + '%', temp: v => Number(v).toLocaleString('en-US') + ' K', speed: v => '×' + (+v).toFixed(1), expo: v => Math.round(v * 100) + '%', glow: v => Math.round(v * 100) + '%' };
function set(key, v) {
  O[key] = v;
  if (key === 'k') S.k = v;
  const e = $(key);
  if (!e || key === 'hole') return;
  if (e.type === 'checkbox') e.checked = v;
  else { e.value = v; e.parentElement.querySelector('output').textContent = SHOW[key](v); }
}
function apply(all) { for (const k in START) set(k, all[k]); describe(); }
function setHole(id) {
  set('hole', id); set('temp', HOLES[id].temp);
  if (R?.kind !== 'cpu') set('jet', HOLES[id].jets);
  describe();
}
function describe() {
  const e = $('holes').querySelector(`[value="${O.hole}"]`);
  if (e) e.checked = true;
  $('holeName').textContent = t('h_' + O.hole);
  $('fact').textContent = t('f_' + O.hole);
  $('size').textContent = lengthText(HOLES[O.hole].rs);
  $('lap').textContent = timeText(lapSeconds(O.hole, 3));
}
for (const id in HOLES) {
  const l = document.createElement('label'), i = Object.assign(document.createElement('input'), { type: 'radio', name: 'hole', value: id }), s = document.createElement('span');
  s.dataset.t = 'h_' + id; s.dir = 'auto'; i.onchange = () => setHole(id);
  l.append(i, s); $('holes').append(l);
}
for (const key of ['k', 'temp', 'speed', 'expo', 'glow']) $(key).oninput = e => set(key, +e.target.value);
for (const key of ['dop', 'grid', 'disk', 'jet', 'star', 'orbit']) $(key).onchange = e => set(key, e.target.checked);
$('quality').onchange = e => { store.set('quality', e.target.value); R?.setQuality(e.target.value); };
$('reset').onclick = () => {
  const old = { ...O }, cam = { rT: S.rT, elT: S.elT };
  apply(START); S.rT = 19; S.elT = .13; spots = [];
  toast(t('wasReset'), 6000, [t('undo'), () => { apply(old); Object.assign(S, cam); }]);
};

// ---------- Links to an exact view ----------

const FLAGS = ['dop', 'grid', 'disk', 'jet', 'star', 'orbit'], RANGES = { k: [0, 1], temp: [2600, 13000], speed: [0, 6], expo: [.3, 2.5], glow: [0, 3] };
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
  if (shooting || !R) return;
  shooting = true; toast(t('shot'), 0);
  try {
    const V = view(camera(S, aspect())), blob = await R.photo(V, p => { $('toast').firstElementChild.textContent = `${t('shot')} ${Math.round(p * 100)}%`; });
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: `event-horizon-${O.hole}-${Date.now()}.png` });
    a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 30000);
    toast(t('shotDone'));
  } catch (e) { console.error(e); toast(t('shotFail')); }
  shooting = false; last = performance.now();
}

// ---------- Main loop ----------

let last = 0, tick = 0;
function step(dt) {
  S.real += dt;
  const slow = tour ? 1.6 : 5;
  if (S.dive >= 0) { if (!S.paused) stepDive(dt); S.shiftX *= Math.exp(-dt * 3); S.shiftY *= Math.exp(-dt * 3); }
  else {
    const e = 1 - Math.exp(-dt * (S.r > S.rT * 1.5 && !tour ? 1.5 : slow));
    S.r += (S.rT - S.r) * e; S.el += (S.elT - S.el) * e; S.look += (S.lookT - S.look) * e;
    S.az += S.azV * dt; S.azV *= Math.exp(-dt * 3);
    if (O.orbit && !S.drag && !S.paused) S.az += dt * .018;
    S.shiftX += (goalX - S.shiftX) * e; S.shiftY += (goalY - S.shiftY) * e;
    if (Math.abs(goalX - S.shiftX) + Math.abs(goalY - S.shiftY) < 1e-4) { S.shiftX = goalX; S.shiftY = goalY; }
    if (S.fade < 1) S.fade = still ? 1 : Math.min(1, S.fade + dt * .9);
    if (Math.abs(S.rT - S.r) < 1e-4) S.r = S.rT;
    if (Math.abs(S.elT - S.el) < 1e-5) S.el = S.elT;
    if (Math.abs(S.lookT - S.look) < 1e-5) S.look = S.lookT;
    if (Math.abs(S.azV) < 1e-4) S.azV = 0;
  }
  for (const k in mix) {
    const goal = +O[k] * (k === 'star' && S.dive >= 0 ? 0 : 1);
    mix[k] += (goal - mix[k]) * (1 - Math.exp(-dt * 5));
    if (Math.abs(goal - mix[k]) < .004) mix[k] = goal;
  }
  tour?.live?.(S.real - tour.since);
  const g = gamma(S.r, S.k);
  if (!S.paused) { S.t += dt * 3.2 * O.speed * Math.min(g, 9); moveFlights(dt); }
  spots = spots.filter(s => S.t - s[2] < 150);
  if (tick++ % 6 === 0) {
    findRoom();
    $('dist').textContent = `${S.r.toFixed(S.r < 2 ? 3 : 1)} ${t('radii')}`;
    $('real').textContent = lengthText(kmOf(O.hole, S.r));
    const m = g * 60, h = Math.floor(m / 60);
    $('clock').textContent = `${h}:${String(Math.floor(m - h * 60)).padStart(2, '0')} ${t('hours')}`;
    $('tide').textContent = tideText(tideG(O.hole, S.r));
    tune(g, S.r);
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
const zoom = f => { if (S.dive < 0 && !tour) S.rT = clamp(1 + (S.rT - 1) * f, 1.6, 60); };
const turn = (x, y) => { if (S.dive >= 0) return; S.az += x; S.elT = clamp(S.elT + y, -1.5, 1.5); };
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
    if (S.dive >= 0) return;
    turn(dx * .005, dy * .005); S.azV = dx * .12;
  });
  const lift = e => {
    if (!pts.delete(e.pointerId)) return;
    pinch = 0; S.drag = pts.size > 0;
    if (e.type !== 'pointerup') return;
    if (!pts.size && two && performance.now() - two < 350) { two = 0; bare(!body.classList.contains('bare')); return; }
    if (moved < 6 && S.dive < 0 && !tour) {
      const h = O.disk && pick(S, camera(S, aspect()), (e.clientX * 2 - innerWidth) / innerHeight, (innerHeight - e.clientY * 2) / innerHeight);
      if (h) toss(...h); else toast(t('missed'), 1600);
    }
  };
  cv.addEventListener('pointerup', lift); cv.addEventListener('pointercancel', lift);
  cv.addEventListener('wheel', e => { e.preventDefault(); fadeHint(); zoom(Math.exp(clamp(e.deltaY * (e.deltaMode ? 30 : 1), -120, 120) * .0012)); }, { passive: false });
}
function bare(on) { body.classList.toggle('bare', on); if (on) { openLab(false); toast(t('hidden'), 3500); } }
const fullscreen = () => { const p = document.fullscreenElement ? document.exitFullscreen() : root.requestFullscreen?.(); if (p) p.catch(() => toast(t('noFull'))); else if (!root.requestFullscreen) toast(t('noFull')); };
const sound = () => $('snd').setAttribute('aria-pressed', toggleSound());
const dive = () => S.dive >= 0 ? endDive(false) : startDive();
const pause = () => { setPaused(!S.paused); toast(S.paused ? t('pausedMsg') : t('play'), 1200); };

// Letters go by key position, so they also work with a Hebrew keyboard layout
const KEYS = { KeyD: dive, KeyT: startTour, KeyL: () => openLab($('lab').hidden), KeyP: photo, KeyM: sound, KeyF: fullscreen, KeyH: () => bare(!body.classList.contains('bare')) };
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey || !R || $('about').open) return;
  const tag = e.target.tagName, field = tag === 'INPUT' || tag === 'SELECT', k = e.key;
  if (k === 'Escape') { if (S.dive >= 0) endDive(false); else if (tour) endTour(); else if (!$('lab').hidden) openLab(false); else closeCard(); return; }
  if (field && (k.startsWith('Arrow') || k === ' ' || tag === 'SELECT')) return;
  if (tag === 'BUTTON' && k === ' ') return;
  if (k === 'ArrowLeft') S.azV = S.dive < 0 ? -1.2 : 0; else if (k === 'ArrowRight') S.azV = S.dive < 0 ? 1.2 : 0;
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
  if (document.fullscreenElement) idleTimer = setTimeout(() => { if ($('lab').hidden && $('card').hidden && !$('about').open) body.classList.add('idle'); }, 4000);
}
for (const e of ['pointermove', 'pointerdown', 'keydown']) addEventListener(e, wake);
document.addEventListener('fullscreenchange', wake);
let resizeFrame;
addEventListener('resize', () => { cancelAnimationFrame(resizeFrame); resizeFrame = requestAnimationFrame(() => { if (!shooting) R?.resize(); }); });

$('dive').onclick = dive; $('tour').onclick = startTour; $('pause').onclick = pause; $('snd').onclick = sound;
$('photo').onclick = photo; $('share').onclick = share; $('full').onclick = fullscreen;
$('labBtn').onclick = () => openLab($('lab').hidden); $('holeName').onclick = () => openLab(true);
document.querySelector('[data-close=lab]').onclick = () => openLab(false);
$('aboutBtn').onclick = () => $('about').showModal();
$('about').onclick = e => { if (e.target === $('about')) $('about').close(); };
$('theme').onclick = () => { const v = root.dataset.theme === 'light' ? 'dark' : 'light'; root.dataset.theme = v; store.set('theme', v); };
$('lang').onclick = () => { const l = getLang() === 'he' ? 'en' : 'he'; store.set('lang', l); setLang(l); };

function label() { $('dive').lastElementChild.textContent = t(S.dive >= 0 ? 'out' : 'dive'); }
function setLang(l) {
  applyLang(l);
  $('hint').textContent = t(touch ? 'hintTouch' : 'hintMouse');
  label(); describe(); setPaused(S.paused); tick = 0;
  if (tour) goTo(tour.i); else closeCard();
  if (S.dive >= 0) said = -1;
}

// ---------- Start ----------

async function start() {
  setLang(getLang()); apply(START); readLink(); S.r = S.rT * 1.8;
  Object.assign(mix, { dop: +O.dop, grid: +O.grid, disk: +O.disk, jet: +O.jet, star: +O.star });
  const forced = new URLSearchParams(location.search).get('renderer') === 'cpu';
  try {
    if (!forced) R = await (await import('./gl.js')).createGL(cv);
  } catch (e) { console.error(e); }
  if (!R) {
    // A canvas that already tried WebGL2 cannot switch, so start again with a clean one
    const clean = cv.cloneNode(false);
    cv.replaceWith(clean); cv = clean;
    R = (await import('./cpu.js')).createCPU(cv);
    for (const k of ['jet', 'star']) { set(k, false); $(k).disabled = true; }
    $('gpuNote').hidden = false;
    toast(t('slow'), 5000);
  }
  const q = store.get('quality') || 'auto';
  $('quality').value = q; if (!$('quality').value) $('quality').value = 'auto';
  R.setQuality($('quality').value);
  listen(); last = performance.now(); requestAnimationFrame(loop);
  if (!location.hash) setTimeout(() => { if (S.dive < 0 && !tour && !S.paused) toss(6.5, S.az + 2.2); }, 3200);
  window.eventHorizon = { S, O, mix, info: () => R.info(), toss };
}
start().catch(e => { console.error(e); $('load').classList.add('failed'); $('load').lastElementChild.textContent = t('fail'); });
