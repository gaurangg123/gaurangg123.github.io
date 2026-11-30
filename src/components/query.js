// Query the Engineer: its own page at /query-engineer/, and the homepage invitation to it.
// The assistant is local and transparent: it answers from the portfolio's structured data
// (src/data/query.js) with src/scripts/query-engine.js. Without JavaScript the page shows
// the same engine's answers to the suggested questions, rendered at build time.
const { answer } = require('../scripts/query-engine.js');
const { icon, esc, ext } = require('./ui.js');

/** a link from an answer: data-only hrefs, resolved against the page's base */
const link = (href, inner, base, cls = '') => {
  if (/^https?:/.test(href)) return ext(href, inner, cls);
  const h = /^mailto:/.test(href) ? href : base + href;
  return `<a${cls ? ` class="${cls}"` : ''} href="${esc(h)}">${inner}</a>`;
};

/** the visible words of an answer's link, by where it goes */
const goText = (href) => (/^work\//.test(href) ? 'Case study' : /^#/.test(href) ? 'On the homepage' : /^mailto:/.test(href) ? 'Write' : 'Open');

/** an answer as HTML (the browser builds the same structure with DOM calls) */
const renderAnswer = (a, base, { follow = true } = {}) => {
  const blocks = a.blocks.map((b) => {
    if (b.type === 'p') return `<p>${esc(b.text)}</p>`;
    if (b.type === 'tags') return `<ul class="tags">${b.items.map((t) => `<li class="tag">${esc(t)}</li>`).join('')}</ul>`;
    return `<ul class="qe-ans__list">${b.items.map((i) => `<li>${i.label ? `<b>${esc(i.label)}</b> ` : ''}${esc(i.text)}${i.href ? ` ${link(i.href, `${goText(i.href)}${i.label ? `<span class="visually-hidden">: ${esc(i.label)}</span>` : ''}${icon('arrowRight', 'i-go')}`, base, 'qe-ans__go')}` : ''}</li>`).join('')}</ul>`;
  }).join('');
  const links = a.links.length ? `<ul class="qe-ans__links">${a.links.map((l) => `<li>${link(l.href, `${esc(l.text)}${icon('arrowUpRight', 'i-go')}`, base)}</li>`).join('')}</ul>` : '';
  const next = follow && a.follow.length ? `<div class="qe-ans__next js-only"><span class="label">Ask next</span>${a.follow.map((q) => `<button class="qe-chip" type="button" data-qe-ask="${esc(q)}">${esc(q)}</button>`).join('')}</div>` : '';
  return `<h3 class="qe-ans__title">${esc(a.title)}</h3>${blocks}${links}${next}`;
};

// the core: concentric instrument rings around the DataForge mark. Decorative; it turns
// faster while an answer is being looked up (.is-thinking on the page).
const ticks = Array.from({ length: 72 }, (_, k) => {
  const a = (k * 5 * Math.PI) / 180, r1 = k % 6 ? 183 : 174, r2 = 190;
  const p = (r) => `${(200 + r * Math.sin(a)).toFixed(1)} ${(200 - r * Math.cos(a)).toFixed(1)}`;
  return `M${p(r1)} L${p(r2)}`;
}).join(' ');
const core = () => `<svg class="qe-core__svg" viewBox="0 0 400 400" focusable="false">
      <defs>
        <radialGradient id="qe-core-orb"><stop offset="0" style="stop-color:var(--cyan);stop-opacity:0.55"/><stop offset="0.55" style="stop-color:var(--violet);stop-opacity:0.22"/><stop offset="1" style="stop-color:var(--violet);stop-opacity:0"/></radialGradient>
        <linearGradient id="qe-core-sweep" x1="0" y1="0" x2="1" y2="0"><stop offset="0" style="stop-color:var(--cyan);stop-opacity:0"/><stop offset="1" style="stop-color:var(--cyan);stop-opacity:0.32"/></linearGradient>
      </defs>
      <path class="qe-core__cross" d="M200 4 V396 M4 200 H396"/>
      <g class="qe-core__r qe-core__r1"><circle cx="200" cy="200" r="190"/><path d="${ticks}"/></g>
      <g class="qe-core__r qe-core__r2"><circle cx="200" cy="200" r="158"/></g>
      <g class="qe-core__r qe-core__r3"><path d="M200 74 A126 126 0 1 1 74 200"/><circle class="qe-core__node" cx="200" cy="74" r="5"/></g>
      <g class="qe-core__r qe-core__sweep"><path d="M200 200 L200 42 A158 158 0 0 1 337 121 Z"/></g>
      <g class="qe-core__r qe-core__r4"><circle cx="200" cy="200" r="96"/></g>
      <circle class="qe-core__orb" cx="200" cy="200" r="88"/>
      <circle class="qe-core__in" cx="200" cy="200" r="46"/>
      <text class="qe-core__df" x="200" y="210" text-anchor="middle">DF</text>
    </svg>`;

// the questions offered first: work, data, Snowflake, AI, approach, contact
const FIRST = [0, 2, 3, 1, 4, 7];

const queryPage = ({ kb, base }) => `<main id="main" class="qe" data-qe data-base="${base}">
  <div class="qe__floor" aria-hidden="true"></div>
  <template id="qe-arrow">${icon('arrowRight', 'i-go')}</template>
  <div class="container qe__frame">
    <header class="qe__bar">
      <a class="qe__back" href="${base}">${icon('arrowLeft')}<span class="qe__back-l">Return to portfolio</span><span class="qe__back-s" aria-hidden="true">Back</span></a>
      <p class="qe__brand" aria-hidden="true"><b>DF</b>//<span>Query console</span></p>
      <p class="qe__mode"><span class="qe__status" aria-hidden="true"></span>Answers from this portfolio · no AI model</p>
      <button class="qe__clear js-only" type="button" data-qe-clear>Clear</button>
    </header>

    <div class="qe__stage">
      <div class="qe__console">
        <div class="qe__intro">
          <p class="qe__kicker"><span aria-hidden="true">&gt;_</span> Ask me about my work</p>
          <h1 class="qe__title" id="qe-title">Query <span class="qe__the">the</span> <span class="qe__eng">Engineer.</span></h1>
          <p class="qe__lead">Curious about what I build, how I think, or the technologies I work with?</p>
          <p class="qe__desc">Explore my engineering profile through an interactive workspace. Discover my projects, technical skills, experience and approach to building intelligent systems.</p>
        </div>

        <section class="qe__chat js-only" aria-labelledby="qe-title">
          <div class="qe__log" data-qe-log role="log" aria-live="polite" aria-relevant="additions" aria-label="Conversation">
            <div class="qe-msg qe-welcome" data-qe-welcome>
              <p class="qe-welcome__h">Start with a question</p>
              <ul class="qe-welcome__list">
${FIRST.map((n, i) => `                <li><button class="qe-cmd" type="button" data-qe-ask="${esc(kb.suggestions[n])}"><span class="qe-cmd__n" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span><span class="qe-cmd__q">${esc(kb.suggestions[n])}</span>${icon('arrowRight', 'qe-cmd__go')}</button></li>`).join('\n')}
              </ul>
            </div>
          </div>
          <form class="qe__form" data-qe-form autocomplete="off">
            <span class="qe__prompt" aria-hidden="true">&gt;</span>
            <label class="visually-hidden" for="qe-input">Your question</label>
            <input class="qe__input" id="qe-input" name="q" type="text" maxlength="200" placeholder="Ask about my work…" data-qe-input enterkeyhint="send" />
            <button class="qe__send" type="submit" aria-label="Ask"><span aria-hidden="true">Ask</span><kbd aria-hidden="true">↵</kbd></button>
          </form>
          <p class="qe__hint">Enter to ask · ↑ for your last question · nothing you type is sent anywhere</p>
        </section>

        <section class="qe__faq nojs-only" aria-labelledby="qe-faq-title">
          <h2 class="label" id="qe-faq-title">Answers to common questions</h2>
${kb.suggestions.map((q) => `          <details class="disclosure qe__faq-item"><summary>${esc(q)}</summary><article class="qe-ans">${renderAnswer(answer(q, kb), base, { follow: false })}</article></details>`).join('\n')}
        </section>
      </div>

      <div class="qe__core" aria-hidden="true">
        ${core()}
        <dl class="qe__readout js-only">
          <div><dt>Status</dt><dd data-qe-state>Ready</dd></div>
          <div><dt>Questions</dt><dd data-qe-count>00</dd></div>
          <div><dt>Source</dt><dd>This portfolio</dd></div>
        </dl>
      </div>
    </div>
  </div>
</main>`;

// the homepage's invitation: a short sample exchange, then the way in
const queryPromo = ({ kb }) => {
  const sample = answer(kb.suggestions[2], kb);
  const firstItems = sample.blocks.find((b) => b.type === 'list').items.slice(0, 3);
  return `<section class="section qpromo screen" id="query" aria-labelledby="query-title">
  <div class="container qpromo__grid">
    <div class="qpromo__copy" data-reveal>
      <p class="sec-head__label"><b>08</b><span aria-hidden="true">//</span><span>Query the engineer</span></p>
      <h2 class="qpromo__title" id="query-title">Want to explore my <em>engineering mindset?</em></h2>
      <p class="qpromo__lede">Ask questions about my experience, projects and technical interests.</p>
      <a class="btn btn--primary qpromo__cta" href="query-engineer/">Explore Query the Engineer ${icon('arrowRight', 'i-move')}</a>
      <p class="qpromo__note">Answers from this portfolio · no AI model</p>
    </div>
    <div class="qpromo__demo" aria-hidden="true" data-reveal style="--i:1">
      <div class="qpromo__bubble qpromo__bubble--q">${esc(kb.suggestions[2])}</div>
      <div class="qpromo__bubble qpromo__bubble--a">
        <p class="qpromo__a-title">${esc(sample.title)}</p>
        <ul>${firstItems.map((i) => `<li><b>${esc(i.label)}</b> ${esc(i.text.length > 96 ? i.text.slice(0, 94).replace(/\s+\S*$/, '') + '…' : i.text)}</li>`).join('')}</ul>
      </div>
      <ul class="qpromo__chips">${[0, 3, 4].map((n) => `<li>${esc(kb.suggestions[n])}</li>`).join('')}</ul>
    </div>
  </div>
</section>`;
};

module.exports = { queryPage, queryPromo, renderAnswer, goText };
