# Performance report — DataForge 3.0 (one-screen tiles)

## Lighthouse (measured)

**Setup**

- Lighthouse 12.8.2 in Chromium 1243 (Playwright's build), headless.
- Production build served locally under `/portfoliowebiste/`, gzipped like GitHub Pages.
- Mobile uses Lighthouse's default simulated throttling: slow 4G and 4× CPU. Desktop uses the desktop preset.

| Page | Form factor | Performance | Accessibility | Best Practices | SEO | FCP | LCP | TBT | CLS |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Homepage | Mobile | **100** | **100** | **100** | **100** | 1.1 s | 1.7 s | 40 ms | 0 |
| Homepage | Desktop | **100** | **100** | **100** | **100** | 0.3 s | 0.4 s | 0 ms | 0 |

The 404 page can't be measured: Lighthouse refuses pages that answer with status 404 (`ERRORED_DOCUMENT_REQUEST`). It is covered by the accessibility sweep instead.

## Page weight (homepage, transferred, gzipped)

| | Before (scrolling homepage) | Now (one screen) |
| --- | --- | --- |
| Total | 299 KB | **134 KB** |
| HTML | 24 KB | 13 KB (every panel included) |
| CSS | 29 KB | 7 KB |
| JavaScript | 17 KB | 11 KB |
| Fonts | 103 KB (three families) | 102 KB (Metropolis 600 and 700, Inter) |
| Images | 125 KB | 0 KB until About is opened (the photo loads lazily) |
| DOM elements | 2,059 | 1,299 |

## Animation cost

- **The sphere** draws only while it is on screen, not covered by a panel, and the tab is visible. Low-power devices and small screens get fewer nodes. Under reduced motion it is one still frame.
- **The project drawings** move only while shown (in the Work preview or a project panel) and when motion is allowed.
- **Panels** animate opacity and a short rise (`transform`) only; no layout properties are animated, and there is no `transition: all`.
