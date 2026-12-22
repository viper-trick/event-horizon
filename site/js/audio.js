// A soft drone that sinks as you approach the hole, and a gentle drop when something lands in the disk.
// Sine and triangle waves only. Nothing is created until the listener turns the sound on.
let au = null;

export function toggleSound() {
  if (!au) {
    const x = new (window.AudioContext || window.webkitAudioContext)(), f = x.createBiquadFilter(), g = x.createGain();
    f.type = 'lowpass'; f.Q.value = .7; f.frequency.value = 500; g.gain.value = 0;
    f.connect(g).connect(x.destination);
    const parts = [['sine', 1, .5, 0], ['triangle', 1.5, .16, 3], ['sine', 2, .2, -4], ['sine', 3.01, .07, 5], ['sine', .5, .5, 0]];
    const o = parts.map(([type, ratio, level, detune]) => {
      const s = x.createOscillator(), v = x.createGain();
      s.type = type; s.detune.value = detune; v.gain.value = level;
      s.connect(v).connect(f); s.start();
      return { s, ratio };
    });
    au = { x, f, g, o, on: false };
  }
  au.on = !au.on;
  if (au.on) au.x.resume();
  au.g.gain.setTargetAtTime(au.on ? .2 : 0, au.x.currentTime, .5);
  return au.on;
}

export function tune(gamma, r) {
  if (!au?.on) return;
  const t = au.x.currentTime, p = 110 / Math.pow(gamma, .45);
  au.o.forEach(({ s, ratio }) => s.frequency.setTargetAtTime(p * ratio, t, .4));
  au.f.frequency.setTargetAtTime(260 + 900 / r, t, .4);
}

export function drop() {
  if (!au?.on) return;
  const t = au.x.currentTime, s = au.x.createOscillator(), v = au.x.createGain();
  s.type = 'sine';
  s.frequency.setValueAtTime(330, t); s.frequency.exponentialRampToValueAtTime(82, t + .9);
  v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(.22, t + .03); v.gain.exponentialRampToValueAtTime(.001, t + 1.4);
  s.connect(v).connect(au.x.destination); s.start(t); s.stop(t + 1.5);
}

// Fade out while the tab is hidden
document.addEventListener('visibilitychange', () => {
  if (au) au.g.gain.setTargetAtTime(au.on && !document.hidden ? .2 : 0, au.x.currentTime, .2);
});
