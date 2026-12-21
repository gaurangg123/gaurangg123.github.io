// Content guardrails: the rules agreed with the owner, checked on every run, so a
// later edit can't quietly add an unverified claim. Run: node --test qa/unit/
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const site = require('../../src/data/site.js');
const { PROJECTS } = require('../../src/data/projects.js');
const domains = require('../../src/data/domains.js');
const roles = require('../../src/data/experience.js');
const edu = require('../../src/data/education.js');
const { PANEL_IDS } = require('../../src/components/panels.js');

const ROOT = path.resolve(__dirname, '../..');
const RESUME = 'https://drive.google.com/file/d/1LbktI3_wzj6RZ04ig9SzPOV6p41pssqJ/view?usp=sharing';
const built = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const COMPANY = PROJECTS.filter((p) => p.type === 'Company project');
const pages = ['index.html', '404.html'];
const home = built('index.html');
/** the HTML of one panel on the homepage */
const panel = (id) => {
  const start = home.indexOf(`<section class="panel`, home.indexOf(`id="${id}" data-panel`) - 80);
  return home.slice(start, home.indexOf('</section>', start));
};

test('the résumé link is the supplied Drive viewing URL, everywhere', () => {
  assert.equal(site.resume, RESUME);
  for (const page of pages) {
    const hrefs = [...built(page).matchAll(/href="(https:\/\/drive\.google\.com[^"]*)"/g)].map((m) => m[1].replace(/&amp;/g, '&'));
    assert.ok(hrefs.length > 0, `${page} links the résumé`);
    for (const h of hrefs) assert.equal(h, RESUME, `${page}: ${h}`);
    assert.doesNotMatch(built(page), /export=download|uc\?id=/, `${page}: no forced-download link`);
    assert.doesNotMatch(built(page), /<iframe[^>]+drive\.google/, `${page}: the Drive viewer is not embedded`);
  }
});

test('the homepage has one panel per tile and per project', () => {
  assert.deepEqual(PANEL_IDS, ['about', 'experience', 'work', ...PROJECTS.map((p) => p.slug), 'skills', 'education', 'contact']);
  for (const id of PANEL_IDS) assert.match(home, new RegExp(`<section class="panel[^"]*" id="${id}" data-panel aria-labelledby="${id}-t"`), id);
  // the tiles, in the owner's order
  assert.deepEqual([...home.matchAll(/<a class="tile" href="#([a-z]+)" data-nodes/g)].map((m) => m[1]), ['about', 'experience', 'work', 'skills', 'education', 'contact']);
  for (const p of PROJECTS) assert.match(panel('work'), new RegExp(`href="#${p.slug}"`), `Work lists ${p.slug}`);
});

test('old addresses forward to their panels', () => {
  for (const p of COMPANY) {
    const html = built(`work/${p.slug}/index.html`);
    assert.match(html, new RegExp(`content="0; url=\\.\\./\\.\\./#${p.slug}"`), p.slug);
    assert.match(html, /<meta name="robots" content="noindex" \/>/);
  }
  assert.match(built('work/index.html'), /url=\.\.\/#work"/);
  assert.match(built('query-engineer/index.html'), /url=\.\.\/"/);
  // the site moved from /portfoliowebiste/ to the root: the old homepage forwards (keeping
  // its fragment), and the 404 page forwards anything else below the old path
  assert.equal(site.siteUrl, 'https://gaurangg123.github.io/');
  assert.equal(site.basePath, '/');
  assert.match(built('portfoliowebiste/index.html'), /location\.replace\("\/" \+ location\.hash\)/);
  assert.match(built('404.html'), /\^\\\/portfoliowebiste/);
  // the sitemap lists only real pages
  const sitemap = built('sitemap.xml');
  assert.equal([...sitemap.matchAll(/<loc>/g)].length, 1);
  assert.match(sitemap, new RegExp(`<loc>${site.siteUrl}</loc>`));
});

test('the designation and education facts are the verified ones', () => {
  assert.equal(site.role, 'GET – Data and AI Engineer');
  assert.equal(roles[0].role, 'GET – Data and AI Engineer');
  assert.equal(roles[0].org, 'Tata Technologies');
  assert.equal(edu.degree.cgpa, '8.68');
  assert.equal(edu.degree.specialization, 'Big Data Analytics');
  assert.equal(edu.certifications.length, 2);
  assert.match(panel('education'), /8\.68 <small>\/ 10<\/small>/);
});

test('statuses are only the confirmed ones', () => {
  const status = Object.fromEntries(PROJECTS.map((p) => [p.slug, p.status && p.status[1]]));
  assert.deepEqual(status, {
    'knowledge-portal': null, 'business-sheet': null, 'contract-intelligence': null,
    'resume-matching': 'Live in production', 'data-migration': 'Completed', 'bug-detailer': null, 'web-app-builder': null,
  });
  // and the pages show no other
  assert.deepEqual([...new Set([...home.matchAll(/class="status status--\w+">([^<]+)</g)].map((m) => m[1]))].sort(), ['Completed', 'Live in production']);
});

test('no invented metrics, percentages, dates or UAT wording', () => {
  const words = JSON.stringify(PROJECTS) + JSON.stringify(domains) + JSON.stringify(roles);
  // the one percentage on the site is the sample "Members get 10% off" input of an experiment
  for (const text of [words, home]) {
    assert.doesNotMatch(text.replace(/10% off/gi, ''), /\d+(\.\d+)?\s?%/, 'no percentage claims');
    assert.doesNotMatch(text, /\bUAT\b|user acceptance/i, 'no UAT wording');
    assert.doesNotMatch(text, /\b(adoption|users served|saved \d|hours saved|ROI)\b/i, 'no impact metrics');
    assert.doesNotMatch(text, /\b(deployed on|went live on|launched in) \w+ \d{4}/i, 'no production dates');
  }
  for (const page of pages) assert.doesNotMatch(built(page), /skill[^<]{0,20}\d{2,3}\s?%|proficiency/i, `${page}: no skill percentages`);
});

test('only Data Migration lists technologies', () => {
  for (const p of COMPANY) {
    if (p.slug === 'data-migration') {
      assert.ok(Array.isArray(p.tech) && p.tech.includes('Snowflake'));
      assert.match(panel(p.slug), /<dt>Tools<\/dt>/);
    } else {
      assert.equal(p.tech, null, p.slug);
      assert.doesNotMatch(panel(p.slug), /<dt>Tools<\/dt>/, p.slug);
    }
  }
});

test('company projects are drawings, not screenshots, with no public code or demo', () => {
  for (const p of COMPANY) {
    assert.equal(p.repo, null); assert.equal(p.demo, null);
    const html = panel(p.slug);
    assert.match(html, /the code and the app aren’t public/);
    assert.match(html, /not a screenshot/);
    assert.doesNotMatch(html, /<img\b/, `${p.slug}: no images`);
    assert.doesNotMatch(html, /github\.com/i);
  }
  for (const p of PROJECTS.filter((x) => x.type !== 'Company project')) assert.match(panel(p.slug), /The example is made up, to show the idea\. This isn’t a live tool\./);
});

test('nothing is presented as a recording, plays sound or video, or sends a form', () => {
  for (const page of pages) {
    const html = built(page);
    assert.doesNotMatch(html, /screen recording|real recording|live product/i, page);
    assert.doesNotMatch(html, /<(video|audio|iframe)\b/i, page);
    assert.doesNotMatch(html, /<form\b/, `${page}: no contact form`);
  }
});

test('removed features stay removed: no Query the Engineer, case studies, walkthroughs or architecture', () => {
  for (const page of pages) {
    const html = built(page);
    assert.doesNotMatch(html, /Query the Engineer|data-qe-|walkthrough|data-scrolly|id="architecture"|id="terminal"/i, page);
    assert.doesNotMatch(html, /href="[^"]*(work\/[a-z-]+\/|query-engineer\/)"/, `${page}: no links to the old pages`);
    assert.doesNotMatch(html, /href="[^"]*#top"|id="top"/, `${page}: no #top`);
  }
  assert.ok(!fs.existsSync(path.join(ROOT, 'assets/walkthroughs')), 'the walkthrough player is gone');
  assert.ok(!fs.existsSync(path.join(ROOT, 'assets/js/query.js')), 'the Query bundle is gone');
});

test('the contact panel: email, copy, LinkedIn, GitHub and the résumé; nothing else collects data', () => {
  const html = panel('contact');
  assert.match(html, new RegExp(`href="mailto:${site.email}"`));
  assert.match(html, new RegExp(`data-copy="${site.email}"`));
  for (const url of [site.linkedin, site.github, site.resume]) assert.ok(html.includes(`href="${url}" target="_blank" rel="noopener noreferrer"`), url);
});

test('the four disciplines list exactly the approved tools', () => {
  assert.deepEqual(Object.fromEntries(domains.map((d) => [d.id, d.tech])), {
    data: ['Snowflake', 'Databricks', 'Python', 'SQL', 'ETL / ELT', 'Data Pipelines', 'Data Warehousing'],
    ai: ['Machine Learning', 'Generative AI', 'Large Language Models', 'Retrieval-Augmented Generation', 'AI Agents', 'Model Evaluation'],
    automation: ['Workflow Automation', 'API Integrations', 'Intelligent Assistants', 'Process Automation'],
    analytics: ['Power BI', 'Tableau', 'DAX', 'Business Intelligence', 'Data Storytelling'],
  });
});

test('the engineering workflow: five stages, the agreed names', () => {
  const wf = require('../../src/data/workflow.js');
  assert.deepEqual(wf.stages.map((s) => s.name), ['Understand the problem', 'Design the system', 'Build & engineer', 'Test & validate', 'Deploy & improve']);
  for (const s of wf.stages) assert.ok(panel('about').includes(s.name.replace(/&/g, '&amp;')), s.key);
});

test('every page loads only the fonts it uses', () => {
  for (const page of pages) {
    const html = built(page);
    assert.match(html, /rel="preload" href="[^"]*metropolis-latin-700\.woff2"/);
    assert.doesNotMatch(html, /space-grotesk|jetbrains/i);
  }
  const css = built('assets/css/dataforge.css');
  assert.doesNotMatch(css, /transition:\s*all\b/, 'no transition: all');
  assert.doesNotMatch(css, /space-grotesk|jetbrains/i);
});

test('the tiles say what is inside, and light as many nodes as there are things', () => {
  const tiles = Object.fromEntries([...home.matchAll(/<a class="tile" href="#([a-z]+)" data-nodes="(\d+)">.*?tile__line">([^<]+)</g)].map((m) => [m[1], [Number(m[2]), m[3]]]));
  assert.deepEqual(tiles, {
    about: [1, 'Who I am, how I work'],
    experience: [roles.length, '3 roles since 2023'],
    work: [PROJECTS.length, '5 at work, 2 of my own'],
    skills: [domains.length, '4 areas, data to AI'],
    education: [1 + edu.certifications.length, 'B.Tech, 2 certifications'],
    contact: [3, 'Email, LinkedIn, GitHub'],
  });
});
