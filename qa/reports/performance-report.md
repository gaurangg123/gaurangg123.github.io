# Performance report — DataForge 3.0 (one-screen tiles)

## Lighthouse (measured)

**Setup**

- Lighthouse 12.8.2 in Chromium 1243 (Playwright's build), headless.
- Production build served locally at the root, gzipped like GitHub Pages.
- Mobile uses Lighthouse's default simulated throttling: slow 4G and 4× CPU. Desktop uses the desktop preset.

| Page | Form factor | Performance | Accessibility | Best Practices | SEO | FCP | LCP | TBT | CLS |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Homepage | Mobile | **100** | **100** | **100** | **100** | 1.1 s | 1.7 s | 25 ms | 0 |
| Homepage | Desktop | **100** | **100** | **100** | **100** | 0.3 s | 0.4 s | 0 ms | 0 |

The 404 page can't be measured: Lighthouse refuses pages that answer with status 404 (`ERRORED_DOCUMENT_REQUEST`). It is covered by the accessibility sweep instead.

## Page weight (homepage, transferred, gzipped)

| | Before (scrolling homepage) | Now (one screen) |
| --- | --- | --- |
| Total | 299 KB | **138 KB** |
| HTML | 24 KB | 13 KB (every panel included) |
| CSS | 29 KB | 7 KB |
| JavaScript | 17 KB | 11 KB |
| Fonts | 103 KB (three families) | 102 KB (Metropolis 600 and 700, Inter) |
| Images | 125 KB | 0 KB until About is opened (the photo loads lazily) |
| DOM elements | 2,059 | 1,299 |

## Animation cost

- **The sphere** draws only while it is on screen, not covered by a panel, and the tab is visible. Low-power devices and small screens get fewer nodes and 30 fps. Under reduced motion it is one still frame.
- **Answering the tiles** costs nothing measurable: beside the previous version, at 3× density, both ran at 60 fps, and at about 40–57 fps on a CPU slowed 4×. (A first version that dimmed the sphere by repainting the whole canvas fell to 27 fps there; it now dims each element as it is drawn.)
- **Sharpness.** The sphere draws at the screen's own pixel density, up to 3×, within about 4.2 million pixels.
  - **Before:** any device reporting 4 CPU cores or 4 GB of memory or fewer (many phones and laptops) got 1.25×, which looked pixelated on sharp screens.
  - **Measured after the change:**
    - 60 frames per second with no dropped frames, at 3× (phone) and 2× (laptop), in headless Chromium;
    - on a CPU slowed 4×, at most one start-up task of 55–74 ms and animation frames under 10 ms;
    - Lighthouse mobile scored 100 in three runs. One earlier run scored 88: a single long start-up task that didn't repeat.
  - **Start-up:** the canvas is no longer reallocated and redrawn when its size hasn't changed.
- **The project drawings** move only while shown (in the Work preview or a project panel) and when motion is allowed.
- **Panels** animate opacity and a short rise (`transform`) only; no layout properties are animated, and there is no `transition: all`.
