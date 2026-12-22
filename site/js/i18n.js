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
    lines: {
      dive: [[.6, 'Moving in. The arch above the hole is the far side of the disk.'], [4.8, 'Its light went over the top of the hole to reach you.'], [8.6, 'Now look back.'], [15, 'The whole universe shrinks into one window.'], [21, 'Your clock has almost stopped. At home, time races.'], [26.2, 'Nobody has ever come back from here.'], [30, '']],
      fall: ['Engines off. From here, gravity does everything.', 'You are falling, and you feel no weight at all.', 'The point of no return is just ahead.', 'You have crossed it. No wall, no flash. Nothing marks the spot.', 'The sky is still there. But every path now leads down.', 'All the light of the universe is squeezed into a ring around you.', 'Here, everything we know about physics ends.', ''],
      worm: [[.8, 'This is not a hole. It is a door.'], [5, 'Inside it, another sky.'], [10, 'The tunnel is short. The two ends may be galaxies apart.'], [15.5, 'You are through.'], [19, 'A world no telescope at home will ever see.'], [25.5, 'Behind you, in the doorway, is the sky you came from.'], [32, '']],
      pair: [[.8, 'Two black holes, each about 30 times as heavy as the Sun.'], [6.5, 'Every lap shakes space itself, and that costs them energy.'], [13, 'So they sink closer, and circle faster.'], [19.5, 'On Earth, this arrives as a hum that climbs and climbs.'], [26.9, 'One.'], [29.5, 'For an instant it outshone all the stars in the universe, without a single ray of light.'], [35.5, '']],
    },
    endTitle: 'You made it back', endTime: 'You lived through {a} seconds. At home, {b} went by.',
    endSoft: '{hole} is so large that you would cross the horizon without feeling a thing.',
    endHard: 'Around {hole} you would be pulled apart {x} from the centre, long before the horizon.',
    again: 'Dive again',
    fallTitle: 'Nobody can tell you the rest', fallTime: 'From the horizon to the centre of {hole}: {a} on your own clock. The bigger the hole, the longer the fall.', fallNote: 'The view inside was traced with the same equations as the view outside. What really happens at the very centre is still unknown.', viaWorm: 'Out through a wormhole',
    pairTitle: 'Three suns, gone', pairText: 'About three suns’ worth of matter turned into waves. In 2015, detectors on Earth caught a wave just like this after 1.3 billion years on the road.', pairNote: 'Slowed down so you can follow. The ripples are hugely exaggerated, and light around two holes is approximated here.',
    wormTitle: 'You are on the other side', wormText: 'Drag to look around, scroll to move through the tunnel.', wormNote: 'Wormholes are allowed by Einstein’s equations, but nobody has ever found one.', look: 'Look around', home: 'Go home', again2: 'Again',
    journeys: 'Journeys', pick: 'Where to?', video: 'Record a video', stopVideo: 'Stop recording', recording: 'Recording', videoDone: 'Video saved', videoFail: 'Recording is not available in this browser', needGpu: 'Needs WebGL2', getReady: 'Getting ready…', soundOffer: 'This one is worth hearing', soundOnBtn: 'Turn sound on',
    j_tour: 'Guided tour', js_tour: 'What you are looking at, in nine stops', j_fall: 'Fall in', js_fall: 'Through the horizon, down to the centre', j_dive: 'The edge', js_dive: 'Hover at the horizon while time stops', j_worm: 'Wormhole', js_worm: 'Fly through to another sky', j_pair: 'Collision', js_pair: 'Two black holes become one', j_photo: 'Your picture', js_photo: 'See a photo or yourself bent by gravity',
    photoTitle: 'Your picture behind the hole', photoText: 'Pick a photo or turn on the camera. The picture becomes the sky, and the black hole bends it.', photoSafe: 'It stays in this browser and is never sent anywhere.', choose: 'Choose a photo', camera: 'Use the camera', removePic: 'Back to the stars', noCamera: 'The camera is not available', badPic: 'This file did not open as a picture',
    left: 'Time to the centre', throat: 'Distance to the doorway', side: 'You are', sideHome: 'on our side', sideFar: 'on the other side', sideIn: 'inside the tunnel', apart: 'Distance apart', pitch: 'Pitch of the wave', pace: 'Speed of each hole', ofLight: 'of light speed', merged: 'joined', silent: 'silence', tunnel: 'tunnel widths',
    spin: 'Spin', spinHelp: 'A spinning hole drags space along. The shadow flattens on one side and the gas orbits closer.',
    tourStops: [
      ['The shadow', 'No light comes out of the dark circle. It looks about 2.6 times wider than the horizon itself, because the hole also swallows light that only passes close by.'],
      ['The photon ring', 'The thin line along the edge of the shadow is light that circled the hole before it escaped to you. At 1.5 radii, light itself can orbit.'],
      ['The arch', 'The disk is flat, like the rings of Saturn. The arch on top is its far side, lifted into view by bent light. Watch it fold flat as we switch the bending off and on.'],
      ['The bright side', 'The gas on the inner edge moves at half the speed of light. On the side where it comes towards you it looks brighter and bluer. Watch the difference fade when we switch that off.'],
      ['The gap', 'Closer than 3 radii no orbit is stable. Gas that crosses that line falls in within moments, so the disk has a hole in the middle.'],
      ['The folded sky', 'This grid is painted on the distant sky. Every line appears again near the shadow, because the light of one star can reach you by more than one path.'],
      ['An Einstein ring', 'A star is passing exactly behind the hole. Its light comes around every side at once, so a single star turns into a full ring.'],
      ['A spinning hole', 'Most real black holes spin, and drag space around with them. Light on one side gets a push and on the other a brake, so the shadow turns lopsided and the disk reaches much closer in.'],
      ['Slow time', 'We are very close now. One hour here is almost two at home, and the closer you hover, the bigger the gap. Ready to go all the way?'],
    ],
    aboutTitle: 'About this black hole', aboutReal: 'What is real',
    aboutRealText: 'For every pixel the page follows a ray of light backwards through curved space, using Einstein\'s equations, for still and for spinning black holes, outside the horizon and inside it. The shadow, the arch, the rings, the colour shifts and the clocks all come out of that calculation. Nothing is a video.',
    aboutArt: 'What is artistic', aboutArtText: 'The texture of the gas, the jets, the star field and the overall colours were chosen to look good. The gas around real holes is often so hot that it shines mostly in X-rays. The spins of the five holes are estimates, and the light around two colliding holes is an approximation.',
    aboutKeys: 'Keys', aboutData: 'No tracking, no cookies. Your language and settings stay in this browser.', more: 'More at vipertk.com',
    k_arrows: 'Orbit', k_zoom: 'Closer, farther', k_space: 'Pause time', k_j: 'Journeys', k_d: 'Fall in', k_t: 'Tour', k_v: 'Video', k_l: 'Lab', k_p: 'Photo', k_m: 'Sound', k_f: 'Full screen', k_h: 'Hide the controls',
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
    lines: {
      dive: [[.6, 'מתקרבים. הקשת מעל החור היא הצד האחורי של הדיסק.'], [4.8, 'האור שלה עקף את החור מלמעלה כדי להגיע לכאן.'], [8.6, 'ועכשיו מבט אחורה.'], [15, 'כל היקום מתכווץ לחלון אחד.'], [21, 'השעון כאן כמעט נעצר. בבית הזמן דוהר.'], [26.2, 'מכאן אף אחד לא חזר לספר.'], [30, '']],
      fall: ['המנועים כבויים. מכאן הכבידה עושה הכול.', 'נופלים, ולא מרגישים שום משקל.', 'נקודת האל-חזור ממש לפנינו.', 'עברנו אותה. בלי קיר ובלי הבזק. שום דבר לא מסמן את המקום.', 'השמיים עדיין שם. אבל כל דרך מובילה עכשיו למטה.', 'כל האור של היקום נמעך לטבעת אחת מסביב.', 'כאן נגמר כל מה שאנחנו יודעים על פיזיקה.', ''],
      worm: [[.8, 'זה לא חור. זאת דלת.'], [5, 'ובתוכה שמיים אחרים.'], [10, 'המנהרה קצרה. בין שני הקצוות אולי מפרידות גלקסיות.'], [15.5, 'עברנו.'], [19, 'עולם ששום טלסקופ בבית לא יראה לעולם.'], [25.5, 'מאחור, בתוך הפתח, נשארו השמיים שמהם באנו.'], [32, '']],
      pair: [[.8, 'שני חורים שחורים, כל אחד כבד בערך פי 30 מהשמש.'], [6.5, 'כל סיבוב מרעיד את החלל עצמו, וזה עולה להם באנרגיה.'], [13, 'אז הם שוקעים זה אל זה, ומסתובבים מהר יותר.'], [19.5, 'לכדור הארץ זה מגיע כזמזום שהולך ועולה.'], [26.9, 'אחד.'], [29.5, 'לרגע הוא גבר על כל הכוכבים ביקום, בלי קרן אור אחת.'], [35.5, '']],
    },
    endTitle: 'חזרת בשלום', endTime: 'אצלך עברו {a} שניות. בבית עברו {b}.',
    endSoft: '{hole} כל כך גדול, שאפשר לחצות את האופק שלו בלי להרגיש כלום.',
    endHard: 'ליד {hole} הכבידה הייתה קורעת אותך כבר במרחק {x} מהמרכז, הרבה לפני האופק.',
    again: 'לצלול שוב',
    fallTitle: 'את ההמשך אף אחד לא יודע', fallTime: 'מהאופק ועד המרכז של {hole}: {a} לפי השעון שלך. ככל שהחור גדול יותר, הנפילה ארוכה יותר.', fallNote: 'המראה בפנים חושב באותן משוואות כמו המראה בחוץ. מה באמת קורה במרכז עצמו עדיין לא ידוע.', viaWorm: 'לצאת דרך חור תולעת',
    pairTitle: 'שלוש שמשות נעלמו', pairText: 'חומר במשקל של בערך שלוש שמשות הפך לגלים. ב-2015 גלאים בכדור הארץ קלטו גל בדיוק כזה, אחרי 1.3 מיליארד שנים בדרך.', pairNote: 'התנועה הואטה כדי שאפשר יהיה לעקוב. האדוות מוגזמות מאוד, והאור סביב שני חורים מחושב כאן בקירוב.',
    wormTitle: 'הגעת לצד השני', wormText: 'גרירה מסתכלת מסביב, גלגלת או צביטה נעות דרך המנהרה.', wormNote: 'המשוואות של איינשטיין מרשות חורי תולעת, אבל אף אחד עוד לא מצא אחד.', look: 'להסתכל מסביב', home: 'הביתה', again2: 'שוב',
    journeys: 'מסעות', pick: 'לאן נוסעים?', video: 'הקלטת סרטון', stopVideo: 'עצירת ההקלטה', recording: 'מקליטים', videoDone: 'הסרטון נשמר', videoFail: 'הקלטה לא זמינה בדפדפן הזה', needGpu: 'דורש WebGL2', getReady: 'מתכוננים…', soundOffer: 'את זה כדאי גם לשמוע', soundOnBtn: 'להדליק סאונד',
    j_tour: 'סיור מודרך', js_tour: 'מה רואים כאן, בתשע תחנות', j_fall: 'נפילה פנימה', js_fall: 'דרך האופק, עד המרכז', j_dive: 'על הקצה', js_dive: 'מרחפים מעל האופק כשהזמן נעצר', j_worm: 'חור תולעת', js_worm: 'טסים דרכו לשמיים אחרים', j_pair: 'התנגשות', js_pair: 'שני חורים שחורים הופכים לאחד', j_photo: 'התמונה שלך', js_photo: 'הכבידה מכופפת תמונה או אותך',
    photoTitle: 'התמונה שלך מאחורי החור', photoText: 'אפשר לבחור תמונה או להדליק מצלמה. התמונה הופכת לשמיים, והחור השחור מכופף אותה.', photoSafe: 'היא נשארת בדפדפן הזה ולא נשלחת לשום מקום.', choose: 'בחירת תמונה', camera: 'הפעלת מצלמה', removePic: 'חזרה לכוכבים', noCamera: 'המצלמה לא זמינה', badPic: 'הקובץ הזה לא נפתח כתמונה',
    left: 'זמן עד המרכז', throat: 'מרחק מהפתח', side: 'המיקום שלך', sideHome: 'בצד שלנו', sideFar: 'בצד השני', sideIn: 'בתוך המנהרה', apart: 'המרחק ביניהם', pitch: 'גובה הצליל של הגל', pace: 'מהירות כל חור', ofLight: 'ממהירות האור', merged: 'התאחדו', silent: 'שקט', tunnel: 'רוחבי מנהרה',
    spin: 'סיבוב', spinHelp: 'חור שמסתובב גורר איתו את החלל. הצל משתטח בצד אחד והגז מתקרב יותר.',
    tourStops: [
      ['הצל', 'מהעיגול הכהה לא יוצא אור. הוא נראה רחב פי 2.6 בערך מהאופק עצמו, כי החור בולע גם אור שרק עובר קרוב אליו.'],
      ['טבעת האור', 'הקו הדק בשולי הצל הוא אור שהקיף את החור לפני שנמלט לכיוונך. במרחק 1.5 רדיוסים אפילו אור יכול לנוע במסלול.'],
      ['הקשת', 'הדיסק שטוח, כמו הטבעות של שבתאי. הקשת שלמעלה היא הצד האחורי שלו, שהאור המכופף מרים לתוך התמונה. רואים אותה מתיישרת כשהכיפוף נכבה ונדלק.'],
      ['הצד הבהיר', 'הגז בקצה הפנימי נע בחצי ממהירות האור. בצד שבו הוא מתקרב הוא נראה בהיר וכחול יותר. רואים את ההבדל נעלם כשמכבים את ההשפעה.'],
      ['הרווח', 'קרוב יותר מ-3 רדיוסים אין מסלול יציב. גז שעובר את הקו הזה נופל תוך רגע, ולכן יש לדיסק חור באמצע.'],
      ['השמיים המקופלים', 'הרשת הזאת מצוירת על השמיים הרחוקים. כל קו מופיע שוב ליד הצל, כי האור של כוכב אחד יכול להגיע ביותר מדרך אחת.'],
      ['טבעת איינשטיין', 'כוכב עובר בדיוק מאחורי החור. האור שלו עוקף אותו מכל הצדדים בבת אחת, וכוכב יחיד הופך לטבעת שלמה.'],
      ['חור שמסתובב', 'רוב החורים השחורים האמיתיים מסתובבים וגוררים איתם את החלל. בצד אחד האור מקבל דחיפה ובצד השני בלימה, ולכן הצל יוצא עקום והדיסק מגיע הרבה יותר קרוב.'],
      ['זמן איטי', 'אנחנו כבר קרובים מאוד. שעה כאן היא כמעט שעתיים בבית, וככל שמתקרבים הפער גדל. ממשיכים עד הסוף?'],
    ],
    aboutTitle: 'על החור השחור הזה', aboutReal: 'מה אמיתי',
    aboutRealText: 'לכל פיקסל הדף עוקב אחרי קרן אור לאחור דרך חלל עקום, לפי המשוואות של איינשטיין, לחור עומד ולחור מסתובב, מחוץ לאופק וגם בתוכו. הצל, הקשת, הטבעות, שינויי הצבע והשעונים יוצאים כולם מהחישוב הזה. שום דבר כאן הוא לא סרטון.',
    aboutArt: 'מה אמנותי', aboutArtText: 'מרקם הגז, הסילונים, הכוכבים והצבעים נבחרו כדי שיהיה יפה. הגז סביב חורים אמיתיים חם לפעמים כל כך שהוא זוהר בעיקר בקרני רנטגן. הסיבוב של חמשת החורים הוא הערכה, והאור סביב שני חורים מתנגשים מחושב בקירוב.',
    aboutKeys: 'מקשים', aboutData: 'בלי מעקב ובלי עוגיות. השפה וההגדרות נשארות בדפדפן הזה.', more: 'עוד ב-vipertk.com',
    k_arrows: 'סיבוב', k_zoom: 'קרוב, רחוק', k_space: 'עצירת הזמן', k_j: 'מסעות', k_d: 'נפילה פנימה', k_t: 'סיור', k_v: 'סרטון', k_l: 'מעבדה', k_p: 'תמונה', k_m: 'סאונד', k_f: 'מסך מלא', k_h: 'הסתרת הפקדים',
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
