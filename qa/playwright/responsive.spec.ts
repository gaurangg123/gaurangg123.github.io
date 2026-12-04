// Responsive checks from a small phone to a large desktop: the home screen fits without
// scrolling, and every panel fits the screen with nothing past its edges.
import { test, expect } from '@playwright/test';

const VIEWPORTS: Array<[string, number, number]> = [
  ['desktop-1920', 1920, 1080], ['desktop-1440', 1440, 900], ['desktop-1366', 1366, 768], ['laptop-1280', 1280, 720],
  ['tablet-1180', 1180, 820], ['tablet-1024', 1024, 768], ['tablet-820', 820, 1180], ['tablet-768', 768, 1024],
  ['phone-430', 430, 932], ['phone-402', 402, 874], ['phone-390', 390, 844], ['phone-375', 375, 667], ['phone-360', 360, 800],
];
const PANELS = ['work', 'knowledge-portal', 'bug-detailer', 'about', 'experience', 'skills', 'education', 'contact'];

/** elements that stick out past the left or right edge of the screen */
const pastEdge = () => {
  const vw = document.documentElement.clientWidth;
  const off: string[] = [];
  document.querySelectorAll('body *').forEach((el) => {
    const s = getComputedStyle(el);
    if (s.display === 'none' || s.visibility === 'hidden' || el.closest('svg, .visually-hidden, .skip, .panel:not(.is-open)')) return;
    const r = el.getBoundingClientRect();
    if (r.width && (r.right > vw + 1 || r.left < -1)) off.push(`${el.tagName.toLowerCase()}.${String((el as HTMLElement).className).split(' ')[0]} ${Math.round(r.left)}–${Math.round(r.right)}`);
  });
  return { scroll: document.documentElement.scrollWidth - vw, off: off.slice(0, 5) };
};

for (const [name, width, height] of VIEWPORTS) {
  test.describe(name, () => {
    test.use({ viewport: { width, height } });

    test('the home screen fits: no scrolling, every tile whole on screen', async ({ page }) => {
      await page.goto('./');
      await page.evaluate(() => document.fonts.ready);
      expect(await page.evaluate(() => document.documentElement.scrollHeight - innerHeight), 'no vertical scroll').toBeLessThanOrEqual(0);
      const res = await page.evaluate(pastEdge);
      expect(res.scroll).toBeLessThanOrEqual(0);
      expect(res.off).toEqual([]);
      await expect(page.locator('.intro__name')).toBeInViewport({ ratio: 1 });
      await expect(page.locator('.intro__line')).toBeInViewport({ ratio: 1 });
      for (const tile of await page.locator('.tile').all()) {
        await expect(tile).toBeInViewport({ ratio: 1 });
        expect((await tile.boundingBox())!.height).toBeGreaterThanOrEqual(44);
      }
      // the sphere has room to show
      const art = (await page.locator('.home__art').boundingBox())!;
      expect(Math.min(art.width, art.height)).toBeGreaterThanOrEqual(90);
    });

    test('every panel fits the screen, scrolls inside itself, and has a reachable close button', async ({ page }) => {
      for (const id of PANELS) {
        await page.goto('./#' + id);
        const box = page.locator(`#${id} .panel__box`);
        await expect(box).toBeVisible();
        // measure once the opening animation has finished
        await box.evaluate((el) => Promise.all(el.getAnimations().map((x) => x.finished)));
        const b = (await box.boundingBox())!;
        expect(b.x, `${id} left`).toBeGreaterThanOrEqual(0);
        expect(b.y, `${id} top`).toBeGreaterThanOrEqual(0);
        expect(b.x + b.width, `${id} right`).toBeLessThanOrEqual(width + 0.5);
        expect(b.y + b.height, `${id} bottom`).toBeLessThanOrEqual(height + 0.5);
        if (width < 640) expect(b.width, `${id}: a full-width sheet on phones`).toBeGreaterThanOrEqual(width - 0.5);
        const res = await page.evaluate(pastEdge);
        expect(res.scroll, id).toBeLessThanOrEqual(0);
        expect(res.off, id).toEqual([]);
        const close = page.locator(`#${id} [data-close]`);
        await expect(close).toBeInViewport({ ratio: 1 });
        expect((await close.boundingBox())!.height).toBeGreaterThanOrEqual(44);
        // the close button stays put while the panel scrolls
        await box.evaluate((el) => { el.scrollTop = el.scrollHeight; });
        await expect(close).toBeInViewport({ ratio: 1 });
      }
    });
  });
}
