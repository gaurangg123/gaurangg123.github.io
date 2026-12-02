// 07 · Data architecture, told by scrolling (scrollytelling): seven stages from raw data
// to decisions. The words scroll; a picture of the flow stays pinned beside them and
// follows the stage being read: the stage list lights up to it, and its drawing takes
// the stage. Selecting a stage in the list scrolls to its words.
//   desktop: the words on the left, the pinned picture on the right
//   phones:  a slim bar pinned at the top (the stage list as dots, the current stage's
//            name), with the words scrolling beneath
//   without JavaScript or under reduced motion: the same words and list, still
// src/scripts/scrolly.js follows the scroll; src/styles/architecture.css lays it out.
const A = require('../data/architecture.js');
const { secHead, tags, icon, esc } = require('./ui.js');
const { SCENES } = require('./scenes.js');

const n = (i) => String(i + 1).padStart(2, '0');

const architecture = () => {
  const S = A.stages;
  const total = n(S.length - 1);
  const step = (s, i) => `        <li class="arch__step" id="arch-${s.id}" data-step data-name="${esc(s.name)}" data-short="${esc(s.short)}" data-tone="${s.tone}" tabindex="-1">
          <p class="arch__num"><b>${n(i)}</b> / ${total}</p>
          <h3 class="arch__name">${esc(s.name)}</h3>
          <p class="arch__does">${s.does}</p>
          <div class="arch__meta">
            <div><p class="label">Technologies</p>${tags(s.tech, 'tag tag--tone')}</div>
            <div><p class="label">Where it shows up</p><ul class="arch-uses">${s.uses.map(([t, href]) => `<li><a href="${href}">${t}</a></li>`).join('')}</ul></div>
          </div>
        </li>`;
  return `<section class="section section--slant arch" id="architecture" aria-labelledby="architecture-title">
  <div class="container arch__scrolly" data-scrolly>
    <div class="arch__text">
      ${secHead({ num: '07', label: 'Data architecture', id: 'architecture-title', title: 'From raw data to <em>decisions.</em>', lede: `${A.note} ${A.disclaimer}` })}
      <ol class="arch__steps">
${S.map(step).join('\n')}
      </ol>
    </div>
    <div class="arch__stage">
      <div class="arch__panel" data-tone="${S[0].tone}" data-scrolly-panel>
        <nav class="arch__nav" aria-label="Architecture stages">
          <ol class="arch__list">
${S.map((s, i) => `            <li data-tone="${s.tone}"><a class="arch__node" href="#arch-${s.id}" data-step-link${i === 0 ? ' aria-current="step"' : ''}><span class="arch__dot" aria-hidden="true">${icon(s.icon)}</span><span class="arch__node-name">${esc(s.name)}</span></a></li>`).join('\n')}
          </ol>
          <span class="arch__line" aria-hidden="true"><i></i></span>
        </nav>
        <div class="arch__view" aria-hidden="true">
          <p class="arch__count"><b data-step-count>01</b> / ${total}</p>
          <div class="arch__scenes">
${S.map((s, i) => `            <div class="arch__scene${i === 0 ? ' is-on' : ''}" data-tone="${s.tone}" data-scene>${SCENES[s.scene]}</div>`).join('\n')}
          </div>
          <p class="arch__caption"><b data-step-name>${esc(S[0].name)}</b><span data-step-short>${esc(S[0].short)}</span></p>
        </div>
      </div>
    </div>
  </div>
</section>`;
};

module.exports = { architecture };
