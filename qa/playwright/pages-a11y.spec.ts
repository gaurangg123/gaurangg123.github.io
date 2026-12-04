// Every screen, in both themes: the home screen, the home screen with each panel open,
// and the 404 page. No serious accessibility violations (axe), no sideways scroll, and
// no console errors.
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const SCREENS = ['./', './#work', './#knowledge-portal', './#business-sheet', './#contract-intelligence', './#resume-matching', './#data-migration',
  './#bug-detailer', './#web-app-builder', './#about', './#experience', './#skills', './#education', './#contact', './nope/'];

for (const theme of ['dark', 'light']) {
  for (const path of SCREENS) {
    test(`${path} (${theme}): accessible, no sideways scroll, no errors`, async ({ page }) => {
      const errors: string[] = [];
      page.on('pageerror', (e) => errors.push(e.message));
      page.on('console', (m) => { if (m.type() === 'error' && !/404 \(Not Found\)/.test(m.text())) errors.push(m.text()); });
      await page.addInitScript((t) => localStorage.setItem('df-theme', t), theme);
      await page.goto(path);
      await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
      if (path.includes('#')) await expect(page.locator('.panel.is-open')).toHaveCount(1);
      await page.waitForTimeout(450);   // let the panel finish fading in
      const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
      const serious = r.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
      expect(serious.map((v) => `${v.id}: ${v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(', ')}`)).toEqual([]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
      expect(errors).toEqual([]);
    });
  }
}
