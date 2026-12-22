// Runs before the first paint so the page never flashes the wrong theme or language.
(function () {
  var root = document.documentElement, get = function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } };
  var asked = new URLSearchParams(location.search).get('lang');
  var lang = asked === 'he' || asked === 'en' ? asked : get('lang') || (/^(he|iw)\b/i.test(navigator.language || '') ? 'he' : 'en');
  root.lang = lang;
  root.dir = lang === 'he' ? 'rtl' : 'ltr';
  root.dataset.theme = get('theme') === 'light' ? 'light' : 'dark';
})();
