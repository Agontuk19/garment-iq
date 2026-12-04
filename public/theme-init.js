// Applies the saved (or system) colour theme before the app renders, so there is no flash.
// Kept as an external file so the Content-Security-Policy can stay strict (no inline scripts).
(function () {
  try {
    var t = localStorage.getItem('giq-theme');
    if (t !== 'light' && t !== 'dark') t = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    document.documentElement.dataset.theme = t;
  } catch (e) {
    document.documentElement.dataset.theme = 'light';
  }
})();
