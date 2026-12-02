/* ---------- scrollytelling: a pinned picture that follows the words being read ----------
   In a [data-scrolly] box, the current step is the last [data-step] whose top has passed
   the middle of the screen. The box gets --progress (0 to 1) and the current step's tone;
   the step, its [data-step-link] and its [data-scene] are marked, and the counter, name
   and short line follow. A stage link scrolls its step to just above the middle of the
   screen and moves focus to it. Without JavaScript every step simply reads in turn. */
// @ts-check
(function () {
  'use strict';
  var DF = window.DF;
  /** @param {number} i */
  var pad = function (i) { return String(i).padStart(2, '0'); };
  DF.each(document.querySelectorAll('[data-scrolly]'), function (box) {
    var steps = /** @type {NodeListOf<HTMLElement>} */ (box.querySelectorAll('[data-step]'));
    var links = /** @type {NodeListOf<HTMLAnchorElement>} */ (box.querySelectorAll('[data-step-link]'));
    var scenes = /** @type {NodeListOf<HTMLElement>} */ (box.querySelectorAll('[data-scene]'));
    var panel = /** @type {HTMLElement|null} */ (box.querySelector('[data-scrolly-panel]'));
    var count = box.querySelector('[data-step-count]');
    var name = box.querySelector('[data-step-name]');
    var short = box.querySelector('[data-step-short]');
    var n = steps.length;
    if (!n) return;
    var cur = -1;
    box.classList.add('is-live');

    /** @param {number} i */
    var set = function (i) {
      if (i === cur) return;
      cur = i;
      DF.each(steps, function (s, k) { s.classList.toggle('is-on', k === i); s.classList.toggle('is-done', k < i); });
      DF.each(links, function (a, k) {
        if (k === i) a.setAttribute('aria-current', 'step'); else a.removeAttribute('aria-current');
        a.classList.toggle('is-done', k < i);
      });
      DF.each(scenes, function (sc, k) { sc.classList.toggle('is-on', k === i); });
      box.style.setProperty('--progress', String(n > 1 ? i / (n - 1) : 1));
      var tone = steps[i].getAttribute('data-tone');
      if (tone && panel) panel.setAttribute('data-tone', tone);
      if (count) count.textContent = pad(i + 1);
      if (name) name.textContent = steps[i].getAttribute('data-name') || '';
      if (short) short.textContent = steps[i].getAttribute('data-short') || '';
    };

    var queued = false;
    var measure = function () {
      queued = false;
      var line = window.innerHeight * 0.5, at = 0;
      for (var k = 0; k < n; k++) if (steps[k].getBoundingClientRect().top <= line) at = k;
      set(at);
    };
    window.addEventListener('scroll', function () { if (!queued) { queued = true; requestAnimationFrame(measure); } }, { passive: true });
    window.addEventListener('resize', measure, { passive: true });
    measure();

    // a stage link: bring its words to just above the middle of the screen
    DF.each(links, function (a, k) {
      a.addEventListener('click', function (/** @type {MouseEvent} */ e) {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
        e.preventDefault();
        var s = steps[k];
        var top = s.getBoundingClientRect().top + window.pageYOffset - window.innerHeight * 0.3;
        window.scrollTo({ top: Math.max(0, top), behavior: DF.motionOn() ? 'smooth' : 'auto' });
        set(k);
        s.focus({ preventScroll: true });
      });
    });
  });
})();
