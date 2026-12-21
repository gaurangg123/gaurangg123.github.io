// The panels a tile opens: Work (with a hover peek), one per project, About, Experience,
// Skills, Education and Contact. Each is a short read. Without JavaScript a panel shows
// when its address is the page's fragment (#about); with it, src/scripts/panels.js opens
// them as dialogs and keeps Back, Escape and focus working.
// Every line comes from src/data/; nothing here adds facts.
const site = require('../data/site.js');
const { PROJECTS } = require('../data/projects.js');
const experience = require('../data/experience.js');
const edu = require('../data/education.js');
const profile = require('../data/profile.js');
const domains = require('../data/domains.js');
const workflow = require('../data/workflow.js');
const { icon } = require('./icons.js');
const { esc, ext, tags } = require('./ui.js');
const { schematic } = require('./schematics.js');

// each drawing's accent colour
const TONE = { 'knowledge-portal': 'cyan', 'business-sheet': 'amber', 'contract-intelligence': 'violet', 'resume-matching': 'green', 'data-migration': 'blue', 'bug-detailer': 'green', 'web-app-builder': 'violet' };

const COMPANY = PROJECTS.filter((p) => p.type === 'Company project');
const LABS = PROJECTS.filter((p) => p.type !== 'Company project');

// the sections, in the order of the tiles; each ends with a link to the next
const SECTIONS = [['about', 'About'], ['experience', 'Experience'], ['work', 'Work'], ['skills', 'Skills'], ['education', 'Education'], ['contact', 'Contact']];
const onward = (id) => {
  const i = SECTIONS.findIndex(([s]) => s === id);
  const next = i >= 0 && SECTIONS[i + 1];
  return next ? `
      <a class="proj__step onward" href="#${next[0]}"><span><small>Next</small>${next[1]}</span>${icon('arrowRight')}</a>` : '';
};

// a panel: an overlay with a short header (back link, title, close) and its content
const panel = ({ id, title, back = null, wide = false, body }) => `<section class="panel${wide ? ' panel--wide' : ''}" id="${id}" data-panel aria-labelledby="${id}-t">
  <div class="panel__box" tabindex="-1">
    <header class="panel__head">
      ${back ? `<a class="panel__back" href="#${back[0]}">${icon('arrowLeft')}<span>${back[1]}</span></a>` : ''}
      <a class="panel__close" href="#" data-close>${icon('close')}<span class="visually-hidden">Close</span></a>
    </header>
    <div class="panel__body">
      <h2 class="panel__title" id="${id}-t">${title}</h2>
${body}${onward(id)}
    </div>
  </div>
</section>`;

/* ---------- Work: the list, and a peek at whichever project is pointed at ---------- */
const statusOf = (p) => (p.status ? `<span class="status status--${p.status[0]}">${p.status[1]}</span>` : '');
const item = (p) => `<li><a class="work__item" href="#${p.slug}" data-peek="${p.slug}"><span class="work__text"><span class="work__name">${p.title}</span><span class="work__sub">${p.kicker}${statusOf(p)}</span></span>${icon('arrowRight', 'work__go')}</a></li>`;
const peek = (p, i) => `<div class="work__card${i === 0 ? ' is-on' : ''}" data-peek-for="${p.slug}" data-tone="${TONE[p.slug]}">
          ${schematic(p.slug, 'work__art')}
          <p class="work__line">${p.summary}</p>
        </div>`;

const work = () => panel({
  id: 'work', title: 'Work', wide: true,
  body: `      <p class="panel__sub">Five projects from my job at ${site.company}, and two experiments of my own. Pick one for the short story.</p>
      <div class="work">
        <div class="work__lists">
          <h3 class="panel__h"><span>At ${site.company}</span> <small>${COMPANY.length} projects</small></h3>
          <ul class="work__list">
${COMPANY.map((p) => '            ' + item(p)).join('\n')}
          </ul>
          <h3 class="panel__h"><span>Experiments</span> <small>${LABS.length} of my own</small></h3>
          <ul class="work__list">
${LABS.map((p) => '            ' + item(p)).join('\n')}
          </ul>
        </div>
        <div class="work__peek" aria-hidden="true">
        ${PROJECTS.map(peek).join('\n        ')}
        </div>
      </div>`,
});

/* ---------- one project ---------- */
// a made-up input and output for each experiment
const SAMPLE = {
  bug: [['In', 'A screenshot, and “Save does nothing on the profile page.”'], ['Out', 'A bug report with a title, the steps, what should happen and what actually happens.']],
  code: [['In', 'Some existing code, and the rule to follow: “Members get 10% off.”'], ['Out', 'Suggested changes to the code, for a developer to review and apply.']],
};

const row = (k, v) => `        <div class="facts__row"><dt>${k}</dt><dd>${v}</dd></div>`;

const project = (p, i) => {
  const prev = PROJECTS[i - 1];
  const next = PROJECTS[i + 1];
  const company = p.type === 'Company project';
  const meta = company ? `${site.company} · ${p.kicker}` : `Experiment · ${p.kicker}`;
  const facts = company
    ? [row('How it works', p.approach), row('My part', p.contribution), row('Result', p.outcome), p.tech ? row('Tools', tags(p.tech)) : '']
    : [row('Example', `<span class="io">${SAMPLE[p.sample].map(([k, v]) => `<span class="io__row"><b>${k}</b> ${v}</span>`).join('')}</span>`), row('My part', 'I built it myself, with AI as my co-developer.')];
  return panel({
    id: p.slug, title: p.title, back: ['work', 'All work'],
    body: `      <p class="proj__meta"><span>${meta}</span>${statusOf(p)}</p>
      <div class="proj__art" data-tone="${TONE[p.slug]}">${schematic(p.slug)}</div>
      <p class="panel__lead">${p.summary}</p>
      <dl class="facts">
${facts.filter(Boolean).join('\n')}
      </dl>
      <p class="panel__note">${company ? 'A company project: the code and the app aren’t public. The drawing is a sketch of how it works, not a screenshot.' : 'The example is made up, to show the idea. This isn’t a live tool.'}</p>
      <div class="proj__pager">
        ${prev ? `<a class="proj__step" href="#${prev.slug}">${icon('arrowLeft')}<span><small>Previous</small>${prev.title}</span></a>` : '<span></span>'}
        ${next ? `<a class="proj__step proj__step--next" href="#${next.slug}"><span><small>Next</small>${next.title}</span>${icon('arrowRight')}</a>` : ''}
      </div>`,
  });
};

/* ---------- About ---------- */
const ahead = profile.chapters.find(([when]) => when === 'Next');
const about = () => panel({
  id: 'about', title: 'About',
  body: `      <div class="about">
        <picture class="about__photo">
          <source type="image/webp" srcset="assets/profile/gaurang-480.webp 480w, assets/profile/gaurang-800.webp 800w" sizes="140px" />
          <img src="assets/profile/gaurang.jpg" width="480" height="640" alt="${site.name}" loading="lazy" decoding="async" />
        </picture>
        <div class="about__text">
          <p class="panel__lead">I’m ${site.firstName}. I work at ${site.company} in Pune, as ${site.role}.</p>
          <p class="panel__sub">My work spans data engineering, Generative AI, enterprise applications and cloud data platforms. ${profile.philosophy}</p>
        </div>
      </div>
      <h3 class="panel__h">How I work</h3>
      <ol class="steps">
${workflow.stages.map((s, i) => `        <li><span class="steps__n">${i + 1}</span><span class="steps__text"><b>${esc(s.name)}</b><small>${esc(s.short)}</small></span></li>`).join('\n')}
      </ol>${ahead ? `
      <h3 class="panel__h">What’s next</h3>
      <p class="panel__sub">${esc(ahead[2])}</p>` : ''}`,
});

/* ---------- Experience: a timeline, newest first ---------- */
const experiencePanel = () => panel({
  id: 'experience', title: 'Experience', wide: true,
  body: `      <p class="panel__sub">${experience.length} roles, newest first.</p>
      <ol class="timeline">
${experience.map((r) => `        <li class="role${r.current ? ' role--now' : ''}">
          <p class="role__when"><span class="nowrap">${r.when}</span>${r.current ? '<span class="status">Now</span>' : ''}</p>
          <div class="role__body">
            <h3 class="role__title">${esc(r.role)}</h3>
            <p class="role__org">${esc(r.org)} · ${esc(r.place)}</p>
            <p class="role__line">${esc(r.description)}</p>
            <ul class="role__list">
${r.achievements.map((a) => `              <li>${esc(a)}</li>`).join('\n')}
            </ul>
          </div>
        </li>`).join('\n')}
      </ol>`,
});

/* ---------- Skills ---------- */
const skills = () => panel({
  id: 'skills', title: 'Skills', wide: true,
  body: `      <p class="panel__sub">Four areas I work across, and the tools I use in each.</p>
      <div class="skills">
${domains.map((d) => `        <div class="skill">
          <h3 class="skill__name">${esc(d.name)}</h3>
          <p class="skill__line">${esc(d.line)}</p>
          ${tags(d.tech)}
        </div>`).join('\n')}
      </div>`,
});

/* ---------- Education ---------- */
const education = () => panel({
  id: 'education', title: 'Education',
  body: `      <p class="panel__sub">My degree, and the certifications I’ve earned.</p>
      <div class="degree">
        <h3 class="degree__title">${esc(edu.degree.title)}</h3>
        <p class="degree__school">${esc(edu.degree.school)} · <span class="nowrap">${edu.degree.when}</span></p>
        <dl class="stats">
          <div class="stat"><dt>Specialisation</dt><dd>${esc(edu.degree.specialization)}</dd></div>
          <div class="stat"><dt>CGPA</dt><dd>${edu.degree.cgpa} <small>/ ${edu.degree.scale}</small></dd></div>
        </dl>
      </div>
      <h3 class="panel__h">Certifications</h3>
      <ul class="certs">
${edu.certifications.map((c) => `        <li>${icon('check', 'certs__ico')}<span><b>${esc(c.title)}</b><small>${esc(c.issuer)} · ${esc(c.note)}</small></span></li>`).join('\n')}
      </ul>`,
});

/* ---------- Contact ---------- */
const contact = () => panel({
  id: 'contact', title: 'Contact',
  body: `      <p class="panel__sub">The quickest way to reach me is email.</p>
      <div class="mail">
        <a class="mail__link" href="mailto:${site.email}">${icon('mail')}<span>${site.email}</span></a>
        <button class="btn copy js-only" type="button" data-copy="${esc(site.email)}">${icon('copy')}<span>Copy</span></button>
        <p class="mail__status" data-copy-status role="status"></p>
      </div>
      <ul class="links">
        <li>${ext(site.linkedin, `${icon('linkedin')}<span>LinkedIn</span>`)}</li>
        <li>${ext(site.github, `${icon('github')}<span>GitHub</span>`)}</li>
        <li>${ext(site.resume, `${icon('file')}<span>Résumé</span>`)}</li>
      </ul>
      <p class="panel__note">${icon('pin')} ${site.location} · India Standard Time (UTC+5:30)</p>`,
});

// in the order of the tiles: About, Experience, Work (then each project), Skills, Education, Contact
const panels = () => [about(), experiencePanel(), work(), ...PROJECTS.map(project), skills(), education(), contact()].join('\n\n');

// panel ids, for the router and the tests
const PANEL_IDS = ['about', 'experience', 'work', ...PROJECTS.map((p) => p.slug), 'skills', 'education', 'contact'];

module.exports = { panels, PANEL_IDS, TONE };
