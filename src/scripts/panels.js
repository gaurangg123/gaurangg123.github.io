/* ---------- panels: open a tile's short read over the home screen ----------
   The address names the open panel (#about, #knowledge-portal), so links can be shared
   and Back works. Opening from the page adds a history entry; closing returns to where
   the visitor started. While a panel is open it behaves as a modal dialog: the page
   behind is inert, Tab stays inside, Escape or a click outside closes it, and focus goes
   back to the tile that opened it. Opened from a tile, the panel grows out of it, and
   shrinks back into it when it closes (not under reduced motion). Where the pointer can hover, the Work list shows a
   drawing of whichever project is pointed at (src/styles/panels.css hides it elsewhere). */
// @ts-check
(function () {
  'use strict';
  var DF = window.DF;
  /** @type {Record<string, HTMLElement>} */
  var panels = {};
  DF.each(document.querySelectorAll('[data-panel]'), function (/** @type {HTMLElement} */ el) {
    panels[el.id] = el;
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
  });
  if (!panels.work) return;
  var behind = /** @type {HTMLElement[]} */ (Array.prototype.slice.call(document.querySelectorAll('body > :not([data-panel]):not(script)')));
  /** @type {HTMLElement|null} */ var open = null;
  /** @type {HTMLElement|null} */ var source = null;    // the tile just clicked, if any
  /** @type {null | (() => void)} */ var settle = null; // finishes a closing animation at once
  var depth = 0;   // how many panels deep the current history entry is; going down means Back

  /** @returns {{df: number, from: string}} */
  var state = function () { var s = history.state; return s && typeof s.df === 'number' ? s : { df: 0, from: '' }; };
  var idOf = function () { var id = decodeURIComponent(location.hash.slice(1)); return panels[id] ? id : ''; };

  /* old links to the homepage point at their new panels: #/trk-01 … #/trk-05 and #px-<slug>
     → the project, #projects → Work, #expertise → Skills; sections that no longer exist
     (#home, #architecture, #query, #terminal, #top) → the home screen */
  var TRK = ['knowledge-portal', 'business-sheet', 'contract-intelligence', 'resume-matching', 'data-migration'];
  /** @type {Record<string, string>} */
  var OLD = { '#projects': '#work', '#expertise': '#skills', '#home': '', '#top': '', '#architecture': '', '#query': '', '#terminal': '' };
  var upgrade = function () {
    var h = location.hash, m = h.match(/^#\/trk-0([1-5])$/), p = h.match(/^#px-([a-z-]+)$/);
    var to = m ? '#' + TRK[+m[1] - 1] : p ? '#' + p[1] : Object.prototype.hasOwnProperty.call(OLD, h) ? OLD[h] : null;
    if (to !== null) history.replaceState(history.state, '', location.pathname + location.search + to);
  };

  /** @param {boolean} on */
  var shield = function (on) {
    DF.root.classList.toggle('has-panel', on);
    document.dispatchEvent(new CustomEvent('df:panel', { detail: on }));
    behind.forEach(function (el) { if (on) el.setAttribute('inert', ''); else el.removeAttribute('inert'); });
  };

  /* focus is set just after the history step: on Back, the browser clears focus while it
     moves to the new address, after this script has run */
  var turn = 0;
  /** @param {HTMLElement|null} el */
  var focusSoon = function (el) {
    var t = ++turn;
    if (el) setTimeout(function () { if (t === turn) el.focus({ preventScroll: true }); }, 0);
  };

  /** going back to `to` from `from`: the link in `to` that led to `from`, to focus again */
  var landing = function (/** @type {HTMLElement} */ to, /** @type {string} */ from) {
    return /** @type {HTMLElement|null} */ (from ? to.querySelector('a[href="#' + from + '"]:not(.panel__back)') : null);
  };

  /* ---------- the tile ↔ panel animation ----------
     The card moves and scales between the tile's box and its own; its content fades in once
     the card has mostly grown (and out first when it shrinks), so nothing reads stretched. */
  var EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';
  /** keyframes that take the card from the tile's box to its own */
  var fromTile = function (/** @type {HTMLElement} */ box, /** @type {HTMLElement} */ tile) {
    var a = tile.getBoundingClientRect(), b = box.getBoundingClientRect();
    var sx = a.width / b.width, sy = a.height / b.height;
    return [
      { transform: 'translate(' + (a.left - b.left) + 'px, ' + (a.top - b.top) + 'px) scale(' + sx + ', ' + sy + ')', borderRadius: (16 / sx) + 'px / ' + (16 / sy) + 'px' },
      { transform: 'none', borderRadius: '20px' },
    ];
  };
  var parts = function (/** @type {HTMLElement} */ box) { return Array.prototype.slice.call(box.children); };
  var grow = function (/** @type {HTMLElement} */ panel, /** @type {HTMLElement} */ tile) {
    var box = /** @type {HTMLElement} */ (panel.querySelector('.panel__box'));
    panel.classList.add('is-morph');
    // is-morph stays until the panel closes: removing it when this ends would restart the
    // card's CSS fade-in, and the card would blink out (showing the page behind) and back in
    box.animate(fromTile(box, tile), { duration: 460, easing: EASE });
    parts(box).forEach(function (el) { el.animate([{ opacity: 0 }, { opacity: 0, offset: 0.4 }, { opacity: 1 }], { duration: 460, easing: 'ease-out' }); });
  };
  var shrink = function (/** @type {HTMLElement} */ panel, /** @type {HTMLElement} */ tile) {
    var box = /** @type {HTMLElement} */ (panel.querySelector('.panel__box'));
    panel.classList.add('is-morph');
    var a = box.animate(fromTile(box, tile).reverse(), { duration: 340, easing: EASE, fill: 'forwards' });
    var fades = [panel.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 340, easing: 'ease-in', fill: 'forwards' })];
    parts(box).forEach(function (el) { fades.push(el.animate([{ opacity: 1 }, { opacity: 0, offset: 0.35 }, { opacity: 0 }], { duration: 340, fill: 'forwards' })); });
    var done = false;
    settle = function () {
      if (done) return;
      done = true; settle = null;
      if (panel !== open) panel.classList.remove('is-open', 'is-swap', 'is-morph');
      a.cancel(); fades.forEach(function (f) { f.cancel(); });
    };
    a.onfinish = settle;
  };

  /* show what the address names: a panel, or the home screen */
  var render = function () {
    upgrade();
    var id = idOf();
    var next = id ? panels[id] : null;
    var df = state().df, back = df < depth;
    depth = df;
    var tile = source; source = null;
    // (Back fires popstate and hashchange: the second finds nothing to change)
    if (next === open) return;
    if (settle) settle();
    var prev = open;
    var was = prev ? prev.id : '';
    var motion = DF.motionOn();
    open = next;
    if (next) {
      if (prev) prev.classList.remove('is-open', 'is-swap', 'is-morph');
      next.classList.toggle('is-swap', !!prev);
      next.classList.add('is-open');
      if (tile && !prev && motion) grow(next, tile);
      // focus goes to the card, not the panel itself: on Back, the browser would focus the
      // element the address names (the panel), undoing a more useful focus
      var box = /** @type {HTMLElement} */ (next.querySelector('.panel__box'));
      box.scrollTop = 0;
      if (!prev) shield(true);
      if (id === 'work') peekFirst();
      focusSoon((back && landing(next, was)) || box);
    } else {
      shield(false);
      // back on the home screen: focus the tile that leads to where the visitor was
      var home = /** @type {HTMLElement|null} */ (document.querySelector('.tile[href="#' + was + '"]') || (was ? document.querySelector('.tile[href="#work"]') : null));
      if (prev && home && motion) shrink(prev, home);
      else if (prev) prev.classList.remove('is-open', 'is-swap', 'is-morph');
      focusSoon(home);
    }
  };

  /** go to a panel ('' for home), as a new history entry, or back when that's where it was */
  var go = function (/** @type {string} */ id) {
    var s = state();
    var here = idOf();
    if (id === here) { source = null; return; }
    if (!id) {                                   // close: return to the entry before the first panel
      if (s.df > 0) history.go(-s.df);
      else { history.replaceState(null, '', location.pathname + location.search); render(); }
      return;
    }
    if (s.df > 0 && s.from === id) { history.back(); return; }
    history.pushState({ df: s.df + 1, from: here }, '', '#' + id);
    render();
  };

  /* links to panels, the close buttons, and a click on the dimmed backdrop */
  document.addEventListener('click', function (e) {
    var t = /** @type {Element} */ (e.target);
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (open && t === open) { go(''); return; }
    var a = t.closest && t.closest('a[href^="#"]');
    if (!a) return;
    var id = (a.getAttribute('href') || '').slice(1);
    if (a.hasAttribute('data-close')) { e.preventDefault(); go(''); return; }
    if (panels[id]) { e.preventDefault(); source = a.classList.contains('tile') ? /** @type {HTMLElement} */ (a) : null; go(id); }
  });

  document.addEventListener('keydown', function (e) {
    if (!open) return;
    if (e.key === 'Escape') { e.preventDefault(); go(''); return; }
    if (e.key !== 'Tab') return;
    // keep Tab inside the open panel
    var list = Array.prototype.filter.call(open.querySelectorAll('a[href], button:not([disabled]), [tabindex="0"]'), function (/** @type {HTMLElement} */ el) { return el.offsetParent !== null; });
    if (!list.length) return;
    var first = list[0], last = list[list.length - 1], at = document.activeElement;
    if (e.shiftKey && (at === first || (at && at.classList.contains('panel__box')))) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && at === last) { e.preventDefault(); first.focus(); }
  });

  window.addEventListener('popstate', render);
  window.addEventListener('hashchange', render);

  /* ---------- Work: the peek ---------- */
  var cards = /** @type {HTMLElement[]} */ (Array.prototype.slice.call(document.querySelectorAll('[data-peek-for]')));
  var items = /** @type {HTMLElement[]} */ (Array.prototype.slice.call(document.querySelectorAll('[data-peek]')));
  /** @param {string} slug */
  var peek = function (slug) {
    cards.forEach(function (c) { c.classList.toggle('is-on', c.getAttribute('data-peek-for') === slug); });
    items.forEach(function (i) { i.classList.toggle('is-on', i.getAttribute('data-peek') === slug); });
  };
  var peekFirst = function () { if (items[0]) peek(/** @type {string} */ (items[0].getAttribute('data-peek'))); };
  var canHover = window.matchMedia('(hover: hover)');
  items.forEach(function (i) {
    var slug = /** @type {string} */ (i.getAttribute('data-peek'));
    i.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse' || canHover.matches) peek(slug); });
    i.addEventListener('focus', function () { peek(slug); });
  });
  depth = state().df;
  render();
})();
