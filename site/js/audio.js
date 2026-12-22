// Quiet, slowly changing chords that sink as you approach the hole, single bell notes, and the rising
// hum of colliding holes. Sine and triangle waves only. Nothing is created until the listener asks for sound.
let au = null, pull = 1;

const CHORDS = [[110, 164.81, 220, 261.63], [87.31, 130.81, 220, 261.63], [98, 146.83, 196, 246.94], [82.41, 123.47, 196, 246.94]];
const BELLS = [440, 523.25, 587.33, 659.26, 783.99, 880];
const VOLUME = .22, BAR = 11;

export const soundOn = () => !!au?.on;
export function toggleSound() {
  if (!au) build();
  au.on = !au.on;
  if (au.on) au.x.resume();
  au.out.gain.setTargetAtTime(au.on ? VOLUME : 0, au.x.currentTime, .6);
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
  const voices = CHORDS[0].flatMap((f, i) => [-3, 3].map(detune => {
    const s = x.createOscillator(), v = x.createGain();
    s.type = i < 2 ? 'sine' : 'triangle'; s.frequency.value = f; s.detune.value = detune * (1 + i * .5);
    v.gain.value = [.34, .24, .1, .08][i];
    s.connect(v).connect(pad); s.start();
    return { s, i };
  }));
  const hum = x.createOscillator(), humOver = x.createOscillator(), humGain = x.createGain(), over = x.createGain();
  humGain.gain.value = 0; over.gain.value = .25; hum.connect(humGain); humOver.connect(over).connect(humGain); humGain.connect(out); hum.start(); humOver.start();
  au = { x, out, tone, pad, echo, voices, hum, humOver, humGain, on: false, chord: 0 };
  setInterval(() => {
    if (!au.on || document.hidden) return;
    au.chord = (au.chord + 1) % CHORDS.length;
    retune(2.6);
    for (let k = 0; k < 2; k++) if (Math.random() < .75) bell(BELLS[Math.random() * BELLS.length | 0], 2 + Math.random() * 7);
  }, BAR * 1000);
}
function retune(glide) {
  for (const { s, i } of au.voices) s.frequency.setTargetAtTime(CHORDS[au.chord][i] * pull, au.x.currentTime, glide);
}
function bell(f, wait = 0, level = .1) {
  const t = au.x.currentTime + wait;
  for (const [ratio, part, long] of [[1, 1, 3.2], [2.001, .3, 1.8]]) {
    const s = au.x.createOscillator(), v = au.x.createGain();
    s.frequency.value = f * ratio * pull;
    v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(level * part, t + .02); v.gain.exponentialRampToValueAtTime(.0004, t + long);
    s.connect(v); v.connect(au.out); v.connect(au.echo); s.start(t); s.stop(t + long + .1);
  }
}

export function tune(gamma, r) {
  if (!au?.on) return;
  const next = Math.pow(gamma, -.35);
  if (Math.abs(next / pull - 1) > .004) { pull = next; retune(.5); }
  au.tone.frequency.setTargetAtTime(420 + 1300 / Math.max(r, .6), au.x.currentTime, .5);
}

// Something lands in the disk
export function drop() {
  if (!au?.on) return;
  const t = au.x.currentTime, s = au.x.createOscillator(), v = au.x.createGain();
  s.frequency.setValueAtTime(330, t); s.frequency.exponentialRampToValueAtTime(82, t + .9);
  v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(.3, t + .03); v.gain.exponentialRampToValueAtTime(.001, t + 1.4);
  s.connect(v); v.connect(au.out); v.connect(au.echo); s.start(t); s.stop(t + 1.5);
  bell(659.26, .05, .06);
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
  if (au) au.out.gain.setTargetAtTime(au.on && !document.hidden ? VOLUME : 0, au.x.currentTime, .2);
});
