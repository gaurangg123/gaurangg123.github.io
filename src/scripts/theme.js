/* ---------- light / dark theme ----------
   Dark is the default; the visitor's choice is remembered. The inline head script
   applies it before the first paint, so there is no flash of the other theme. */
// @ts-check
(function () {
  'use strict';
  var DF = window.DF;
  var meta = document.querySelector('meta[name="theme-color"]');
  var current = function () { return DF.root.getAttribute('data-theme') === 'light' ? 'light' : 'dark'; };
  var render = function () {
    var t = current();
    if (meta) meta.setAttribute('content', t === 'light' ? '#FFFFFF' : '#0A0A0A');
    DF.each(document.querySelectorAll('[data-theme-toggle]'), function (b) {
      b.setAttribute('aria-pressed', String(t === 'light'));
      var l = b.querySelector('[data-theme-label]');
      if (l) l.textContent = t === 'light' ? 'Switch to dark theme' : 'Switch to light theme';
    });
  };
  /** @param {string} next */
  var apply = function (next) {
    DF.root.setAttribute('data-theme', next);
    try { localStorage.setItem('df-theme', next); } catch (e) { /* private mode: not remembered */ }
    render();
    document.dispatchEvent(new CustomEvent('df:theme'));
  };
  /* the switch: the new theme spreads out in a circle from the button (a view
     transition); where that isn't supported, colours fade briefly; under reduced
     motion it is instant */
  DF.each(document.querySelectorAll('[data-theme-toggle]'), function (b) {
    b.addEventListener('click', function () {
      var next = current() === 'light' ? 'dark' : 'light';
      var root = DF.root;
      if (!DF.motionOn()) { apply(next); return; }
      if (typeof document.startViewTransition !== 'function') {
        root.classList.add('theme-fade');
        apply(next);
        setTimeout(function () { root.classList.remove('theme-fade'); }, 420);
        return;
      }
      var r = b.getBoundingClientRect();
      var x = Math.round(r.left + r.width / 2), y = Math.round(r.top + r.height / 2);
      var radius = Math.ceil(Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y)));
      root.classList.add('theme-switching');
      var vt = document.startViewTransition(function () { apply(next); });
      vt.ready.then(function () {
        root.animate(
          { clipPath: ['circle(0px at ' + x + 'px ' + y + 'px)', 'circle(' + radius + 'px at ' + x + 'px ' + y + 'px)'] },
          { duration: 620, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', pseudoElement: '::view-transition-new(root)' }
        );
      }).catch(function () { /* skipped: the theme is already applied */ });
      vt.finished.finally(function () { root.classList.remove('theme-switching'); });
    });
  });
  render();
})();
