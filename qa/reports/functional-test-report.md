# Functional test report — DataForge 2.0

The checks below ran on the production build. It was served under `/portfoliowebiste/` by `tools/serve.js`, which mimics GitHub Pages: folder URLs serve `index.html`, a path without its trailing slash redirects, and missing paths get `404.html`.

**Browser:** Chromium 1243 via Playwright 1.63, in three projects:

- **desktop**: 1440×900
- **mobile**: Pixel 7 emulation, touch, 412px
- **responsive**: the nine QA viewports, from 1920×1080 down to 360×800

## Commands and results

| Command | Result |
| --- | --- |
| `npm run build` | **Pass**: 9 pages (with `query-engineer/`), the shared CSS and JS bundles, the Query page bundle, sitemap, robots |
| `npm run lint` (ESLint 10) | **Pass**: 0 problems |
| `npm run typecheck` (TypeScript 5.9, `strict`, `checkJs`) | **Pass**: 0 errors |
| `npm run validate:html` (html-validate 9) | **Pass**: 0 errors on all 8 HTML pages |
| `npm run test:unit` (`node:test`) | **Pass**: 22 / 22 |
| `npm run test:e2e` (Playwright and axe-core) | **Pass**: 175 passed, 0 failed, 8 skipped |

The eight skips are by design:

- The keyboard test and the rail-overlap test run on desktop only.
- The menu test and the phone Query layout test run on mobile only.
- The back/forward test uses the desktop rail.
- The screen-framing, wheel-scrolling and mission-log tests are for desktop screens.

## The requested checklist

| Check | Result | How it was tested |
| --- | --- | --- |
| Right-side navigation works | **Pass** | Rail links scroll to their sections; each name appears on hover and keyboard focus |
| Active section indicator updates | **Pass** | `aria-current="location"` moves to the section being read; the ink sits on that link to within 3px; the progress line fills |
| Navigation does not overlap content | **Pass** | Every `.container` on the page ends left of the rail; at all nine viewports, no element runs past the screen edge |
| Mobile navigation works | **Pass** | The floating button opens the full-screen menu; a link navigates and closes it; Escape closes it and returns focus; Tab stays inside |
| Logo returns to homepage top | **Pass** | The rail's mark (desktop) and the masthead (mobile) scroll to the top and take focus |
| No unnecessary `#top` fragment | **Pass** | The address has no fragment after the mark, Home, back-to-top or the footer link; no link on any page points at `#top`; an old `#top` address is cleaned on load |
| Query the Engineer opens a separate page | **Pass** | From the homepage invitation, the rail, the small-screen menu and the footer, each lands on `/query-engineer/` |
| Query page refresh works | **Pass** | Reloaded; still answers |
| Query page fits one screen | **Pass** | The page never scrolls at 1920×908, 1440×900, 1366×657, 1024×700, 390×844 or 360×640; only the conversation scrolls, and the command line stays on screen. There are no suggestion lists. |
| Query page direct URL works | **Pass** | `/query-engineer/` returns 200; `/query-engineer` redirects to it, as GitHub Pages does |
| Questions answer from the portfolio | **Pass** | Typed questions get grounded answers (Snowflake, Tata Technologies, contact); answers offer no follow-up suggestions |
| Question input works | **Pass** | A typed question gets an answer, the box clears, and ↑ recalls it. Questions asked while an answer is still arriving are queued, not dropped (a bug the test found). |
| Answers are grounded in portfolio content | **Pass** | Unit tests: every suggested question matches its topic; links come only from the data; nothing typed is echoed; unknown topics are declined ("Not in this portfolio"); no invented numbers |
| Project links work | **Pass** | An answer's case-study link opens that case study |
| Case studies work | **Pass** | All five load (200) with every section and next/previous links; direct URLs and section fragments work. "Back to projects" returns to the place on the homepage you came from, or to Projects when the case study was opened directly. |
| Resume downloads | **Pass (link only)** | Every résumé link is the supplied Google Drive *viewing* URL, opening in a new tab; never a forced download or an embed. Drive's sharing permissions were **not** tested, because Drive is unreachable from the test environment. |
| Theme toggle works | **Pass** | Switches, is remembered across reloads and pages, and passes axe in both themes, on the homepage and on the Query page |
| All social links work | **Pass (targets)** | GitHub, LinkedIn and email `href`s match the supplied profiles. The external sites themselves were not opened, because they are unreachable from here. |
| No broken images | **Pass** | Every rendered image loads with alt text; every referenced image returns 200. Project drawings are now inline SVG, so the homepage has one image, the portrait. |
| No uncaught browser errors | **Pass** | None on the homepage, the case studies, the Query page or the 404 page, across a full scroll |

## Full-site audit (every page, link and control)

| Check | Result | How it was tested |
| --- | --- | --- |
| Every link | **Pass** | All links on all 9 pages: every internal target returns 200, every `#section` exists on its page, and the only external links are GitHub, LinkedIn, email and the Drive résumé |
| Every button and disclosure | **Pass** | Each visible control on every page was clicked on desktop and on a phone; each did something, nothing raised an error, and no request failed |
| Walkthrough player | **Pass** | For all five projects, from the homepage and from the case study, on desktop and phone: play, pause, replay, step buttons, Escape, and focus returning to the button |
| Keyboard | **Pass** | Tabbing through every page: every stop is visible, on screen and outlined; focus never lands on content still fading in |
| Accessibility on every page | **Pass** | axe on all 8 pages in both themes, on desktop and phone (32 runs), plus the walkthrough player paused on a step |
| Text overlap and clipping | **Pass** | A scan of every page at 1920×908, 1440×900 and 390×844 for text over text, text cut off by its box, and controls under the navigation |
| Without JavaScript | **Pass** | The homepage, the Query page (its eight common questions answered) and the case studies are complete |
| Site files | **Pass** | Sitemap, robots, icons, social preview image and every file each page loads return 200 |

## Other checks

| Check | Result |
| --- | --- |
| Project cards fit the screen | **Pass**: no sideways scrolling in the gallery; every card fits the screen at iPhone SE, iPhone 17, iPhone 17 Pro Max, two Android sizes, two iPads, and five desktop and laptop sizes |
| Every page at phone and tablet sizes | **Pass**: no sideways scroll and nothing past the screen edge on any page at 402×874, 375×667, 768×1024, 820×1180 and 1180×820 |
| Architecture scrollytelling | **Pass**: arriving shows the first stage; scrolling the words moves the picture forwards and back; the current stage, its drawing and its name follow; the picture stays fully on screen while each stage is read, at six desktop sizes; a stage in the list jumps to its words and focuses them; on phones the pinned bar follows; without JavaScript every stage reads in turn |
| Kept simple | **Pass**: no decorative chapter or plate numbers, no project codes, no repeated facts in About, no example questions in the invitation; Contact gives the address once with three channels |
| Query on phones | **Pass**: the core above a centred title and the command line; Clear clear of the menu button; the core steps aside once a conversation starts; the command line stays on screen and the page never scrolls |
| Pause motion removed | **Pass**: there is no Pause motion button; an old saved pause is cleared and no longer stops motion |
| Colour while scrolling | **Pass**: in both themes the colour layer is visible (nothing paints over it), follows the reading position, and takes the mood of the section on screen |
| Sections as screens | **Pass**: no scroll snapping; Education, Architecture (every stage) and the Query invitation fit the screen exactly, and Contact and the footer share the last one, at 1920×1080, 1920×908, 1536×730, 1440×900, 1366×657 and 1280×720 |
| Project schematics | **Pass**: seven drawings, one per project, with no project images left on the cards; they take the theme; they move only while on screen, and stay still under reduced motion; the case studies use them as covers |
| Query console | **Pass**: no suggested questions, no follow-up suggestions, no status line and no "How this works" note; the bar keeps the way back and Clear; the title shrinks once a conversation starts and returns after Clear; on desktop the core is shown and the readout counts questions |
| Homepage invitation note | **Pass**: one line, "Answers from this portfolio · no AI model" |
| Wheel scrolling | **Pass**: at 1920×908 the page never moves by itself after scrolling stops (the earlier snapping pulled it back to the opening or a section start) |
| Arriving at a section | **Pass**: from a case study, the footer's Architecture link lands the section at the top at once (it used to glide down the whole homepage) |
| Theme switch | **Pass**: a circular reveal from the button; switching back and forth leaves no transition state behind |
| Case-study explainers | **Pass**: no stray vertical line (the Experience timeline's line was leaking into them through a shared class name) |
| Project filters | **Pass**: the gallery narrows to a category; the lab row hides when no experiment matches; the count is announced |
| Gallery composition | **Pass**: three labelled groups (Featured project, More from Tata Technologies, The lab); the featured project shows all four facts; projects are numbered 01–07; the four company cards share one width, rows line up, and their buttons sit on one line; the rest scroll sideways on phones |
| Disciplines | **Pass**: four plates in an even grid, with exactly the approved tool lists |
| About | **Pass**: the path so far beside how I approach the work in one panel, with the five agreed lines; no links lead away from it; no résumé button or audio player |
| Opening | **Pass**: no running side text and no index |
| Architecture | **Pass**: seven stages; select by click and keyboard; the agreed description |
| Without JavaScript | **Pass**: the Query page shows pre-rendered answers to the eight suggested questions |
| Old links | **Pass**: `#/trk-0N` opens its case study; `#terminal` opens Query the Engineer |
| Walkthrough | **Pass**: opens and closes; nothing plays audio, and there is no audio player on the page |
| Reduced motion | **Pass**: nothing is held back; the lattice is a still frame |

## Not verified here

- **The live site** on `gaurangg123.github.io`: the host doesn't resolve from this environment, directly or through a fetch agent. Deployment was checked through the GitHub Pages workflow run and by confirming that `main` matches the tested build.
