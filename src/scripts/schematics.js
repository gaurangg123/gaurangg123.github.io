/* ---------- project schematics: each drawing moves only while it is on screen ----------
   and motion is allowed; otherwise it stays a still drawing. */
// @ts-check
(function () {
  'use strict';
  var DF = window.DF;
  DF.each(document.querySelectorAll('[data-sk]'), function (el) {
    var seen = false;
    var set = function () { el.classList.toggle('is-live', DF.motionOn() && seen); };
    DF.watch(el, function (on) { seen = on; set(); }, '0px 0px -10% 0px');
    DF.onMotion(set);
  });
})();
