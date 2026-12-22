// Every word on the page, in English and Hebrew.
export const TEXT = {
  en: {
    title: 'Event Horizon', pageTitle: 'Event Horizon: a real-time black hole in your browser',
    hintMouse: 'Drag to orbit, scroll to move closer. Click the disk to throw a star into it.',
    hintTouch: 'Drag to orbit, pinch to move closer. Tap the disk to throw a star into it.',
    loading: 'Bending light…', other: 'עברית', otherLabel: 'עברית', themeLabel: 'Light or dark panels',
    dist: 'Distance from centre', clock: 'One hour here, at home', tide: 'Stretch, head to feet',
    radii: 'radii', hours: 'h',
    dive: 'Dive in', out: 'Get me out', tour: 'Tour', lab: 'Lab', pause: 'Pause', play: 'Play', sound: 'Sound', photo: 'Save a photo', share: 'Copy link', full: 'Full screen', about: 'About and keys', close: 'Close',
    hole: 'Which black hole?', light: 'Light', gas: 'Gas', space: 'Around it', time: 'Time', picture: 'Picture',
    bend: 'Light bending', bendHelp: 'At zero, light travels straight, as if gravity were off.',
    dop: 'Motion boost', dopHelp: 'Gas racing towards you looks brighter and bluer.',
    grid: 'Sky grid', gridHelp: 'Shows how the sky behind is folded. Blue is north, orange is south.',
    disk: 'Glowing disk', heat: 'Gas temperature', jet: 'Jets', star: 'Orbiting star and planet', gpuOnly: 'Needs WebGL2, which is off in this browser.',
    speed: 'Speed of time', orbit: 'Slow drift around', expo: 'Exposure', glow: 'Glow', quality: 'Sharpness', reset: 'Reset everything', undo: 'Undo', wasReset: 'Everything is back to the start.',
    q_auto: 'Automatic', q_low: 'Light', q_high: 'High', q_ultra: 'Maximum',
    h_earth: 'Earth, squeezed', h_cyg: 'Cygnus X-1', h_sgr: 'Sagittarius A*', h_m87: 'M87*', h_ton: 'TON 618',
    f_earth: 'If all of Earth were crushed into a black hole, the horizon would be the size of a marble.',
    f_cyg: 'About 21 suns, 7,000 light-years away. The first object widely accepted as a black hole.',
    f_sgr: 'About 4.3 million suns. This one sits in the middle of our own galaxy.',
    f_m87: 'About 6.5 billion suns. In 2019 it became the first black hole ever pictured.',
    f_ton: 'About 40 billion suns, though estimates vary. One of the heaviest known.',
    size: 'Horizon radius', lap: 'One lap of the inner disk',
    mm: 'mm', cm: 'cm', m: 'm', km: 'km', mkm: 'million km', bkm: 'billion km', tkm: 'trillion km',
    ns: 'nanoseconds', us: 'microseconds', ms: 'milliseconds', s: 'seconds', min: 'minutes', hr: 'hours', day: 'days', yr: 'years',
    t_none: 'too small to feel', t_huge: 'over a billion g', g: 'g',
    pausedMsg: 'Time is paused', shot: 'Taking a photo', shotDone: 'Photo saved', shotFail: 'The photo did not work here', copied: 'Link to this exact view copied', copyFail: 'Copy the address from the address bar', noFull: 'Full screen is not available here', missed: 'Aim for the glowing disk',
    slow: 'This browser has no WebGL2, so a simpler version is running.', fail: 'The black hole could not start in this browser. Try a current version of Chrome, Firefox or Safari.',
    next: 'Next', back: 'Back', exit: 'End tour', step: 'of',
    dives: [[.6, 'Moving in. The arch above the hole is the far side of the disk.'], [4.8, 'Its light went over the top of the hole to reach you.'], [9.2, 'Now look back.'], [15, 'The whole universe shrinks into one window.'], [21, 'Your clock has almost stopped. At home, time races.'], [26.2, 'Nobody has ever come back from here.'], [30, '']],
    endTitle: 'You made it back', endTime: 'You lived through {a} seconds. At home, {b} went by.',
    endSoft: '{hole} is so large that you would cross the horizon without feeling a thing.',
    endHard: 'Around {hole} you would be pulled apart {x} from the centre, long before the horizon.',
    again: 'Dive again',
    tourStops: [
      ['The shadow', 'No light comes out of the dark circle. It looks about 2.6 times wider than the horizon itself, because the hole also swallows light that only passes close by.'],
      ['The photon ring', 'The thin line along the edge of the shadow is light that circled the hole before it escaped to you. At 1.5 radii, light itself can orbit.'],
      ['The arch', 'The disk is flat, like the rings of Saturn. The arch on top is its far side, lifted into view by bent light. Watch it fold flat as we switch the bending off and on.'],
      ['The bright side', 'The gas on the inner edge moves at half the speed of light. On the side where it comes towards you it looks brighter and bluer. Watch the difference fade when we switch that off.'],
      ['The gap', 'Closer than 3 radii no orbit is stable. Gas that crosses that line falls in within moments, so the disk has a hole in the middle.'],
      ['The folded sky', 'This grid is painted on the distant sky. Every line appears again near the shadow, because the light of one star can reach you by more than one path.'],
      ['An Einstein ring', 'A star is passing exactly behind the hole. Its light comes around every side at once, so a single star turns into a full ring.'],
      ['Slow time', 'We are very close now. One hour here is almost two at home, and the closer you hover, the bigger the gap. Ready to go all the way?'],
    ],
    aboutTitle: 'About this black hole', aboutReal: 'What is real',
    aboutRealText: 'For every pixel the page follows a ray of light backwards through curved space, using Einstein\'s equations for a black hole that does not spin. The shadow, the arch, the rings, the colour shifts and the clocks all come out of that calculation. Nothing is a video.',
    aboutArt: 'What is artistic', aboutArtText: 'The texture of the gas, the jets, the star field and the overall colours were chosen to look good. The gas around real holes is often so hot that it shines mostly in X-rays. Real black holes usually spin, which makes the shadow slightly lopsided.',
    aboutKeys: 'Keys', aboutData: 'No tracking, no cookies. Your language and settings stay in this browser.', more: 'More at vipertk.com',
    k_arrows: 'Orbit', k_zoom: 'Closer, farther', k_space: 'Pause time', k_d: 'Dive', k_t: 'Tour', k_l: 'Lab', k_p: 'Photo', k_m: 'Sound', k_f: 'Full screen', k_h: 'Hide the controls',
    canvas: 'Live black hole simulation. Use the arrow keys to orbit and plus or minus to move.', hidden: 'Controls hidden. Press H or tap with two fingers to bring them back.',
  },
  he: {
    title: 'אופק האירועים', pageTitle: 'אופק האירועים: חור שחור חי בדפדפן',
    hintMouse: 'גרירה מסובבת, גלגלת מקרבת. לחיצה על הדיסק זורקת לתוכו כוכב.',
    hintTouch: 'גרירה מסובבת, צביטה מקרבת. נגיעה בדיסק זורקת לתוכו כוכב.',
    loading: 'מכופפים אור…', other: 'EN', otherLabel: 'English', themeLabel: 'לוחות בהירים או כהים',
    dist: 'מרחק מהמרכז', clock: 'שעה כאן היא בבית', tide: 'מתיחה מהראש לרגליים',
    radii: 'רדיוסים', hours: 'שעות',
    dive: 'צלילה פנימה', out: 'לצאת מכאן', tour: 'סיור', lab: 'מעבדה', pause: 'השהיה', play: 'המשך', sound: 'סאונד', photo: 'שמירת תמונה', share: 'העתקת קישור', full: 'מסך מלא', about: 'הסבר ומקשים', close: 'סגירה',
    hole: 'איזה חור שחור?', light: 'אור', gas: 'גז', space: 'מסביב', time: 'זמן', picture: 'תמונה',
    bend: 'כיפוף האור', bendHelp: 'באפס האור נע ישר, כאילו אין כבידה.',
    dop: 'השפעת המהירות', dopHelp: 'גז שדוהר לכיוונך נראה בהיר וכחול יותר.',
    grid: 'רשת על השמיים', gridHelp: 'מראה איך השמיים שמאחור מתקפלים. כחול הוא צפון, כתום הוא דרום.',
    disk: 'הדיסק הזוהר', heat: 'חום הגז', jet: 'סילונים', star: 'כוכב וכוכב לכת במסלול', gpuOnly: 'דורש WebGL2, שלא פעיל בדפדפן הזה.',
    speed: 'מהירות הזמן', orbit: 'סיבוב איטי מסביב', expo: 'חשיפה', glow: 'הילה', quality: 'חדות', reset: 'איפוס הכול', undo: 'ביטול', wasReset: 'הכול חזר להתחלה.',
    q_auto: 'אוטומטית', q_low: 'קלה', q_high: 'גבוהה', q_ultra: 'מרבית',
    h_earth: 'כדור הארץ, מעוך', h_cyg: 'Cygnus X-1', h_sgr: 'Sagittarius A*', h_m87: 'M87*', h_ton: 'TON 618',
    f_earth: 'אם מועכים את כל כדור הארץ לחור שחור, האופק שלו יוצא בגודל של גולה.',
    f_cyg: 'בערך 21 שמשות, במרחק 7,000 שנות אור. הגוף הראשון שהוסכם שהוא חור שחור.',
    f_sgr: 'בערך 4.3 מיליון שמשות. זה החור שבמרכז הגלקסיה שלנו.',
    f_m87: 'בערך 6.5 מיליארד שמשות. ב-2019 הוא היה החור השחור הראשון שצולם.',
    f_ton: 'בערך 40 מיליארד שמשות, וההערכות משתנות. מהכבדים שמוכרים לנו.',
    size: 'רדיוס האופק', lap: 'סיבוב אחד בקצה הפנימי של הדיסק',
    mm: 'מ"מ', cm: 'ס"מ', m: 'מטר', km: 'ק"מ', mkm: 'מיליון ק"מ', bkm: 'מיליארד ק"מ', tkm: 'טריליון ק"מ',
    ns: 'ננו-שניות', us: 'מיקרו-שניות', ms: 'אלפיות שנייה', s: 'שניות', min: 'דקות', hr: 'שעות', day: 'ימים', yr: 'שנים',
    t_none: 'קטנה מכדי להרגיש', t_huge: 'יותר ממיליארד g', g: 'g',
    pausedMsg: 'הזמן עצור', shot: 'מצלמים', shotDone: 'התמונה נשמרה', shotFail: 'הצילום לא עבד כאן', copied: 'הקישור למבט הזה הועתק', copyFail: 'אפשר להעתיק את הכתובת משורת הכתובת', noFull: 'מסך מלא לא זמין כאן', missed: 'צריך לכוון לדיסק הזוהר',
    slow: 'בדפדפן הזה אין WebGL2, לכן רצה גרסה פשוטה יותר.', fail: 'החור השחור לא הצליח לעלות בדפדפן הזה. כדאי לנסות גרסה עדכנית של Chrome, Firefox או Safari.',
    next: 'הבא', back: 'הקודם', exit: 'סיום הסיור', step: 'מתוך',
    dives: [[.6, 'מתקרבים. הקשת מעל החור היא הצד האחורי של הדיסק.'], [4.8, 'האור שלה עקף את החור מלמעלה כדי להגיע לכאן.'], [9.2, 'ועכשיו מבט אחורה.'], [15, 'כל היקום מתכווץ לחלון אחד.'], [21, 'השעון כאן כמעט נעצר. בבית הזמן דוהר.'], [26.2, 'מכאן אף אחד לא חזר לספר.'], [30, '']],
    endTitle: 'חזרת בשלום', endTime: 'אצלך עברו {a} שניות. בבית עברו {b}.',
    endSoft: '{hole} כל כך גדול, שאפשר לחצות את האופק שלו בלי להרגיש כלום.',
    endHard: 'ליד {hole} הכבידה הייתה קורעת אותך כבר במרחק {x} מהמרכז, הרבה לפני האופק.',
    again: 'לצלול שוב',
    tourStops: [
      ['הצל', 'מהעיגול הכהה לא יוצא אור. הוא נראה רחב פי 2.6 בערך מהאופק עצמו, כי החור בולע גם אור שרק עובר קרוב אליו.'],
      ['טבעת האור', 'הקו הדק בשולי הצל הוא אור שהקיף את החור לפני שנמלט לכיוונך. במרחק 1.5 רדיוסים אפילו אור יכול לנוע במסלול.'],
      ['הקשת', 'הדיסק שטוח, כמו הטבעות של שבתאי. הקשת שלמעלה היא הצד האחורי שלו, שהאור המכופף מרים לתוך התמונה. רואים אותה מתיישרת כשהכיפוף נכבה ונדלק.'],
      ['הצד הבהיר', 'הגז בקצה הפנימי נע בחצי ממהירות האור. בצד שבו הוא מתקרב הוא נראה בהיר וכחול יותר. רואים את ההבדל נעלם כשמכבים את ההשפעה.'],
      ['הרווח', 'קרוב יותר מ-3 רדיוסים אין מסלול יציב. גז שעובר את הקו הזה נופל תוך רגע, ולכן יש לדיסק חור באמצע.'],
      ['השמיים המקופלים', 'הרשת הזאת מצוירת על השמיים הרחוקים. כל קו מופיע שוב ליד הצל, כי האור של כוכב אחד יכול להגיע ביותר מדרך אחת.'],
      ['טבעת איינשטיין', 'כוכב עובר בדיוק מאחורי החור. האור שלו עוקף אותו מכל הצדדים בבת אחת, וכוכב יחיד הופך לטבעת שלמה.'],
      ['זמן איטי', 'אנחנו כבר קרובים מאוד. שעה כאן היא כמעט שעתיים בבית, וככל שמתקרבים הפער גדל. ממשיכים עד הסוף?'],
    ],
    aboutTitle: 'על החור השחור הזה', aboutReal: 'מה אמיתי',
    aboutRealText: 'לכל פיקסל הדף עוקב אחרי קרן אור לאחור דרך חלל עקום, לפי המשוואות של איינשטיין לחור שחור שלא מסתובב. הצל, הקשת, הטבעות, שינויי הצבע והשעונים יוצאים כולם מהחישוב הזה. שום דבר כאן הוא לא סרטון.',
    aboutArt: 'מה אמנותי', aboutArtText: 'מרקם הגז, הסילונים, הכוכבים והצבעים נבחרו כדי שיהיה יפה. הגז סביב חורים אמיתיים חם לפעמים כל כך שהוא זוהר בעיקר בקרני רנטגן. חורים אמיתיים בדרך כלל מסתובבים, וזה מעוות מעט את הצל.',
    aboutKeys: 'מקשים', aboutData: 'בלי מעקב ובלי עוגיות. השפה וההגדרות נשארות בדפדפן הזה.', more: 'עוד ב-vipertk.com',
    k_arrows: 'סיבוב', k_zoom: 'קרוב, רחוק', k_space: 'עצירת הזמן', k_d: 'צלילה', k_t: 'סיור', k_l: 'מעבדה', k_p: 'תמונה', k_m: 'סאונד', k_f: 'מסך מלא', k_h: 'הסתרת הפקדים',
    canvas: 'סימולציה חיה של חור שחור. מקשי החצים מסובבים, פלוס ומינוס מקרבים ומרחיקים.', hidden: 'הפקדים מוסתרים. H או נגיעה בשתי אצבעות מחזירים אותם.',
  },
};

let lang = document.documentElement.lang === 'he' ? 'he' : 'en';
export const getLang = () => lang;
export const t = (key, vars) => {
  let s = TEXT[lang][key];
  if (vars) for (const k in vars) s = s.replace('{' + k + '}', vars[k]);
  return s;
};

export function applyLang(next) {
  lang = next;
  const root = document.documentElement;
  root.lang = lang; root.dir = lang === 'he' ? 'rtl' : 'ltr';
  document.title = t('pageTitle');
  for (const e of document.querySelectorAll('[data-t]')) e.textContent = t(e.dataset.t);
  for (const e of document.querySelectorAll('[data-l]')) { const s = t(e.dataset.l); e.setAttribute('aria-label', s); if (e.tagName === 'BUTTON') e.title = s; }
}

const num = (x, digits = 3) => x.toLocaleString('en-US', x >= 100 ? { maximumFractionDigits: 0 } : { maximumSignificantDigits: digits });
export function lengthText(km) {
  const m = km * 1000;
  if (m < .01) return num(m * 1000) + ' ' + t('mm');
  if (m < 1) return num(m * 100) + ' ' + t('cm');
  if (km < 1) return num(m) + ' ' + t('m');
  if (km < 1e6) return num(km) + ' ' + t('km');
  if (km < 1e9) return num(km / 1e6) + ' ' + t('mkm');
  if (km < 1e12) return num(km / 1e9) + ' ' + t('bkm');
  return num(km / 1e12) + ' ' + t('tkm');
}
export function timeText(s) {
  for (const [limit, unit, key] of [[1e-6, 1e-9, 'ns'], [1e-3, 1e-6, 'us'], [1, 1e-3, 'ms'], [100, 1, 's'], [5400, 60, 'min'], [172800, 3600, 'hr'], [6.3e7, 86400, 'day']]) if (s < limit) return num(s / unit, 2) + ' ' + t(key);
  return num(s / 3.156e7, 2) + ' ' + t('yr');
}
export const tideText = g => g < 1e-4 ? t('t_none') : g > 1e9 ? t('t_huge') : num(g, 2) + ' ' + t('g');
