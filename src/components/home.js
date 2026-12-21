// The home screen: a slim top bar (LinkedIn, email, résumé, theme), the name and one plain
// line beside the sphere, and six tiles. Each tile opens a short panel
// (src/components/panels.js). Everything fits one screen; nothing scrolls sideways.
const site = require('../data/site.js');
const { PROJECTS } = require('../data/projects.js');
const experience = require('../data/experience.js');
const edu = require('../data/education.js');
const domains = require('../data/domains.js');
const { icon, logomark } = require('./icons.js');
const { ext } = require('./ui.js');

const themeBtn = () => `<button class="icon-btn theme-btn js-only" type="button" data-theme-toggle aria-pressed="false">${icon('sun', 'i-sun')}${icon('moon', 'i-moon')}<span class="visually-hidden" data-theme-label>Switch to light theme</span></button>`;

/** @param {{ base: string, home: boolean }} o */
const topBar = ({ base, home }) => `<a class="skip" href="#main">Skip to content</a>
<header class="top">
  <a class="top__brand" href="${home ? './' : base}">${logomark('top-lm')}<span>${site.brand}</span><span class="visually-hidden">: ${site.name}, home</span></a>
  <div class="top__tools">
    ${ext(site.linkedin, `${icon('linkedin')}<span class="top__label">LinkedIn</span>`, 'top__link')}
    <a class="top__link" href="mailto:${site.email}">${icon('mail')}<span class="top__label"><span class="top__short">Email</span><span class="top__long">${site.email}</span></span></a>
    ${ext(site.resume, `${icon('file')}<span class="top__label">Résumé</span>`, 'top__link top__link--main')}
    ${themeBtn()}
  </div>
</header>`;

// [panel id, title, one plain line, how many nodes it lights on the sphere], in reading
// order. Lines and counts both come from the data, so they always agree with the panel.
const atWork = PROJECTS.filter((p) => p.type === 'Company project').length;
const since = experience[experience.length - 1].start.slice(0, 4);
const TILES = [
  ['about', 'About', 'Who I am, how I work', 1],
  ['experience', 'Experience', `${experience.length} roles since ${since}`, experience.length],
  ['work', 'Work', `${atWork} at work, ${PROJECTS.length - atWork} of my own`, PROJECTS.length],
  ['skills', 'Skills', `${domains.length} areas, data to AI`, domains.length],
  ['education', 'Education', `B.Tech, ${edu.certifications.length} certifications`, 1 + edu.certifications.length],
  ['contact', 'Contact', 'Email, LinkedIn, GitHub', 3],
];

const home = () => `${topBar({ base: '', home: true })}

<main id="main" class="home">
  <section class="intro" aria-labelledby="name">
    <h1 class="intro__name" id="name">${site.name}</h1>
    <p class="intro__line">${site.intro}</p>
    <p class="intro__now"><span>${site.role} at ${site.company}</span> <span class="intro__place">${site.location}</span></p>
  </section>
  <div class="home__art" aria-hidden="true"><canvas class="home__canvas" data-lattice></canvas></div>
  <nav class="tiles" aria-label="Explore">
${TILES.map(([id, title, line, n]) => `    <a class="tile" href="#${id}" data-nodes="${n}"><span class="tile__title">${title}</span><span class="tile__line">${line}</span>${icon('arrowUpRight', 'tile__go')}</a>`).join('\n')}
  </nav>
</main>

<footer class="foot"><p>© <span data-year>2026</span> ${site.name}</p></footer>`;

const notFound = () => `${topBar({ base: site.basePath, home: false })}

<main id="main" class="nf">
  <h1 class="nf__title">Page not found</h1>
  <p class="nf__line">This page doesn’t exist. Everything is on the homepage.</p>
  <a class="btn btn--primary" href="${site.basePath}">${icon('arrowLeft')} Go to the homepage</a>
</main>`;

module.exports = { home, notFound, TILES };
