// Functional tests: the mandatory checks from the QA brief, run on desktop and on a phone.
import { test, expect, Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const RESUME = 'https://drive.google.com/file/d/1LbktI3_wzj6RZ04ig9SzPOV6p41pssqJ/view?usp=sharing';
const isMobile = (page: Page) => (page.viewportSize()?.width ?? 1440) < 1024;

// Chromium reports this itself when a navigation interrupts a cross-document view
// transition that is still playing (e.g. a test clicking twice within ~400 ms). It is
// raised before the page can attach a handler, the navigation completes normally,
// and it is the only error tolerated here.
const INTERRUPTED_TRANSITION = /^Transition was aborted because of invalid state\. ViewTransition opt-in disabled$/;

/** fail the test on any uncaught error, console error, or failed same-origin request */
function watchErrors(page: Page) {
  const problems: string[] = [];
  page.on('pageerror', (e) => { if (!INTERRUPTED_TRANSITION.test(e.message)) problems.push('pageerror: ' + e.message); });
  page.on('console', (m) => { if (m.type() === 'error') problems.push('console: ' + m.text()); });
  page.on('response', (r) => { if (r.url().includes('127.0.0.1') && r.status() >= 400 && !r.url().includes('/does-not-exist')) problems.push(`${r.status()} ${r.url()}`); });
  // a request cut short because the test navigated away (net::ERR_ABORTED) is not a fault
  page.on('requestfailed', (r) => { if (r.url().includes('127.0.0.1') && !/ERR_ABORTED/.test(r.failure()?.errorText ?? '')) problems.push('failed ' + r.url()); });
  return problems;
}
/** scroll the whole page once so lazy images load and sections settle */
async function scrollThrough(page: Page) {
  await page.evaluate(async () => {
    for (let y = 0; y < document.documentElement.scrollHeight; y += Math.round(innerHeight * 0.6)) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 60));
    }
  });
}

test.describe('homepage', () => {
  test('loads with identity in the first screen and no errors', async ({ page }) => {
    const problems = watchErrors(page);
    await page.goto('./');
    await expect(page).toHaveTitle(/Gaurang Ashava/);
    const h1 = page.locator('h1');
    await expect(h1).toHaveCount(1);
    await expect(h1).toContainText('Gaurang');
    await expect(h1).toContainText('Engineering Intelligence');
    await expect(h1).toBeInViewport();
    await expect(page.locator('.hero__intro')).toContainText('I build data-driven solutions');
    await expect(page.locator('[data-lattice]')).toHaveClass(/is-ready/);
    await scrollThrough(page);
    await page.waitForLoadState('networkidle');
    expect(problems).toEqual([]);
  });

  test('every image loads and has alt text', async ({ page }) => {
    await page.goto('./');
    // bring every rendered image into view (the mobile project row scrolls sideways)
    await page.evaluate(async () => {
      for (const img of Array.from(document.images)) {
        if (!img.getClientRects().length) continue;
        img.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' });
        await new Promise((r) => setTimeout(r, 60));
      }
    });
    await page.waitForLoadState('networkidle');
    await page.waitForFunction(() => Array.from(document.images).filter((i) => i.getClientRects().length > 0).every((i) => i.complete), null, { timeout: 10_000 });
    const imgs = await page.locator('img').evaluateAll((list) => list.map((i) => {
      const img = i as HTMLImageElement;
      return { src: img.currentSrc || img.src, shown: img.getClientRects().length > 0, ok: img.complete && img.naturalWidth > 0, lazy: img.loading === 'lazy', alt: img.getAttribute('alt') };
    }));
    expect(imgs.filter((i) => i.shown).length).toBeGreaterThanOrEqual(1);
    for (const i of imgs) {
      expect(i.alt, i.src).not.toBeNull();
      // images in projects not on show wait (lazily) until they are shown
      if (i.shown) expect(i.ok, i.src).toBe(true); else expect(i.lazy, i.src).toBe(true);
    }
    // every image file referenced on the page exists
    const srcs = await page.locator('img').evaluateAll((l) => l.map((i) => (i as HTMLImageElement).src));
    for (const src of new Set(srcs)) expect((await page.request.get(src)).status(), src).toBe(200);
  });

  test('hero buttons and profile links go to the right places', async ({ page }) => {
    await page.goto('./');
    await page.getByRole('link', { name: 'Explore My Work' }).click();
    await expect(page.locator('#projects')).toBeInViewport();
    await page.goto('./');
    await page.getByRole('link', { name: 'Contact Me' }).click();
    await expect(page.locator('#contact')).toBeInViewport();
    const resume = page.locator('.hero__actions a', { hasText: 'Download Resume' });
    await expect(resume).toHaveAttribute('href', RESUME);
    await expect(resume).toHaveAttribute('target', '_blank');
    await expect(resume).toHaveAttribute('rel', /noopener/);
    for (const [name, href] of [['GitHub', 'https://github.com/gaurangg123'], ['LinkedIn', 'https://www.linkedin.com/in/gaurang-ashava/']]) {
      const a = page.locator('.hero__social a', { hasText: name });
      await expect(a).toHaveAttribute('href', href);
      await expect(a).toHaveAttribute('target', '_blank');
    }
    await expect(page.locator('.hero__social a[href^="mailto:"]')).toHaveAttribute('href', 'mailto:gaurangashava@gmail.com');
    // every résumé link on the page is the supplied viewing URL
    const all = await page.locator('a[href*="drive.google.com"]').evaluateAll((l) => l.map((a) => a.getAttribute('href')));
    expect(new Set(all)).toEqual(new Set([RESUME]));
  });

  test('navigation scrolls to sections and marks the current one', async ({ page }) => {
    await page.goto('./');
    if (isMobile(page)) {
      await expect(page.locator('.rail')).toBeHidden();
      const btn = page.locator('[data-menu-btn]');
      await btn.click();
      await expect(btn).toHaveAttribute('aria-expanded', 'true');
      await expect(page.locator('#nav-sheet')).toBeVisible();
      await page.locator('#nav-sheet').getByRole('link', { name: /Experience/ }).click();
      await expect(page.locator('#nav-sheet')).toBeHidden();
      await expect(page.locator('#experience')).toBeInViewport();
    } else {
      const rail = page.locator('.rail');
      await expect(rail).toBeVisible();
      await expect(page.locator('[data-menu-btn]')).toBeHidden();
      const link = rail.locator('.rail__link[href="#experience"]');
      // the name appears on hover
      await link.hover();
      await expect(link.locator('.rail__label')).toHaveCSS('opacity', '1');
      await link.click();
      await expect(page.locator('#experience')).toBeInViewport();
      await expect(link).toHaveAttribute('aria-current', 'location');
      await expect(rail.locator('.rail__ink')).toHaveClass(/is-on/);
      // the ink sits on the current link
      const [inkY, linkY] = await Promise.all([rail.locator('.rail__ink').boundingBox(), link.boundingBox()]);
      await expect.poll(async () => Math.abs((await rail.locator('.rail__ink').boundingBox())!.y - (await link.boundingBox())!.y)).toBeLessThan(3);
      void inkY; void linkY;
      // reading progress fills as the page is read
      expect(Number(await rail.locator('[data-progress]').evaluate((e) => getComputedStyle(e).getPropertyValue('--p')))).toBeGreaterThan(0.1);
    }
  });

  test('the rail never covers the content', async ({ page }) => {
    test.skip(isMobile(page), 'the rail is a wide-screen control');
    await page.goto('./');
    const rail = await page.locator('.rail').boundingBox();
    const overlaps = await page.evaluate((railLeft) => {
      const out: string[] = [];
      document.querySelectorAll('main .container, footer .container').forEach((c) => {
        const r = c.getBoundingClientRect();
        if (r.right - parseFloat(getComputedStyle(c).paddingRight) > railLeft) out.push(String((c as HTMLElement).className));
      });
      return out;
    }, rail!.x);
    expect(overlaps).toEqual([]);
  });

  test('mobile menu opens, closes with Escape and returns focus', async ({ page }) => {
    test.skip(!isMobile(page), 'small screens only');
    await page.goto('./');
    const btn = page.locator('[data-menu-btn]');
    await btn.click();
    await expect(page.locator('#nav-sheet')).toBeVisible();
    await expect(page.locator('html')).toHaveClass(/menu-open/);
    await page.keyboard.press('Escape');
    await expect(page.locator('#nav-sheet')).toBeHidden();
    await expect(btn).toBeFocused();
    await expect(btn).toHaveAttribute('aria-expanded', 'false');
  });

  test('back to top returns to the top', async ({ page }) => {
    await page.goto('./');
    await page.locator('#architecture').scrollIntoViewIfNeeded();
    if (isMobile(page)) {
      const top = page.locator('[data-to-top]');
      await expect(top).toHaveClass(/is-on/);
      await top.click();
    } else {
      await page.locator('.rail__link[data-home-link]').click();
    }
    await expect.poll(() => page.evaluate(() => window.scrollY), { timeout: 5000 }).toBeLessThan(10);
    expect(page.url()).not.toContain('#top');
  });

  test('project filters narrow the gallery and announce the count', async ({ page }) => {
    await page.goto('./#projects');
    const cards = page.locator('[data-mission]:not([hidden])');
    await expect(cards).toHaveCount(7);
    await page.locator('[data-filter="data"]').click();
    await expect(page.locator('[data-filter="data"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(cards).toHaveCount(1);
    await expect(cards.first()).toContainText('Enterprise Data Migration');
    await expect(page.locator('.px__lab')).toBeHidden();
    await expect(page.locator('.px__group').first()).toBeHidden();   // the featured project doesn't match
    await expect(page.locator('[data-filter-status]')).toHaveText(/Showing 1 of 7 projects · Data Engineering/);
    await page.locator('[data-filter="automation"]').click();
    await expect(cards).toHaveCount(3);
    await expect(page.locator('.px__lab')).toBeVisible();
    await page.locator('[data-filter="all"]').click();
    await expect(cards).toHaveCount(7);
    await expect(page.locator('[data-filter-status]')).toHaveText('Showing all 7 projects');
  });

  test('the gallery: three labelled groups, numbered, with even cards', async ({ page }) => {
    await page.goto('./#projects');
    const groups = page.locator('#projects .px__group-h .label');
    await expect(groups).toHaveText(['Featured project', 'More from Tata Technologies', 'The lab']);
    const lead = page.locator('#px-knowledge-portal');
    await expect(lead).toHaveClass(/px--feature/);
    for (const k of ['Problem', 'What I built', 'How it works', 'Results']) await expect(lead.locator('.px__facts')).toContainText(k);
    expect(await page.locator('.px__num').allTextContents()).toEqual(['01', '02', '03', '04', '05', '06', '07']);
    await expect(page.locator('.px__lab [data-mission]')).toHaveCount(2);
    for (const slug of ['knowledge-portal', 'business-sheet', 'contract-intelligence', 'resume-matching', 'data-migration']) {
      await expect(page.locator(`#px-${slug} .px__title a`)).toHaveAttribute('href', `work/${slug}/`);
      await expect(page.locator(`#px-${slug} [data-demo="${slug}"]`)).toHaveCount(1);
    }
    if (!isMobile(page)) {
      // an even grid: same widths, rows aligned, and the buttons line up along the bottom
      const box = async (s: string) => (await page.locator(s).boundingBox())!;
      const [bs, ci, rm, dm] = await Promise.all(['#px-business-sheet', '#px-contract-intelligence', '#px-resume-matching', '#px-data-migration'].map(box));
      expect(Math.abs(bs.width - ci.width)).toBeLessThan(2);
      expect(Math.abs(bs.y - ci.y)).toBeLessThan(2);
      expect(Math.abs(rm.y - dm.y)).toBeLessThan(2);
      expect(Math.abs(bs.height - ci.height)).toBeLessThan(2);
      const [b1, b2] = await Promise.all(['#px-business-sheet .px__go', '#px-contract-intelligence .px__go'].map(box));
      expect(Math.abs(b1.y - b2.y)).toBeLessThan(2);
    } else {
      // phones: one card to a row, nothing to swipe
      const row = page.locator('.px__grid--more');
      expect(await row.evaluate((r) => r.scrollWidth - r.clientWidth)).toBeLessThanOrEqual(0);
      const xs = await row.locator('.px__card').evaluateAll((l) => l.map((c) => Math.round(c.getBoundingClientRect().x)));
      expect(new Set(xs).size).toBe(1);
    }
  });

  test('project schematics: one drawing per project, moving only while on screen', async ({ page }) => {
    await page.goto('./');
    await expect(page.locator('.px__card .px__media svg.sk')).toHaveCount(7);
    await expect(page.locator('.px__card .px__media img')).toHaveCount(0);
    await expect(page.locator('.px__tag').first()).toHaveText('Schematic');
    const first = page.locator('.px__card [data-sk]').first();
    await expect(first).not.toHaveClass(/is-live/);
    await first.scrollIntoViewIfNeeded();
    await expect(first).toHaveClass(/is-live/);
    // the drawings take the theme
    const dark = await first.evaluate((e) => getComputedStyle(e).getPropertyValue('--sk-bg').trim());
    await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'light'));
    expect(await first.evaluate((e) => getComputedStyle(e).getPropertyValue('--sk-bg').trim())).not.toBe(dark);
  });

  test('colour follows the reading position and the section, in both themes', async ({ page }) => {
    for (const theme of ['dark', 'light']) {
      await page.goto('./');
      await page.evaluate((t) => { localStorage.setItem('df-theme', t); }, theme);
      // a fresh visit (a reload would restore the earlier scroll position)
      await page.goto('about:blank');
      await page.goto('./');
      await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
      const glow = page.locator('[data-glow]');
      await expect(glow).toBeVisible();
      // nothing paints the page colour over the layer
      expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe('rgba(0, 0, 0, 0)');
      const p = () => glow.evaluate((e) => Number((e as HTMLElement).style.getPropertyValue('--p')));
      await expect.poll(p).toBe(0);
      await page.evaluate(() => document.getElementById('experience')!.scrollIntoView({ behavior: 'instant' }));
      await expect.poll(p).toBeGreaterThan(0.3);
      await expect(glow).toHaveAttribute('data-at', 'experience');
    }
  });

  test('screens: short sections fit the screen, and Contact shares the last one with the footer', async ({ page }) => {
    test.skip(isMobile(page), 'the framing is for desktop screens');
    for (const [w, h] of [[1920, 1080], [1920, 908], [1536, 730], [1440, 900], [1366, 657], [1280, 720]]) {
      await page.setViewportSize({ width: w, height: h });
      await page.goto('./');
      // no scroll snapping: it pulled the page back while scrolling the long sections
      expect(await page.evaluate(() => getComputedStyle(document.documentElement).scrollSnapType)).toBe('none');
      for (const id of ['education', 'query']) {
        expect((await page.locator('#' + id).boundingBox())!.height, `${id} at ${w}×${h}`).toBeGreaterThanOrEqual(h - 1);
        expect((await page.locator('#' + id).boundingBox())!.height, `${id} fits at ${w}×${h}`).toBeLessThanOrEqual(h + 1);
      }
      // the architecture is told by scrolling: its pinned picture fits the screen
      await page.locator('#architecture').evaluate((e) => e.scrollIntoView({ behavior: 'instant' }));
      const panel = (await page.locator('.arch__panel').boundingBox())!;
      expect(panel.y, `architecture picture at ${w}×${h}`).toBeGreaterThanOrEqual(-1);
      expect(panel.y + panel.height, `architecture picture at ${w}×${h}`).toBeLessThanOrEqual(h + 1);
      await page.evaluate(() => window.scrollTo({ top: 1e6, behavior: 'instant' }));
      await expect.poll(() => page.evaluate(() => {
        const c = document.getElementById('contact')!.getBoundingClientRect();
        const f = document.querySelector('.footer')!.getBoundingClientRect();
        return c.top >= -1 && f.bottom <= innerHeight + 1;
      }), `the last screen at ${w}×${h}`).toBe(true);
    }
  });

  test('content that settles in on scroll shows at once when it receives keyboard focus', async ({ page }) => {
    await page.goto('./');
    const held = page.locator('.reveal').first();
    await expect(held).toHaveCount(1);
    const id = await held.evaluate((e) => { e.setAttribute('data-probe', '1'); return true; });
    expect(id).toBe(true);
    const target = page.locator('[data-probe] a, [data-probe] button, [data-probe] summary').first();
    if (await target.count()) {
      await target.focus();
      await expect(page.locator('[data-probe]')).not.toHaveClass(/reveal/);
    }
  });

  test('wheel scrolling never pulls the page back', async ({ page }) => {
    test.skip(isMobile(page), 'wheel scrolling');
    await page.setViewportSize({ width: 1920, height: 908 });
    await page.goto('./');
    await page.mouse.move(900, 450);
    for (let k = 0; k < 8; k++) {
      for (let i = 0; i < 3; i++) { await page.mouse.wheel(0, 120); await page.waitForTimeout(40); }
      await page.waitForTimeout(250);
      const at = await page.evaluate(() => scrollY);
      await page.waitForTimeout(700);
      expect(await page.evaluate(() => scrollY), 'the page moved by itself').toBeGreaterThanOrEqual(at);
    }
  });

  test('arriving at a section from another page lands on it at once', async ({ page }) => {
    await page.goto('./work/data-migration/');
    await page.locator('.footer__nav a[href$="#architecture"]').click();
    await page.waitForURL(/#architecture$/);
    await page.waitForTimeout(250);
    const top = await page.locator('#architecture').evaluate((e) => e.getBoundingClientRect().top);
    expect(Math.abs(top)).toBeLessThanOrEqual(isMobile(page) ? 24 : 2);
  });

  test('the theme switch is a smooth reveal, and leaves nothing behind', async ({ page }) => {
    await page.goto('./');
    if (isMobile(page)) await page.locator('[data-menu-btn]').click();
    const btn = page.locator('[data-theme-toggle]:visible').first();
    await btn.click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    await expect(page.locator('html')).not.toHaveClass(/theme-switching|theme-fade/);
    await btn.click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await expect(page.locator('html')).not.toHaveClass(/theme-switching|theme-fade/);
  });

  test('a mission opens its case study, and the case study links back', async ({ page }) => {
    const problems = watchErrors(page);
    await page.goto('./#projects');
    await page.locator('#px-data-migration .px__title a').click();
    await expect(page).toHaveURL(/work\/data-migration\/$/);
    await expect(page.locator('h1')).toHaveText('Enterprise Data Migration');
    for (const h of ['The problem', 'Technical approach', 'My contribution', 'Technologies', 'Results and status', 'Walkthrough', 'Repository and demo']) {
      await expect(page.getByRole('heading', { name: h })).toBeVisible();
    }
    await expect(page.locator('.cs-facts')).toContainText('Completed');
    await page.locator('[data-back]').click();
    await expect(page).toHaveURL(/\/portfoliowebiste\/(#projects)?$/);
    expect(problems).toEqual([]);
  });

  test('the walkthrough opens, plays silently and closes', async ({ page }) => {
    await page.goto('./#projects');
    await page.locator('[data-demo="knowledge-portal"]').first().click();
    const dlg = page.locator('dialog.wt');
    await expect(dlg).toBeVisible();
    await expect(dlg).toContainText('Illustrative walkthrough');
    await page.keyboard.press('Escape');
    await expect(dlg).toBeHidden();
    expect(await page.locator('audio, video[autoplay]').count()).toBe(0);
  });

  test('About: the path so far beside how I approach the work, with no résumé or audio duplicates', async ({ page }) => {
    await page.goto('./#about');
    const about = page.locator('#about');
    await expect(about.locator('.story__title')).toHaveText(['The path so far', 'How I approach the work']);
    await expect(about.locator('.path__step')).toHaveCount(5);
    const steps = about.locator('.how__step');
    await expect(steps).toHaveCount(5);
    const lines = [
      'Understand business requirements, data sources, constraints and desired outcomes',
      'Plan the architecture, technology stack, data flow and implementation strategy',
      'Develop data pipelines, applications, AI capabilities and automation workflows',
      'Validate functionality, data quality, performance, accuracy and reliability',
      'Deploy the solution, monitor its performance and continuously improve it',
    ];
    for (const [i, line] of lines.entries()) await expect(steps.nth(i)).toContainText(line);
    await expect(about).toContainText('not every activity applies to every project');
    // nothing here navigates away, and the résumé button and audio player are gone
    await expect(about.locator('.story a')).toHaveCount(0);
    await expect(about.locator('a[href*="drive.google.com"], [data-music], audio')).toHaveCount(0);
    // the old terminal is gone from the homepage
    await expect(page.locator('#terminal, [data-term-out], [data-term-form]')).toHaveCount(0);
  });

  test('the opening has no running side text and no index', async ({ page }) => {
    await page.goto('./');
    await expect(page.locator('.hero__vert, .hero__index')).toHaveCount(0);
  });

  test('a case study\'s back link returns to where you were on the homepage', async ({ page }) => {
    await page.goto('./');
    await page.locator('#px-business-sheet').scrollIntoViewIfNeeded();
    const before = await page.evaluate(() => scrollY);
    await page.locator('#px-business-sheet .px__title a').click();
    await expect(page).toHaveURL(/work\/business-sheet\/$/);
    await page.locator('[data-back]').click();
    await expect(page).toHaveURL(/\/portfoliowebiste\/$/);
    await expect.poll(() => page.evaluate(() => scrollY), { timeout: 5000 }).toBeGreaterThan(before - 200);
    // arriving at a case study directly, it goes to the projects section
    await page.goto('./work/data-migration/');
    await page.locator('[data-back]').click();
    await expect(page).toHaveURL(/#projects$/);
  });

  test('architecture, told by scrolling: the picture follows the stage being read', async ({ page }) => {
    await page.goto('./');
    const section = page.locator('#architecture');
    await expect(section).toContainText('It is a reference model, not the architecture of any single project.');
    const steps = section.locator('.arch__step');
    const links = section.locator('[data-step-link]');
    await expect(steps).toHaveCount(7);
    await expect(links).toHaveCount(7);
    const current = () => section.locator('[data-step-link][aria-current="step"]');
    // arriving: the first stage
    await section.evaluate((e) => e.scrollIntoView({ behavior: 'instant' }));
    await expect(current()).toHaveText('Data Sources');
    // scrolling the words moves the picture along, and back
    for (const [i, name] of [[3, 'Data Warehouse'], [6, 'Analytics & BI'], [1, 'Data Ingestion']] as const) {
      await steps.nth(i).evaluate((e) => window.scrollTo({ top: e.getBoundingClientRect().top + window.scrollY - window.innerHeight * 0.3, behavior: 'instant' }));
      await expect(current()).toHaveText(name);
      await expect(steps.nth(i)).toHaveClass(/is-on/);
      await expect(section.locator('[data-step-name]')).toHaveText(name);
      if (i > 0) await expect(steps.nth(i - 1)).toHaveClass(/is-done/);
      // the picture stays on screen while the stage is read
      const panel = (await section.locator('.arch__panel').boundingBox())!;
      expect(panel.y).toBeGreaterThanOrEqual(-1);
      expect(panel.y + panel.height).toBeLessThanOrEqual(page.viewportSize()!.height + 1);
    }
    // a stage in the list jumps to its words, which take focus
    await links.nth(4).click();
    await expect(current()).toHaveText('AI / ML Layer');
    await expect(steps.nth(4)).toBeFocused();
    await expect.poll(() => steps.nth(4).evaluate((e) => Math.round(e.getBoundingClientRect().top / window.innerHeight * 100))).toBeLessThan(50);
    // the drawing shown is the current stage's, on every screen (phones pin it too)
    await expect(section.locator('.arch__scene.is-on')).toHaveAttribute('data-tone', 'violet');
    await expect(section.locator('.arch__scene.is-on svg')).toBeVisible();
    const frame = (await section.locator('.arch__scenes').boundingBox())!;
    const art = (await section.locator('.arch__scene.is-on svg').boundingBox())!;
    expect(art.y).toBeGreaterThanOrEqual(frame.y - 1);
    expect(art.y + art.height).toBeLessThanOrEqual(frame.y + frame.height + 1);
  });

  test('project cards: nothing scrolls sideways, and every card fits the screen', async ({ page }) => {
    // [width, height, the share of the height a card may use]: on phones and tablets the
    // browser's own bars take part of the screen, so cards keep well inside it
    const sizes = isMobile(page)
      ? [[402, 874, 0.82], [375, 667, 0.82], [360, 740, 0.82], [440, 956, 0.82], [412, 915, 0.82]]
      : [[1920, 908, 1], [1536, 730, 1], [1366, 657, 1], [1280, 720, 1], [1024, 768, 1], [768, 1024, 0.92], [834, 1194, 0.92]];
    for (const [w, h, share] of sizes) {
      await page.setViewportSize({ width: w, height: h });
      await page.goto('./#projects');
      for (const g of await page.locator('.px__grid').all()) expect(await g.evaluate((e) => e.scrollWidth - e.clientWidth), `sideways at ${w}×${h}`).toBeLessThanOrEqual(0);
      await expect(page.locator('.px__swipe')).toHaveCount(0);
      const heights = await page.locator('.px__card').evaluateAll((l) => l.map((c) => c.getBoundingClientRect().height));
      const room = h * share;
      for (const [i, ch] of heights.entries()) expect(ch, `card ${i + 1} at ${w}×${h}`).toBeLessThanOrEqual(room);
    }
  });

  test('architecture without JavaScript: every stage reads in turn, with its list', async ({ browser }) => {
    const ctx = await browser.newContext({ javaScriptEnabled: false });
    const page = await ctx.newPage();
    await page.goto('./');
    await expect(page.locator('#architecture .arch__step')).toHaveCount(7);
    for (const s of await page.locator('#architecture .arch__step').all()) await expect(s).toBeVisible();
    await expect(page.locator('#architecture .arch__view')).toBeHidden();
    await ctx.close();
  });

  test('disciplines: four plates, with the exact tool lists', async ({ page }) => {
    await page.goto('./#expertise');
    const plates = page.locator('#expertise .dom');
    await expect(plates).toHaveCount(4);
    const tools = [
      ['Snowflake', 'Databricks', 'Python', 'SQL', 'ETL / ELT', 'Data Pipelines', 'Data Warehousing'],
      ['Machine Learning', 'Generative AI', 'Large Language Models', 'Retrieval-Augmented Generation', 'AI Agents', 'Model Evaluation'],
      ['Workflow Automation', 'API Integrations', 'Intelligent Assistants', 'Process Automation'],
      ['Power BI', 'Tableau', 'DAX', 'Business Intelligence', 'Data Storytelling'],
    ];
    for (const [i, list] of tools.entries()) await expect(plates.nth(i).locator('.tag')).toHaveText(list);
  });

  test('kept simple: no decorative numbers or repeated facts', async ({ page }) => {
    await page.goto('./');
    // no giant outlined chapter or plate numbers, no D-0x / M-0x codes, no opening kicker line
    await expect(page.locator('.sec-head__num, .dom__n, .dom__code, .px__code, .hero__kicker')).toHaveCount(0);
    // About doesn't repeat Experience and Education; the invitation has no example questions
    await expect(page.locator('.about__facts, .dom__list, .qpromo__chips')).toHaveCount(0);
    // Contact gives the address once, with one set of channels
    await expect(page.locator('#contact a[href^="mailto:"]')).toHaveCount(1);
    await expect(page.locator('#contact .ch')).toHaveCount(3);
    if (isMobile(page)) await expect(page.locator('.hero__studio')).toBeHidden();
  });

  test('the wordmark and back to top return to the top without adding #top', async ({ page }) => {
    await page.goto('./');
    const mark = isMobile(page) ? page.locator('.masthead') : page.locator('.rail__mono');
    // the wordmark from the top of the page (mobile: the masthead scrolls with the page)
    await page.locator('#education').scrollIntoViewIfNeeded();
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(1000);
    if (isMobile(page)) {
      await page.locator('[data-to-top]').click();
    } else {
      await mark.click();
      await expect(mark).toBeFocused();
    }
    await expect.poll(() => page.evaluate(() => window.scrollY), { timeout: 5000 }).toBeLessThan(10);
    expect(new URL(page.url()).hash).toBe('');
    // the footer link
    await page.locator('footer').scrollIntoViewIfNeeded();
    await page.locator('[data-to-top-link]').click();
    await expect.poll(() => page.evaluate(() => window.scrollY), { timeout: 5000 }).toBeLessThan(10);
    expect(page.url()).not.toContain('#top');
    // the masthead (mobile) or Home (desktop) at the top: still no fragment
    await (isMobile(page) ? mark : page.locator('.rail__link[data-home-link]')).click();
    expect(new URL(page.url()).hash).toBe('');
    // no link on the page points at #top
    await expect(page.locator('a[href$="#top"]')).toHaveCount(0);
  });

  test('an old #top address is cleaned on load; real fragments are kept', async ({ page }) => {
    await page.goto('./#top');
    await expect.poll(() => page.url()).not.toContain('#top');
    await expect(page.locator('h1')).toBeInViewport();
    await page.goto('./#architecture');
    expect(page.url()).toMatch(/#architecture$/);
    await expect(page.locator('#architecture')).toBeInViewport();
  });

  test('back and forward move between sections and the top', async ({ page }) => {
    test.skip(isMobile(page), 'desktop navigation bar');
    await page.goto('./');
    // let each smooth scroll finish, so each history entry records where it ended
    const settled = () => page.evaluate(() => new Promise<number>((done) => { let last = -1; const tick = () => { if (scrollY === last) done(scrollY); else { last = scrollY; setTimeout(tick, 120); } }; tick(); }));
    await page.locator('.rail__link[href="#projects"]').click();
    await expect(page).toHaveURL(/#projects$/);
    await expect(page.locator('#projects')).toBeInViewport();
    await settled();
    await page.locator('.rail__link[href="#contact"]').click();
    await expect(page).toHaveURL(/#contact$/);
    await expect(page.locator('#contact')).toBeInViewport();
    await settled();
    await page.goBack();
    await expect(page).toHaveURL(/#projects$/);
    await expect(page.locator('#projects')).toBeInViewport();
    // the wordmark adds a clean entry, so Back returns to the section
    await page.locator('.rail__mono').click();
    await expect.poll(() => new URL(page.url()).hash).toBe('');
    await expect.poll(() => page.evaluate(() => scrollY), { timeout: 5000 }).toBeLessThan(10);
    await page.goBack();
    await expect(page).toHaveURL(/#projects$/);
    await page.goForward();
    await expect.poll(() => new URL(page.url()).hash).toBe('');
  });

  test('the theme toggle switches light and dark and is remembered', async ({ page }) => {
    await page.goto('./');
    const html = page.locator('html');
    await expect(html).toHaveAttribute('data-theme', 'dark');
    if (isMobile(page)) await page.locator('[data-menu-btn]').click();
    const btn = page.locator('[data-theme-toggle]:visible').first();
    await btn.click();
    await expect(html).toHaveAttribute('data-theme', 'light');
    await expect(btn).toHaveAttribute('aria-pressed', 'true');
    // the page colour (on <html>) eases between themes, so wait for it to settle
    await expect.poll(() => page.evaluate(() => getComputedStyle(document.documentElement).backgroundColor)).toBe('rgb(245, 247, 251)');
    await page.reload();
    await expect(html).toHaveAttribute('data-theme', 'light');
    await page.goto('./work/knowledge-portal/');
    await expect(html).toHaveAttribute('data-theme', 'light');
    if (isMobile(page)) await page.locator('[data-menu-btn]').click();
    await page.locator('[data-theme-toggle]:visible').first().click();
    await expect(html).toHaveAttribute('data-theme', 'dark');
  });

  test('copy email confirms the copy', async ({ page, context, browserName }) => {
    test.skip(browserName !== 'chromium');
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.goto('./#contact');
    await page.locator('[data-copy]').click();
    await expect(page.locator('[data-copy-status]')).toHaveText(/copied/);
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('gaurangashava@gmail.com');
  });

  test('there is no Pause motion button, and an old saved pause no longer stops motion', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('df-motion', 'off'));
    await page.goto('./');
    await expect(page.locator('[data-motion-toggle]')).toHaveCount(0);
    await expect(page.locator('html')).not.toHaveClass(/motion-off/);
    expect(await page.evaluate(() => localStorage.getItem('df-motion'))).toBeNull();
  });

  test('no serious accessibility violations (axe)', async ({ page }) => {
    await page.goto('./');
    await scrollThrough(page);
    // measure the settled page, not sections mid-fade
    await expect(page.locator('.reveal')).toHaveCount(0, { timeout: 10_000 });
    const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
    const serious = r.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
    expect(serious.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(' | ')}`)).toEqual([]);
  });

  test('no serious accessibility violations in the light theme (axe)', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('df-theme', 'light'));
    await page.goto('./');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    await scrollThrough(page);
    await expect.poll(() => page.locator('.reveal').evaluateAll((l) => l.map((e) => `${e.className} @${Math.round(e.getBoundingClientRect().top + scrollY)}`)), { timeout: 10_000 }).toEqual([]);
    const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
    const serious = r.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
    expect(serious.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(' | ')}`)).toEqual([]);
  });

  test('keyboard: skip link first, focus is always visible', async ({ page }) => {
    test.skip(isMobile(page), 'keyboard on desktop');
    await page.goto('./');
    await page.keyboard.press('Tab');
    const skip = page.getByRole('link', { name: 'Skip to content' });
    await expect(skip).toBeFocused();
    await expect(skip).toBeInViewport();
    for (let i = 0; i < 14; i++) {
      await page.keyboard.press('Tab');
      const outline = await page.evaluate(() => { const el = document.activeElement as HTMLElement; const s = getComputedStyle(el); return s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) >= 2; });
      expect(outline).toBe(true);
    }
  });

  test('reduced motion: nothing is held back and the lattice is a still frame', async ({ browser }) => {
    const ctx = await browser.newContext({ reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    await page.goto('./');
    await expect(page.locator('.reveal')).toHaveCount(0);
    await expect(page.locator('[data-lattice]')).toHaveClass(/is-ready/);
    // the still frame is redrawn if the hero resizes (e.g. as web fonts arrive): compare once settled
    await page.evaluate(() => document.fonts.ready);
    await page.waitForLoadState('networkidle');
    // the canvas's own pixels (a screenshot of its area would also catch the live clock
    // chip drawn over it, which changes when the minute turns)
    const frame = () => page.locator('[data-lattice]').evaluate((c) => (c as HTMLCanvasElement).toDataURL());
    const a = await frame();
    await page.waitForTimeout(600);
    expect(await frame()).toBe(a);
    // the project schematics stay still drawings
    await page.locator('.px__card [data-sk]').first().scrollIntoViewIfNeeded();
    await page.waitForTimeout(300);
    await expect(page.locator('[data-sk].is-live')).toHaveCount(0);
    await ctx.close();
  });
});

test.describe('case studies and errors', () => {
  for (const slug of ['knowledge-portal', 'business-sheet', 'contract-intelligence', 'resume-matching', 'data-migration']) {
    test(`${slug} loads cleanly with every section`, async ({ page }) => {
      const problems = watchErrors(page);
      const res = await page.goto(`./work/${slug}/`);
      expect(res?.status()).toBe(200);
      await expect(page.locator('h1')).toHaveCount(1);
      await expect(page.locator('.cs-sec')).toHaveCount(8);
      await expect(page.locator('.cs-head__cover svg.sk')).toBeVisible();
      // the experience timeline's line belongs to the homepage only, not the explainers
      for (const xp of await page.locator('.xp').all()) expect(await xp.evaluate((e) => getComputedStyle(e, '::before').content)).toBe('none');
      await expect(page.locator('a[rel="next"], a[rel="prev"]').first()).toBeVisible();
      await scrollThrough(page);
      await page.waitForLoadState('networkidle');
      expect(problems).toEqual([]);
    });
  }

  test('the mission log marks the section being read, and the entry clicked', async ({ page }) => {
    test.skip(isMobile(page), 'the mission log is shown on wide screens');
    await page.goto('./work/knowledge-portal/');
    const cur = () => page.locator('.cs-toc a[aria-current]');
    await expect(cur()).toHaveText('The problem');
    await page.evaluate(() => window.scrollTo({ top: 1e6, behavior: 'instant' }));
    await expect(cur()).toHaveText('Repository and demo');
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
    await expect(cur()).toHaveText('The problem');
    // every entry, including the short ones, marks itself when clicked
    for (const a of await page.locator('.cs-toc a').all()) {
      const label = (await a.textContent())!.trim();
      await a.click();
      await expect(cur()).toHaveText(label);
    }
  });

  test('the selected capability hides the line behind it', async ({ page }) => {
    await page.goto('./work/knowledge-portal/');
    const on = page.locator('.map__cap[aria-selected="true"]');
    // a solid card under the tint, so the spoke behind it doesn't show through the label
    expect(await on.evaluate((e) => getComputedStyle(e).backgroundColor)).not.toBe('rgba(0, 0, 0, 0)');
  });

  test('the walkthrough player passes contrast checks while paused on a step', async ({ page }) => {
    await page.goto('./');
    const btn = page.locator('.demo-btn[data-demo="knowledge-portal"]');
    await btn.scrollIntoViewIfNeeded();
    await btn.click();
    await expect(page.locator('dialog[open]')).toBeVisible();
    await page.locator('.wt__play').click();   // pause
    await page.waitForTimeout(2500);
    const r = await new AxeBuilder({ page }).include('dialog[open]').withTags(['wcag2a', 'wcag2aa']).analyze();
    expect(r.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => v.id)).toEqual([]);
  });

  test('a missing page returns the 404 page with a way home', async ({ page }) => {
    const res = await page.goto('./does-not-exist/deeper/');
    expect(res?.status()).toBe(404);
    await expect(page.locator('h1')).toContainText('nowhere');
    // the footer meets the bottom of the screen, with no strip of page beneath it
    const gap = await page.evaluate(() => window.innerHeight - document.querySelector('.footer')!.getBoundingClientRect().bottom);
    expect(gap).toBeLessThanOrEqual(1);
    await page.getByRole('link', { name: 'Go to the homepage' }).click();
    await expect(page).toHaveURL(/\/portfoliowebiste\/$/);
  });

  test('direct project URLs work, and their fragments too', async ({ page }) => {
    for (const slug of ['knowledge-portal', 'data-migration']) {
      const res = await page.goto(`./work/${slug}/`);
      expect(res?.status()).toBe(200);
    }
    await page.goto('./work/data-migration/#data-migration-results');
    await expect(page.locator('#data-migration-results')).toBeInViewport();
    expect(page.url()).toMatch(/#data-migration-results$/);
  });

  test('/work/ redirects to the projects section', async ({ page }) => {
    await page.goto('./work/');
    await expect(page).toHaveURL(/#projects$/);
  });

  test('old shareable links redirect to their case studies', async ({ page }) => {
    await page.goto('./#/trk-05');
    await expect(page).toHaveURL(/work\/data-migration\/$/);
  });
});
