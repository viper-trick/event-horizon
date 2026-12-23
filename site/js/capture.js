// Photos, postcards, posters and videos. Everything is made in the browser and saved from there.
import { t, getLang } from './i18n.js';
import { soundTrack } from './audio.js';

const $ = id => document.getElementById(id);
// width / height of each kind of picture; postcard and poster also get a printed border
export const SHAPES = { photo: null, phone: 9 / 19.5, square: 1, postcard: 1.5, poster: .8 };

// app: { cv, ready, view(aspect), render(V, progress, aspect), name(), facts(), toast, hold(on), found }
export function createCapture(app) {
  let recorder = null, shown = null, film = false;
  const fileName = ending => `event-horizon-${app.name()}-${Date.now()}.${ending}`;
  function save(blob, name) {
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: name });
    a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  }

  async function photo(shape = 'photo') {
    if (!app.ready() || recorder) return;
    app.hold(true); app.toast(t('shot'), 0);
    try {
      const asp = SHAPES[shape] || innerWidth / innerHeight;
      let blob = await app.render(asp, p => { $('toast').firstElementChild.textContent = `${t('shot')} ${Math.round(p * 100)}%`; });
      if (shape === 'postcard' || shape === 'poster') blob = await print(blob, shape);
      app.toast('', 1); preview(blob); app.found('photo');
    } catch (e) { console.error(e); app.toast(t('shotFail')); }
    app.hold(false);
  }

  // The picture on paper, with the name and the numbers of the hole below it
  async function print(blob, shape) {
    const img = await createImageBitmap(blob), W = shape === 'poster' ? 2000 : 2400, m = W * .045, w = W - 2 * m, h = w * img.height / img.width, foot = shape === 'poster' ? W * .3 : W * .14, he = getLang() === 'he';
    const c = Object.assign(document.createElement('canvas'), { width: W, height: Math.round(m + h + foot) }), x = c.getContext('2d');
    await Promise.all([document.fonts.load('700 80px Karantina', t('title')), document.fonts.load('600 40px Assistant', t('title'))]);
    x.fillStyle = shape === 'poster' ? '#0b090b' : '#f7f2ea'; x.fillRect(0, 0, c.width, c.height);
    x.drawImage(img, m, m, w, h);
    const ink = shape === 'poster' ? '#f6f1ea' : '#1d1712', dim = shape === 'poster' ? '#b9ada0' : '#6b5e52', near = he ? W - m : m, far = he ? m : W - m, y = m + h;
    x.direction = he ? 'rtl' : 'ltr'; x.textBaseline = 'alphabetic';
    const line = (s, px, py, size, colour, end, font = 'Assistant', weight = 600) => { x.font = `${weight} ${size}px ${font}`; x.fillStyle = colour; x.textAlign = end ? 'end' : 'start'; x.fillText(s, px, py, w); };
    const f = app.facts();
    if (shape === 'poster') {
      line(f.title, near, y + W * .11, W * .12, ink, false, 'Karantina', 700);
      f.rows.forEach(([k, v], i) => { const row = y + W * .155 + i * W * .034; line(k, near, row, W * .021, dim); line(v, far, row, W * .021, ink, true); });
      line('event-horizon.vipertk.com', far, y + W * .1, W * .018, dim, true);
    } else {
      line(f.title, near, y + W * .075, W * .07, ink, false, 'Karantina', 700);
      line(f.rows[0][0] + ': ' + f.rows[0][1], near, y + W * .11, W * .0195, dim);
      line(new Date().toLocaleDateString(he ? 'he-IL' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' }), far, y + W * .068, W * .0195, ink, true);
      line('event-horizon.vipertk.com', far, y + W * .11, W * .0195, dim, true);
    }
    return new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error('no image')), 'image/png'));
  }

  // Show what was taken before saving it
  function preview(blob) {
    if (shown) URL.revokeObjectURL(shown.url);
    const file = new File([blob], fileName('png'), { type: 'image/png' });
    shown = { blob, url: URL.createObjectURL(blob), file };
    $('shotImg').src = shown.url;
    $('shotShare').hidden = !navigator.canShare?.({ files: [file] });
    $('shot').showModal();
  }
  $('shotSave').onclick = () => { save(shown.blob, shown.file.name); app.toast(t('shotDone')); $('shot').close(); };
  $('shotShare').onclick = async () => { try { await navigator.share({ files: [shown.file], title: t('title') }); $('shot').close(); } catch (e) { if (e.name !== 'AbortError') app.toast(t('shotFail')); } };
  $('shot').onclick = e => { if (e.target === $('shot')) $('shot').close(); };

  function video() {
    if (recorder) { if (recorder.state !== 'inactive') recorder.stop(); return; }
    const cv = app.cv();
    if (!window.MediaRecorder || !cv.captureStream) return app.toast(t('videoFail'));
    const stream = cv.captureStream(60), sound = soundTrack();
    if (sound) stream.addTrack(sound.clone());
    const type = [...(sound ? ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus'] : ['video/mp4;codecs=avc1.42E01E', 'video/webm;codecs=vp9', 'video/webm;codecs=vp8']), 'video/webm'].find(x => MediaRecorder.isTypeSupported(x));
    const parts = [], began = performance.now(), name = fileName(type.includes('mp4') ? 'mp4' : 'webm');
    try { recorder = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 14e6 }); } catch { recorder = null; return app.toast(t('videoFail')); }
    const show = () => app.toast(`● ${t('recording')} ${Math.round((performance.now() - began) / 1000)}`, 0, [t('stopVideo'), video]);
    const clock = setInterval(() => { show(); if (performance.now() - began > 60000) video(); }, 1000);
    recorder.ondataavailable = e => { if (e.data.size) parts.push(e.data); };
    recorder.onstop = () => {
      clearInterval(clock); recorder = null; document.body.classList.remove('taping'); stream.getTracks().forEach(x => x.stop());
      save(new Blob(parts, { type }), name); app.toast(t('videoDone'));
    };
    recorder.start(500); document.body.classList.add('taping'); show();
  }
  return {
    photo, video, recording: () => !!recorder,
    // Film the next journey from its first to its last moment
    filmNext() { film = true; }, cancelFilm() { film = false; },
    tripStarted() { if (film && !recorder) { video(); film = 'on'; } },
    tripEnded() { if (film === 'on') { film = false; if (recorder) video(); } },
  };
}
