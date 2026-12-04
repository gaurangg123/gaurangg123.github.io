#!/usr/bin/env node
// Visual QA capture: the home screen and every panel at desktop, tablet and phone sizes,
// in the dark theme (and the home screen and Work in light), plus automatic layout checks.
//   node qa/capture-screenshots.js <outDir> [baseUrl] [--only=desktop|tablet|mobile] [--png]
// Start the preview first: node tools/serve.js 4173
'use strict';
const fs = require('fs');
const path = require('path');
let chromium;
try { ({ chromium } = require('@playwright/test')); } catch { ({ chromium } = require('playwright')); }

const VIEWPORTS = [
  ['desktop', '1920x1080', 1920, 1080], ['desktop', '1440x900', 1440, 900], ['desktop', '1366x768', 1366, 768],
  ['tablet', '1024x768', 1024, 768], ['tablet', '768x1024', 768, 1024],
  ['mobile', '430x932', 430, 932], ['mobile', '402x874', 402, 874], ['mobile', '375x667', 375, 667],
];
const SCREENS = ['', 'work', 'knowledge-portal', 'resume-matching', 'bug-detailer', 'about', 'experience', 'skills', 'education', 'contact'];
const LIGHT = ['', 'work'];
const args = process.argv.slice(2);
const OUT = path.resolve(args[0] || 'qa/screenshots');
const BASE = (args[1] && !args[1].startsWith('--') ? args[1] : 'http://127.0.0.1:4173/portfoliowebiste/');
const ONLY = (args.find((a) => a.startsWith('--only=')) || '').slice(7);
const EXT = args.includes('--png') ? 'png' : 'jpg';

// layout checks, run in the page: sideways overflow, things past the right edge, clipped
// text, broken images, small tap targets, and (on the home screen) vertical scrolling
const checks = () => {
  const vw = document.documentElement.clientWidth;
  const out = { overflowX: document.documentElement.scrollWidth - vw, overflowY: document.documentElement.scrollHeight - innerHeight, offRight: [], clipped: [], brokenImg: [], smallTargets: [] };
  const visible = (el) => { const s = getComputedStyle(el); const r = el.getBoundingClientRect(); return s.visibility !== 'hidden' && s.display !== 'none' && r.width > 0 && r.height > 0 && !el.closest('.visually-hidden, .skip, .panel:not(.is-open)'); };
  const name = (el) => (el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/)[0] : el.tagName.toLowerCase()) + (el.id ? '#' + el.id : '');
  document.querySelectorAll('body *').forEach((el) => {
    if (!visible(el) || el.closest('svg')) return;
    const r = el.getBoundingClientRect();
    if (r.right > vw + 1 && out.offRight.length < 12) out.offRight.push(name(el) + ' right=' + Math.round(r.right));
  });
  document.querySelectorAll('.btn, .tag, .tile, .tile__title, .intro__name, .panel__title, .work__name, .proj__step').forEach((el) => {
    if (!visible(el)) return;
    if (el.scrollWidth > el.clientWidth + 1 && out.clipped.length < 12) out.clipped.push(name(el) + ' ' + el.scrollWidth + '>' + el.clientWidth);
  });
  document.querySelectorAll('img').forEach((img) => { if (img.complete && img.naturalWidth === 0 && visible(img)) out.brokenImg.push(img.currentSrc || img.src); });
  const scope = document.querySelector('.panel.is-open') || document;
  scope.querySelectorAll('a, button').forEach((el) => {
    if (!visible(el) || el.closest('p')) return;
    const r = el.getBoundingClientRect();
    if ((r.height < 24 || r.width < 24) && out.smallTargets.length < 8) out.smallTargets.push(name(el) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height));
  });
  return out;
};

(async () => {
  const browser = await chromium.launch();
  const report = {};
  for (const [kind, label, w, h] of VIEWPORTS) {
    if (ONLY && kind !== ONLY) continue;
    const dir = path.join(OUT, kind);
    fs.mkdirSync(dir, { recursive: true });
    for (const theme of ['dark', 'light']) {
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: kind === 'mobile', isMobile: kind === 'mobile' });
      await ctx.addInitScript((t) => { try { localStorage.setItem('df-theme', t); } catch (e) { /* not remembered */ } }, theme);
      const page = await ctx.newPage();
      const errors = [];
      page.on('pageerror', (e) => errors.push(e.message));
      page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
      for (const [i, id] of SCREENS.entries()) {
        if (theme === 'light' && !LIGHT.includes(id)) continue;
        await page.goto(BASE + (id ? '#' + id : ''), { waitUntil: 'networkidle' });
        await page.evaluate(() => document.fonts.ready);
        await page.waitForTimeout(700);
        const file = `${label}-${String(i + 1).padStart(2, '0')}-${id || 'home'}${theme === 'light' ? '-light' : ''}.${EXT}`;
        await page.screenshot({ path: path.join(dir, file), type: EXT === 'jpg' ? 'jpeg' : 'png', quality: EXT === 'jpg' ? 80 : undefined });
        const r = await page.evaluate(checks);
        if (id) delete r.overflowY;   // a panel scrolls inside itself; only the home screen must fit
        report[`${label} ${theme} ${id || 'home'}`] = { ...r, errors: errors.splice(0) };
      }
      await ctx.close();
    }
  }
  fs.writeFileSync(path.join(OUT, 'layout-checks.json'), JSON.stringify(report, null, 2));
  let bad = 0;
  for (const [k, v] of Object.entries(report)) {
    const issues = [v.overflowX > 0 && `overflowX ${v.overflowX}`, v.overflowY > 0 && `home scrolls ${v.overflowY}px`, v.offRight.length && `off-right: ${v.offRight.join(', ')}`, v.clipped.length && `clipped: ${v.clipped.join(', ')}`, v.brokenImg.length && `broken: ${v.brokenImg.join(', ')}`, v.smallTargets.length && `small: ${v.smallTargets.join(', ')}`, v.errors.length && `errors: ${v.errors.join(' | ')}`].filter(Boolean);
    if (issues.length) { bad++; console.log(k.padEnd(34), issues.join('\n' + ' '.repeat(35))); }
  }
  console.log(`${Object.keys(report).length} screens checked, ${bad} with issues`);
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
