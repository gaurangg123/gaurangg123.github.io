# Functional test report — DataForge 3.0 (one-screen tiles)

The checks below ran on the production build. It was served at the root (the site's new address is `https://gaurangg123.github.io/`) by `tools/serve.js`, which mimics GitHub Pages: folder URLs serve `index.html`, a path without its trailing slash redirects, and missing paths get `404.html`.

**Browser:** Chromium 1243 via Playwright 1.63, in three projects:

- **desktop**: 1440×900
- **mobile**: Pixel 7 emulation, touch, 412px
- **responsive**: 13 sizes, from 1920×1080 down to 375×667 (iPhone SE) and 360×800

## Commands and results

| Command | Result |
| --- | --- |
| `npm run build` | **Pass** |
| `npm run lint` (ESLint 10) | **Pass**: no problems |
| `npm run typecheck` (TypeScript, strict `checkJs`) | **Pass** |
| `npm run validate:html` (html-validate) | **Pass**: the homepage, the 404 page and the eight redirect pages |
| `npm run test:unit` | **Pass**: 19 / 19 (content guardrails and theme contrast) |
| `npm run test:e2e` | **Pass**: 141 passed, 0 failed, 3 skipped by design |

The three skipped tests run only on the desktop project: two keyboard tests (Tab stays inside a panel; the skip link comes first), and the second half of the close test, a click outside the card, which isn't possible on a phone, where the panel fills the screen. The first half of that test (the close button) runs on the phone before the skip.

## What the tests cover

| Check | Result |
| --- | --- |
| The home screen fits one screen at all 13 sizes: name, line, sphere and all six tiles whole, no scrolling | **Pass** |
| The tiles are in the owner's order: About, Experience, Work, Skills, Education, Contact | **Pass** |
| Pointing at a tile lights as many nodes on the sphere as the tile holds (1, 3, 7, 4, 3, 3), checked by count and in the canvas's pixels; on phones, for a moment after a panel closes; then the sphere returns to normal | **Pass** |
| Each section's "Next" link leads from About to Contact; closing from any of them goes home in one step, to that section's tile | **Pass** |
| The sphere draws at the screen's full pixel density (checked at 1×, 2.6× and 3×, including a device reporting 4 cores, which used to get 1.25×) | **Pass** |
| The top bar links LinkedIn, email (mailto) and the résumé, each with a name even where only its icon shows on phones | **Pass** |
| Opened from a tile, the panel's card starts exactly on the tile's box and grows to full size; closing shrinks it back before it disappears | **Pass** |
| After growing, the card stays fully opaque on every frame: it never blinks out (showing the page and sphere behind) and back in | **Pass** |
| Work: the group labels ("At Tata Technologies · 5 projects", "Experiments · 2 of my own") are small grey capitals, clearly unlike the bold project names, and each group is its own outlined box | **Pass** |
| Each tile opens its panel as a modal dialog named by its heading; the address shows it | **Pass** |
| Escape, the close button, a click outside the card, and Back each close a panel; focus returns to the tile | **Pass** |
| Forward reopens a panel | **Pass** |
| Work → a project → "All work" → close: focus returns to the project just read, and closing goes home in one step | **Pass** |
| Every project panel: drawing, facts, and Previous / Next through all seven | **Pass** |
| While a panel is open the page behind is inert and doesn't scroll; the panel scrolls inside itself | **Pass** |
| Tab stays inside the open panel, with a visible focus ring | **Pass** (desktop) |
| Work: pointing at or focusing a project shows its drawing and one line; drawings move only while shown | **Pass** on devices that hover; the preview is hidden on phones |
| Every panel fits the screen at all 13 sizes, with nothing past the edges and the close button always reachable (44px) | **Pass** |
| About: the photo loads, with alt text | **Pass** |
| Contact: email link, Copy (checked against the clipboard), LinkedIn, GitHub and the résumé as given | **Pass** |
| The résumé link is the supplied Google Drive viewing URL, opened in a new tab, everywhere | **Pass** |
| A panel's address opens it directly; closing leaves a clean address; an unknown fragment shows the home screen | **Pass** |
| Old case-study addresses (`work/<slug>/`), `work/` and `query-engineer/` forward to the right place | **Pass** |
| The old `/portfoliowebiste/` address forwards to the root, keeping its fragment; deeper old addresses (`/portfoliowebiste/work/knowledge-portal/`) reach their panel | **Pass** (locally; on GitHub only once the repository is renamed) |
| Old homepage links (`#/trk-02`, `#projects`, `#expertise`, `#px-<slug>`, `#architecture`, `#query`, `#top`) open the right panel or the home screen | **Pass** |
| A missing page returns the 404 page (status 404) with a way home | **Pass** |
| Theme switch: light and dark, the circular reveal leaves nothing behind, the choice is remembered | **Pass** |
| The sphere pauses while a panel covers it, and resumes after | **Pass** |
| Reduced motion: the sphere is a still frame and the drawings stay still | **Pass** |
| Without JavaScript: tiles open their panels (CSS `:target`) and the close link returns home | **Pass** |
| Accessibility (axe, WCAG 2.2 AA tags): the home screen, each of the 13 panels and the 404 page, in both themes, on desktop and phone (60 runs) | **Pass**: no serious or critical violations |

## Content guardrails (unit tests)

- The résumé link is the supplied viewing URL, never a forced download, never embedded.
- Statuses are only the confirmed ones ("Live in production" for Resume Matching, "Completed" for Data Migration).
- No percentages (other than an experiment's made-up "10% off" input), impact metrics, UAT wording or production dates.
- Only Data Migration lists tools; company projects are drawings with no public code or demo, and say so.
- No contact form, video, audio or embedded frames; nothing is presented as a recording.
- The removed features stay removed: no Query the Engineer, case studies, walkthroughs or architecture section.
- The skill tool lists and the five workflow stage names are the approved ones.
- No `transition: all` in the stylesheet.

## Not verified here

- **The live site** on `gaurangg123.github.io`: the host can't be reached from this environment. Deployment is checked through the GitHub Pages workflow run and by confirming that `main` matches the tested build. **Status: BLOCKED.**
- **Safari / iOS:** no WebKit engine is available here; iPhone sizes were checked in Chromium. **Status: BLOCKED.**
