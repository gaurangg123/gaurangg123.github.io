// Functional tests for the one-screen home and its panels, run on a desktop and a phone.
import { test, expect, Page } from '@playwright/test';

const RESUME = 'https://drive.google.com/file/d/1LbktI3_wzj6RZ04ig9SzPOV6p41pssqJ/view?usp=sharing';
const TILES = ['about', 'experience', 'work', 'skills', 'education', 'contact'];
const PROJECTS = ['knowledge-portal', 'business-sheet', 'contract-intelligence', 'resume-matching', 'data-migration', 'bug-detailer', 'web-app-builder'];
const isPhone = (page: Page) => (page.viewportSize()?.width ?? 1440) < 640;
const canHover = (page: Page) => page.evaluate(() => matchMedia('(hover: hover)').matches);

/** fail the test on any uncaught error, console error, or failed same-origin request */
function watchErrors(page: Page) {
  const problems: string[] = [];
  page.on('pageerror', (e) => problems.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/404 \(Not Found\)/.test(m.text())) problems.push('console: ' + m.text()); });
  page.on('response', (r) => { if (r.url().includes('127.0.0.1') && r.status() >= 400 && !r.url().includes('/does-not-exist')) problems.push(`${r.status()} ${r.url()}`); });
  page.on('requestfailed', (r) => { if (r.url().includes('127.0.0.1') && !/ERR_ABORTED/.test(r.failure()?.errorText ?? '')) problems.push('failed ' + r.url()); });
  return problems;
}
const openPanel = (page: Page) => page.locator('.panel.is-open');
const hash = (page: Page) => page.evaluate(() => location.hash);

test.describe('home screen', () => {
  test('fits one screen: name, line, sphere and all six tiles, with no scrolling and no errors', async ({ page }) => {
    const problems = watchErrors(page);
    await page.goto('./');
    await expect(page.getByRole('heading', { level: 1, name: 'Gaurang Ashava' })).toBeInViewport();
    await expect(page.locator('.intro__line')).toBeInViewport();
    await expect(page.locator('[data-lattice]')).toHaveClass(/is-ready/);
    const nav = page.getByRole('navigation', { name: 'Explore' });
    for (const id of TILES) await expect(nav.locator(`a[href="#${id}"]`)).toBeInViewport({ ratio: 1 });
    const m = await page.evaluate(() => ({ h: document.documentElement.scrollHeight - innerHeight, w: document.documentElement.scrollWidth - innerWidth }));
    expect(m.h, 'no vertical scroll').toBeLessThanOrEqual(0);
    expect(m.w, 'no sideways scroll').toBeLessThanOrEqual(0);
    await expect(openPanel(page)).toHaveCount(0);
    expect(problems).toEqual([]);
  });

  test('the sphere is drawn at the screen\'s full sharpness (up to 3×), whatever the device', async ({ page, browser }) => {
    const density = (p: Page) => p.locator('[data-lattice]').evaluate((c) => ({ d: (c as HTMLCanvasElement).width / c.getBoundingClientRect().width, dpr: devicePixelRatio }));
    await page.goto('./');
    await expect(page.locator('[data-lattice]')).toHaveClass(/is-ready/);
    const here = await density(page);
    expect(here.d).toBeCloseTo(Math.min(here.dpr, 3), 1);
    // an iPhone-class screen (3×) on a device that reports few cores, which used to get 1.25×
    const ctx = await browser.newContext({ viewport: { width: 402, height: 874 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
    const phone = await ctx.newPage();
    await phone.addInitScript(() => Object.defineProperty(navigator, 'hardwareConcurrency', { get: () => 4 }));
    await phone.goto('./');
    await expect(phone.locator('[data-lattice]')).toHaveClass(/is-ready/);
    expect((await density(phone)).d).toBeCloseTo(3, 1);
    await ctx.close();
  });

  test('the sphere answers the tiles: as many nodes light up as the tile holds', async ({ page }) => {
    await page.goto('./');
    const sphere = page.locator('[data-lattice]');
    await expect(sphere).toHaveClass(/is-ready/);
    // how much of the canvas is drawn in the solid text colour (only the lit nodes and links are)
    const lit = () => sphere.evaluate((c) => {
      const cv = c as HTMLCanvasElement, d = cv.getContext('2d')!.getImageData(0, 0, cv.width, cv.height).data;
      let n = 0;
      for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 240 && Math.min(d[i], d[i + 1], d[i + 2]) > 230 && Math.max(d[i], d[i + 1], d[i + 2]) - Math.min(d[i], d[i + 1], d[i + 2]) < 6) n++;
      return n / (cv.width / cv.clientWidth) ** 2;
    });
    await expect(sphere).not.toHaveAttribute('data-lit', /./);
    if (await canHover(page)) {
      for (const [id, n] of [['about', '1'], ['experience', '3'], ['work', '7'], ['skills', '4'], ['education', '3'], ['contact', '3']]) {
        await page.locator(`.tile[href="#${id}"]`).hover();
        await expect(sphere).toHaveAttribute('data-lit', n);
      }
      await page.locator('.tile[href="#work"]').hover();
      await expect.poll(lit).toBeGreaterThan(60);
      await page.mouse.move(5, 5);
    } else {
      // on a phone: for a moment after the panel closes
      await page.locator('.tile[href="#work"]').click();
      await page.locator('#work [data-close]').click();
      await expect(sphere).toHaveAttribute('data-lit', '7');
      await expect.poll(lit).toBeGreaterThan(60);
    }
    // and then the sphere goes back to normal
    await expect(sphere).not.toHaveAttribute('data-lit', /./);
    await expect.poll(lit).toBeLessThan(20);
  });

  test('the top bar: brand, LinkedIn, email, the résumé as given, and the theme switch', async ({ page }) => {
    await page.goto('./');
    const links = page.locator('.top__link');
    await expect(links).toHaveCount(3);
    await expect(links.nth(0)).toHaveAttribute('href', 'https://www.linkedin.com/in/gaurang-ashava/');
    await expect(links.nth(1)).toHaveAttribute('href', 'mailto:gaurangashava@gmail.com');
    const resume = links.nth(2);
    await expect(resume).toHaveAttribute('href', RESUME);
    await expect(resume).toHaveAttribute('target', '_blank');
    await expect(resume).toHaveAttribute('rel', 'noopener noreferrer');
    // each has a name, even where only its icon shows
    for (const name of [/LinkedIn/, /Email|gaurangashava@gmail\.com/, /Résumé/]) await expect(page.locator('header.top').getByRole('link', { name })).toBeVisible();
    for (const l of await links.all()) expect((await l.boundingBox())!.height).toBeGreaterThanOrEqual(40);
    await expect(page.locator('.top__brand')).toHaveAttribute('href', './');
    const btn = page.locator('[data-theme-toggle]');
    expect((await btn.boundingBox())!.height).toBeGreaterThanOrEqual(40);
  });
});

test.describe('panels', () => {
  test('each tile opens its panel as a dialog; Escape closes it and focus returns to the tile', async ({ page }) => {
    const problems = watchErrors(page);
    await page.goto('./');
    for (const id of TILES) {
      const tile = page.locator(`.tile[href="#${id}"]`);
      await tile.click();
      const dlg = page.getByRole('dialog');
      await expect(dlg).toHaveCount(1);
      await expect(dlg).toHaveAttribute('id', id);
      await expect(dlg).toHaveAttribute('aria-modal', 'true');
      await expect(dlg.getByRole('heading', { level: 2 })).toBeVisible();
      expect(await hash(page)).toBe('#' + id);
      await expect(dlg.locator('.panel__box')).toBeFocused();
      await page.keyboard.press('Escape');
      await expect(openPanel(page)).toHaveCount(0);
      expect(await hash(page)).toBe('');
      await expect(tile).toBeFocused();
    }
    expect(problems).toEqual([]);
  });

  test('opened from a tile, the panel grows out of it and shrinks back into it', async ({ page }) => {
    await page.goto('./');
    const tile = page.locator('.tile[href="#experience"]');
    const t = (await tile.boundingBox())!;
    await tile.click();
    const box = page.locator('#experience .panel__box');
    // the animation starts from the tile's own box
    const first = await box.evaluate((el) => { const a = el.getAnimations()[0]; if (!a) return null; a.pause(); a.currentTime = 0; const r = el.getBoundingClientRect(); a.play(); return { w: r.width, h: r.height, x: r.left, y: r.top }; });
    expect(first, 'the card animates').not.toBeNull();
    for (const k of ['w', 'h', 'x', 'y'] as const) expect(Math.abs(first![k] - { w: t.width, h: t.height, x: t.x, y: t.y }[k]), k).toBeLessThan(2);
    await box.evaluate((el) => Promise.all(el.getAnimations().map((x) => x.finished)));
    expect((await box.boundingBox())!.width).toBeGreaterThan(t.width * 1.5);
    await page.keyboard.press('Escape');
    // while it shrinks it is still on screen, then it is gone
    await expect(page.locator('#experience')).toHaveClass(/is-open/);
    await expect(openPanel(page)).toHaveCount(0);
    await expect(tile).toBeFocused();
  });

  test('each section leads to the next, from About to Contact; closing still goes home in one step', async ({ page }) => {
    await page.goto('./');
    await page.locator('.tile[href="#about"]').click();
    for (let i = 0; i < TILES.length; i++) {
      const panel = page.locator('#' + TILES[i]);
      await expect(panel).toHaveClass(/is-open/);
      const next = panel.locator('.onward');
      if (i === TILES.length - 1) await expect(next).toHaveCount(0);
      else { await expect(next).toHaveAttribute('href', '#' + TILES[i + 1]); await next.click(); }
    }
    await page.locator('#contact [data-close]').click();
    await expect(openPanel(page)).toHaveCount(0);
    expect(await hash(page)).toBe('');
    await expect(page.locator('.tile[href="#contact"]')).toBeFocused();
  });

  test('after growing out of its tile, the card stays put: it never blinks out and back in', async ({ page }) => {
    await page.goto('./');
    await page.locator('.tile[href="#about"]').click();
    // every frame for most of a second: the card stays fully opaque, and no CSS fade-in restarts
    const frames = await page.evaluate(() => new Promise<Array<[number, string]>>((res) => {
      const box = document.querySelector('#about .panel__box') as HTMLElement;
      const out: Array<[number, string]> = []; const t0 = performance.now();
      const f = () => {
        out.push([+getComputedStyle(box).opacity, box.getAnimations().map((a) => (a as CSSAnimation).animationName || 'js').join('+')]);
        if (performance.now() - t0 < 900) requestAnimationFrame(f); else res(out);
      };
      requestAnimationFrame(f);
    }));
    expect(frames.length).toBeGreaterThan(20);
    expect(Math.min(...frames.map(([o]) => o))).toBeGreaterThanOrEqual(0.99);
    expect(frames.filter(([, a]) => a.includes('panel-rise'))).toEqual([]);
  });

  test('Work: group labels look nothing like the projects under them', async ({ page }) => {
    await page.goto('./#work');
    const label = page.locator('#work .panel__h').first();
    await expect(label).toContainText('At Tata Technologies');
    await expect(label).toContainText('5 projects');
    await expect(page.locator('#work .panel__h').nth(1)).toContainText('Experiments');
    const look = (sel: string) => page.locator(sel).first().evaluate((el) => { const s = getComputedStyle(el); return { size: parseFloat(s.fontSize), upper: s.textTransform === 'uppercase', color: s.color }; });
    const l = await look('#work .panel__h'), n = await look('#work .work__name');
    expect(l.upper).toBe(true);
    expect(n.upper).toBe(false);
    expect(l.size).toBeLessThan(n.size * 0.8);
    expect(l.color).not.toBe(n.color);
    // each group is its own outlined box
    await expect(page.locator('#work .work__list')).toHaveCount(2);
    expect(await page.locator('#work .work__list').first().evaluate((el) => getComputedStyle(el).borderTopStyle)).toBe('solid');
  });

  test('the close button, and a click outside the card, close the panel', async ({ page }) => {
    await page.goto('./');
    await page.locator('.tile[href="#skills"]').click();
    await page.locator('#skills [data-close]').click();
    await expect(openPanel(page)).toHaveCount(0);
    expect(await hash(page)).toBe('');
    test.skip(isPhone(page), 'on phones the panel fills the screen');
    await page.locator('.tile[href="#education"]').click();
    await page.mouse.click(10, 10);
    await expect(openPanel(page)).toHaveCount(0);
  });

  test('Back closes a panel, Forward reopens it', async ({ page }) => {
    await page.goto('./');
    await page.locator('.tile[href="#about"]').click();
    await expect(page.locator('#about')).toHaveClass(/is-open/);
    await page.goBack();
    await expect(openPanel(page)).toHaveCount(0);
    await expect(page.locator('.tile[href="#about"]')).toBeFocused();
    await page.goForward();
    await expect(page.locator('#about')).toHaveClass(/is-open/);
  });

  test('Work → a project → All work → close: focus follows, and closing returns home in one step', async ({ page }) => {
    await page.goto('./');
    await page.locator('.tile[href="#work"]').click();
    await page.locator('#work a[href="#business-sheet"]').click();
    const proj = page.locator('#business-sheet');
    await expect(proj).toHaveClass(/is-open/);
    await expect(proj.locator('.panel__box')).toBeFocused();
    await expect(page.locator('#work')).not.toHaveClass(/is-open/);
    // "All work" goes back, to the project it came from
    await proj.locator('.panel__back').click();
    await expect(page.locator('#work')).toHaveClass(/is-open/);
    await expect(page.locator('#work a[href="#business-sheet"]')).toBeFocused();
    // into another project, then close: straight home, and Back leaves the site's history
    await page.locator('#work a[href="#data-migration"]').click();
    await page.locator('#data-migration [data-close]').click();
    await expect(openPanel(page)).toHaveCount(0);
    expect(await hash(page)).toBe('');
    expect(await page.evaluate(() => history.state)).toBeNull();
    await expect(page.locator('.tile[href="#work"]')).toBeFocused();
  });

  test('every project: a drawing, its facts, and Previous / Next through all seven', async ({ page }) => {
    await page.goto('./#knowledge-portal');
    for (let i = 0; i < PROJECTS.length; i++) {
      const p = page.locator('#' + PROJECTS[i]);
      await expect(p).toHaveClass(/is-open/);
      await expect(p.locator('[data-sk] svg')).toBeVisible();
      await expect(p.locator('.facts')).toBeVisible();
      await expect(p.locator('.proj__meta')).toBeVisible();
      if (i < PROJECTS.length - 1) await p.locator('.proj__step--next').click();
      else await expect(p.locator('.proj__step--next')).toHaveCount(0);
    }
    await page.locator('#web-app-builder .proj__step').first().click();
    await expect(page.locator('#bug-detailer')).toHaveClass(/is-open/);
  });

  test('while a panel is open the page behind is inert and does not scroll', async ({ page }) => {
    await page.goto('./');
    await page.locator('.tile[href="#experience"]').click();
    await expect(page.locator('main#main')).toHaveAttribute('inert', '');
    await expect(page.locator('header.top')).toHaveAttribute('inert', '');
    await expect(page.locator('html')).toHaveClass(/has-panel/);
    // the panel scrolls inside itself
    const box = page.locator('#experience .panel__box');
    await box.hover();
    await page.mouse.wheel(0, 600);
    await expect.poll(() => box.evaluate((b) => b.scrollTop)).toBeGreaterThan(0);
    expect(await page.evaluate(() => scrollY)).toBe(0);
    await page.keyboard.press('Escape');
    await expect(page.locator('main#main')).not.toHaveAttribute('inert', '');
  });

  test('keyboard: Tab stays inside the open panel', async ({ page }) => {
    test.skip(isPhone(page), 'keyboard on larger screens');
    await page.goto('./');
    await page.locator('.tile[href="#contact"]').focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('#contact .panel__box')).toBeFocused();
    for (let i = 0; i < 12; i++) {
      await page.keyboard.press('Tab');
      expect(await page.evaluate(() => !!document.activeElement?.closest('#contact'))).toBe(true);
      const ring = await page.evaluate(() => { const s = getComputedStyle(document.activeElement as Element); return s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) >= 2; });
      expect(ring).toBe(true);
    }
    await page.keyboard.press('Shift+Tab');
    expect(await page.evaluate(() => !!document.activeElement?.closest('#contact'))).toBe(true);
  });

  test('keyboard: the skip link comes first', async ({ page }) => {
    test.skip(isPhone(page), 'keyboard on larger screens');
    await page.goto('./');
    await page.keyboard.press('Tab');
    const skip = page.getByRole('link', { name: 'Skip to content' });
    await expect(skip).toBeFocused();
    await expect(skip).toBeInViewport();
  });

  test('Work: pointing at a project shows its drawing and one line (devices with hover)', async ({ page }) => {
    await page.goto('./#work');
    const peek = page.locator('.work__peek');
    if (!(await canHover(page))) {
      await expect(peek).toBeHidden();
      return;
    }
    await expect(peek).toBeVisible();
    await expect(page.locator('.work__card.is-on')).toHaveAttribute('data-peek-for', 'knowledge-portal');
    for (const slug of ['resume-matching', 'web-app-builder']) {
      await page.locator(`.work__item[data-peek="${slug}"]`).hover();
      const card = page.locator('.work__card.is-on');
      await expect(card).toHaveCount(1);
      await expect(card).toHaveAttribute('data-peek-for', slug);
      await expect(card.locator('svg')).toBeVisible();
      await expect(card.locator('.work__line')).not.toBeEmpty();
    }
    // keyboard focus moves the peek too
    await page.locator('.work__item[data-peek="business-sheet"]').focus();
    await expect(page.locator('.work__card.is-on')).toHaveAttribute('data-peek-for', 'business-sheet');
    // the drawing moves only while shown
    await expect(page.locator('.work__card:not(.is-on) [data-sk].is-live')).toHaveCount(0);
  });

  test('About: the photo loads, with its name as alt text', async ({ page }) => {
    await page.goto('./#about');
    const img = page.locator('#about img');
    await expect(img).toHaveAttribute('alt', 'Gaurang Ashava');
    await expect.poll(() => img.evaluate((i) => (i as HTMLImageElement).complete && (i as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
  });

  test('Contact: email, copy, and the profile links as given', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.goto('./#contact');
    await expect(page.locator('#contact a[href="mailto:gaurangashava@gmail.com"]')).toBeVisible();
    await page.locator('[data-copy]').click();
    await expect(page.locator('[data-copy-status]')).toHaveText(/copied/);
    await expect(page.locator('[data-copy] span')).toHaveText('Copied');
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('gaurangashava@gmail.com');
    await expect(page.locator(`#contact a[href="${RESUME}"]`)).toHaveAttribute('target', '_blank');
    await expect(page.locator('#contact a[href="https://www.linkedin.com/in/gaurang-ashava/"]')).toBeVisible();
    await expect(page.locator('#contact a[href="https://github.com/gaurangg123"]')).toBeVisible();
  });

  test('the sphere pauses while a panel covers it', async ({ page }) => {
    await page.goto('./');
    await expect(page.locator('[data-lattice]')).toHaveClass(/is-ready/);
    await page.locator('.tile[href="#skills"]').click();
    await page.waitForTimeout(200);
    const frame = () => page.locator('[data-lattice]').evaluate((c) => (c as HTMLCanvasElement).toDataURL());
    const a = await frame();
    await page.waitForTimeout(400);
    expect(await frame()).toBe(a);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(400);
    expect(await frame()).not.toBe(a);
  });
});

test.describe('addresses', () => {
  test('a panel\'s address opens it directly; closing it leaves a clean address', async ({ page }) => {
    for (const id of ['skills', 'resume-matching']) {
      await page.goto('./#' + id);
      await expect(page.locator('#' + id)).toHaveClass(/is-open/);
      await page.keyboard.press('Escape');
      await expect(openPanel(page)).toHaveCount(0);
      expect(new URL(page.url()).pathname + new URL(page.url()).hash).toBe('/');
    }
    await page.goto('./#nothing-here');
    await expect(openPanel(page)).toHaveCount(0);
  });

  test('old case-study, Work and Query addresses forward to the right place', async ({ page }) => {
    for (const slug of PROJECTS.slice(0, 5)) {
      await page.goto(`./work/${slug}/`);
      await expect(page).toHaveURL(new RegExp(`:\\d+/#${slug}$`));
      await expect(page.locator('#' + slug)).toHaveClass(/is-open/);
    }
    await page.goto('./work/');
    await expect(page).toHaveURL(/:\d+\/#work$/);
    await expect(page.locator('#work')).toHaveClass(/is-open/);
    await page.goto('./query-engineer/');
    await expect(page).toHaveURL(/:\d+\/$/);
    await expect(openPanel(page)).toHaveCount(0);
  });

  test('the old /portfoliowebiste/ address forwards to the same place at the root', async ({ page }) => {
    await page.goto('./portfoliowebiste/');
    await expect(page).toHaveURL(/:\d+\/$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Gaurang Ashava' })).toBeVisible();
    await page.goto('./portfoliowebiste/#contact');
    await expect(page).toHaveURL(/:\d+\/#contact$/);
    await expect(page.locator('#contact')).toHaveClass(/is-open/);
    // deeper old addresses go through the 404 page, then on to their new place
    await page.goto('./portfoliowebiste/work/knowledge-portal/');
    await expect(page).toHaveURL(/:\d+\/#knowledge-portal$/);
    await expect(page.locator('#knowledge-portal')).toHaveClass(/is-open/);
    await page.goto('./portfoliowebiste/query-engineer/');
    await expect(page).toHaveURL(/:\d+\/$/);
  });

  test('old homepage links point at their new panels', async ({ page }) => {
    const cases: Array<[string, string]> = [['#/trk-02', 'business-sheet'], ['#projects', 'work'], ['#expertise', 'skills'], ['#px-bug-detailer', 'bug-detailer'], ['#contact', 'contact'], ['#architecture', ''], ['#query', ''], ['#top', '']];
    for (const [old, now] of cases) {
      await page.goto('./' + old);
      expect(await hash(page), old).toBe(now ? '#' + now : '');
      if (now) await expect(page.locator('#' + now)).toHaveClass(/is-open/);
      else await expect(openPanel(page)).toHaveCount(0);
    }
  });

  test('a missing page shows the 404 with a way home', async ({ page }) => {
    const res = await page.goto('./does-not-exist/');
    expect(res!.status()).toBe(404);
    await expect(page.getByRole('heading', { level: 1, name: 'Page not found' })).toBeVisible();
    await page.getByRole('link', { name: 'Go to the homepage' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Gaurang Ashava' })).toBeVisible();
  });
});

test.describe('theme and motion', () => {
  test('the theme switch: light and dark, a smooth reveal that leaves nothing behind, remembered', async ({ page }) => {
    await page.goto('./');
    const html = page.locator('html');
    await expect(html).toHaveAttribute('data-theme', 'dark');
    const btn = page.locator('[data-theme-toggle]');
    await btn.click();
    await expect(html).toHaveAttribute('data-theme', 'light');
    await expect(btn).toHaveAttribute('aria-pressed', 'true');
    await expect(html).not.toHaveClass(/theme-switching|theme-fade/);
    await expect.poll(() => page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe('rgb(255, 255, 255)');
    expect(await page.evaluate(() => document.querySelector('meta[name="theme-color"]')!.getAttribute('content'))).toBe('#FFFFFF');
    await page.reload();
    await expect(html).toHaveAttribute('data-theme', 'light');
    await page.locator('[data-theme-toggle]').click();
    await expect(html).toHaveAttribute('data-theme', 'dark');
    await expect.poll(() => page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe('rgb(10, 10, 10)');
  });

  test('an old saved "pause motion" no longer stops motion', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('df-motion', 'off'));
    await page.goto('./');
    await expect(page.locator('html')).not.toHaveClass(/motion-off/);
    expect(await page.evaluate(() => localStorage.getItem('df-motion'))).toBeNull();
  });

  test('reduced motion: the sphere is a still frame and the drawings stay still', async ({ browser }) => {
    const ctx = await browser.newContext({ reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    await page.goto('./');
    await expect(page.locator('[data-lattice]')).toHaveClass(/is-ready/);
    await page.evaluate(() => document.fonts.ready);
    await page.waitForLoadState('networkidle');
    const frame = () => page.locator('[data-lattice]').evaluate((c) => (c as HTMLCanvasElement).toDataURL());
    const a = await frame();
    await page.waitForTimeout(600);
    expect(await frame()).toBe(a);
    await page.locator('.tile[href="#work"]').click();
    await page.locator('#work a[href="#knowledge-portal"]').click();
    await page.waitForTimeout(300);
    await expect(page.locator('[data-sk].is-live')).toHaveCount(0);
    await ctx.close();
  });
});

test.describe('without JavaScript', () => {
  test('tiles still open their panels, and the close link returns home', async ({ browser }) => {
    const ctx = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 1280, height: 800 } });
    const page = await ctx.newPage();
    await page.goto('./');
    await expect(page.locator('.panel:visible')).toHaveCount(0);
    await expect(page.locator('[data-theme-toggle]')).toBeHidden();
    await page.locator('.tile[href="#skills"]').click();
    await expect(page.locator('#skills')).toBeVisible();
    await page.locator('#skills [data-close]').click();
    await expect(page.locator('.panel:visible')).toHaveCount(0);
    await page.goto('./#knowledge-portal');
    await expect(page.locator('#knowledge-portal')).toBeVisible();
    await ctx.close();
  });
});
