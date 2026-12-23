// Quiet, slowly changing chords that sink as you approach the hole, single bell notes, and the rising
// hum of colliding holes. Sine and triangle waves only. Nothing is created until the listener asks for sound.
let au = null, pull = 1, root = 1, mood = 'home', volume = .7, sunk = false;

// Each place has its own chords and bell notes, and [seconds per chord, chance of a bell]
const MOODS = {
  home: { chords: [[110, 164.81, 220, 261.63], [87.31, 130.81, 220, 261.63], [98, 146.83, 196, 246.94], [82.41, 123.47, 196, 246.94]], bells: [440, 523.25, 587.33, 659.26, 783.99, 880], bar: 11, ring: .75 },
  deep: { chords: [[73.42, 110, 146.83, 174.61], [69.3, 103.83, 138.59, 164.81], [65.41, 98, 130.81, 155.56], [61.74, 92.5, 123.47, 146.83]], bells: [293.66, 349.23, 440, 466.16], bar: 9, ring: .4 },
  wonder: { chords: [[87.31, 130.81, 220, 329.63], [98, 146.83, 246.94, 293.66], [82.41, 164.81, 246.94, 392], [110, 164.81, 261.63, 392]], bells: [523.25, 659.26, 783.99, 987.77, 1174.66], bar: 7.5, ring: 1 },
  drive: { chords: [[110, 164.81, 220, 329.63], [130.81, 196, 261.63, 329.63], [98, 146.83, 246.94, 293.66], [146.83, 220, 293.66, 349.23]], bells: [440, 587.33, 659.26, 880, 987.77], bar: 5, ring: 1 },
  last: { chords: [[110, 164.81, 196, 246.94], [103.83, 155.56, 196, 233.08], [98, 146.83, 174.61, 220], [82.41, 123.47, 164.81, 196]], bells: [392, 329.63, 293.66, 246.94], bar: 9, ring: .5 },
};
const loud = () => volume ** 1.6 * .4;

export const soundOn = () => !!au?.on;
export function toggleSound() {
  if (!au) build();
  au.on = !au.on;
  if (au.on) au.x.resume();
  au.out.gain.setTargetAtTime(au.on ? loud() : 0, au.x.currentTime, .6);
  return au.on;
}

function build() {
  const x = new (window.AudioContext || window.webkitAudioContext)(), out = x.createGain(), tone = x.createBiquadFilter(), pad = x.createGain();
  out.gain.value = 0; pad.gain.value = .5; tone.type = 'lowpass'; tone.Q.value = .5; tone.frequency.value = 700;
  // A soft echo gives the notes room without any noise
  const echo = x.createDelay(2), again = x.createGain(), wet = x.createGain(), soft = x.createBiquadFilter();
  echo.delayTime.value = .62; again.gain.value = .52; wet.gain.value = .5; soft.type = 'lowpass'; soft.frequency.value = 1500;
  echo.connect(soft).connect(again).connect(echo); soft.connect(wet).connect(out);
  pad.connect(tone).connect(out); tone.connect(echo); out.connect(x.destination);
  const voices = MOODS.home.chords[0].flatMap((f, i) => [-3, 3].map(detune => {
    const s = x.createOscillator(), v = x.createGain();
    s.type = i < 2 ? 'sine' : 'triangle'; s.frequency.value = f; s.detune.value = detune * (1 + i * .5);
    v.gain.value = [.34, .24, .1, .08][i];
    s.connect(v).connect(pad); s.start();
    return { s, i };
  }));
  const hum = x.createOscillator(), humOver = x.createOscillator(), humGain = x.createGain(), over = x.createGain();
  humGain.gain.value = 0; over.gain.value = .25; hum.connect(humGain); humOver.connect(over).connect(humGain); humGain.connect(out); hum.start(); humOver.start();
  au = { x, out, tone, pad, echo, voices, hum, humOver, humGain, on: false, chord: 0 };
  setTimeout(nextChord, 6000);
}
function nextChord() {
  const m = MOODS[mood];
  if (au.on && !document.hidden) {
    au.chord = (au.chord + 1) % m.chords.length;
    retune(m.bar / 5);
    if (!sunk) for (let k = 0; k < 2; k++) if (Math.random() < m.ring) bell(m.bells[Math.random() * m.bells.length | 0], Math.random() * m.bar * .85);
  }
  clearTimeout(au.clock); au.clock = setTimeout(nextChord, m.bar * 1000);
}
function retune(glide) {
  const c = MOODS[mood].chords; au.chord %= c.length;
  for (const { s, i } of au.voices) s.frequency.setTargetAtTime(c[au.chord][i] * pull * root, au.x.currentTime, glide);
}
// Change the music to fit the place, or the size of the hole (heavier holes sound lower)
export function setMood(name) { if (name === mood) return; mood = name; if (au) { au.chord = -1; nextChord(); } }
export function setRoot(x) { root = x; if (au) retune(1.2); }
export function setVolume(v) { volume = v; if (au?.on) au.out.gain.setTargetAtTime(loud(), au.x.currentTime, .1); }
// While time stands still the music sinks under water
export function sink(on) { sunk = on; if (au) au.tone.frequency.setTargetAtTime(on ? 170 : 700, au.x.currentTime, .25); }
// The sound as a stream, for video recordings
export function soundTrack() { if (!au?.on) return null; au.tape ||= (() => { const d = au.x.createMediaStreamDestination(); au.out.connect(d); return d; })(); return au.tape.stream.getAudioTracks()[0]; }

function bell(f, wait = 0, level = .1) {
  const t = au.x.currentTime + wait;
  for (const [ratio, part, long] of [[1, 1, 3.2], [2.001, .3, 1.8]]) {
    const s = au.x.createOscillator(), v = au.x.createGain();
    s.frequency.value = f * ratio * pull * root;
    v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(level * part, t + .02); v.gain.exponentialRampToValueAtTime(.0004, t + long);
    s.connect(v); v.connect(au.out); v.connect(au.echo); s.start(t); s.stop(t + long + .1);
  }
}

export function tune(gamma, r) {
  if (!au?.on) return;
  const next = Math.pow(gamma, -.35);
  if (Math.abs(next / pull - 1) > .004) { pull = next; retune(.5); }
  if (!sunk) au.tone.frequency.setTargetAtTime(420 + 1300 / Math.max(r, .6), au.x.currentTime, .5);
}

// Something lands in the disk
export function drop(size = 1) {
  if (!au?.on) return;
  const t = au.x.currentTime, s = au.x.createOscillator(), v = au.x.createGain();
  s.frequency.setValueAtTime(330 / size ** .5, t); s.frequency.exponentialRampToValueAtTime(82 / size ** .5, t + .9);
  v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(.3, t + .03); v.gain.exponentialRampToValueAtTime(.001, t + 1.4);
  s.connect(v); v.connect(au.out); v.connect(au.echo); s.start(t); s.stop(t + 1.5);
  bell(659.26, .05, .06);
}

// A clock far away: the closer to the horizon, the lower and the rarer its beat
export function tick(pitch) { if (au?.on) bell(880 * Math.max(pitch, .12), 0, .09); }
// A glowing patch of gas passes in front: closer orbits ring higher
export function chime(r) { if (au?.on) { const b = MOODS[mood].bells; bell(b[Math.max(0, Math.min(b.length - 1, Math.round((12 - r) / 9 * (b.length - 1))))], 0, .05); } }
// A slow, deep wave of sound for the big moments
export function swell(f = 55, long = 5, level = .5) {
  if (!au?.on) return;
  const t = au.x.currentTime;
  for (const [ratio, part] of [[1, 1], [1.5, .5], [2, .35]]) {
    const s = au.x.createOscillator(), v = au.x.createGain();
    s.frequency.setValueAtTime(f * ratio * 1.25, t); s.frequency.exponentialRampToValueAtTime(f * ratio, t + long * .4);
    v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(level * part, t + long * .22); v.gain.exponentialRampToValueAtTime(.0005, t + long);
    s.connect(v); v.connect(au.out); v.connect(au.echo); s.start(t); s.stop(t + long + .1);
  }
}

// The wave of two holes: pitch in Hz, level 0 to 1. Played one octave up, so small speakers can carry it.
export function hum(pitch, level) {
  if (!au) return;
  const t = au.x.currentTime;
  au.hum.frequency.setTargetAtTime(pitch * 2, t, .015); au.humOver.frequency.setTargetAtTime(pitch * 4, t, .015);
  au.humGain.gain.setTargetAtTime(level * .8, t, .05); au.pad.gain.setTargetAtTime(level ? .12 : .5, t, .8);
}

// Fade out while the tab is hidden
document.addEventListener('visibilitychange', () => {
  if (au) au.out.gain.setTargetAtTime(au.on && !document.hidden ? loud() : 0, au.x.currentTime, .2);
});
