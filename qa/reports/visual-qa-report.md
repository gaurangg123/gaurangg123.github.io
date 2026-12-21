# Visual QA report — DataForge 3.0 (one-screen tiles)

Rendered-page inspection of the production build, served the way GitHub Pages serves it.

**Method**

- Pages were opened in headless Chromium 1243 through Playwright 1.63.
- Screenshots were captured and inspected by eye, in both themes, at desktop, tablet and phone sizes.
- Every issue below was found in a screenshot, a measurement or a test, then fixed and re-shot.

## What changed, and why

The owner's brief: the long scrolling page felt heavy, cluttered and "AI generated"; they wanted a minimal site where you click something and get a concise answer, on a white or near-black page, in plain language. They chose:

- **Layout:** one screen of tiles. The name, one plain line and the sphere sit beside six tiles (Work, About, Experience, Skills, Education, Contact); a tile opens a short panel.
- **Kept:** the 3D sphere. Removed: Query the Engineer, the case-study pages and walkthroughs, the architecture story, the navigation rail, the colour fields, the section numbering and the monospace labels.
- **Headings:** Metropolis. Text: Inter.
- **Interaction:** "peek on hover": pointing at a project in the Work list shows its drawing and one line.

**Colours:** near-black `#0A0A0A` or white, grey text for secondary lines, hairline borders, and one accent used only for focus and selection. The project drawings keep their own colour each.

**Plain language:** the tiles say "7 projects I've built", "Who I am", "Where I've worked", "What I work with", "Where I studied", "Get in touch". Project panels use "How it works", "My part" and "Result". The words come from the existing verified content; nothing new is claimed.

## Issues found and fixed

| Found | Fix |
| --- | --- |
| Tile lines wrapped to three lines on phones ("7 projects: 5 at work, 2 experiments") | Shorter lines ("7 projects I've built") |
| The sphere was drawn off-centre (it was laid out for the old full-width hero) and small in its new box | It now centres itself in its own box and fills more of it |
| A project's drawing took most of the first screen of its panel on desktops | A wider, shorter frame on tablets and desktops (the drawing stays centred); 16:9 on phones |
| The education years broke across lines ("2021 – / 2025") | Kept on one line |
| About read "Working across…" as a sentence fragment | Rewritten as a sentence from the same verified description |
| Portrait tablets left a large empty band above and below | Stacked like a phone, so the sphere fills the height between the name and the tiles |
| The name wrapped onto two lines at 1024px | Type sized to the column |
| Large screens (1920×1080) looked small | A wider frame and larger type from 1600px |
| On phones, the first project in the Work list looked selected (a leftover of the desktop preview) | The preview highlight shows only where there is a preview |
| Going Back from a project to Work left focus nowhere (the browser clears focus during the history step) | Focus is set just after the step, on the project just read |
| An old link pasted into an already-open homepage wasn't upgraded | Old links are upgraded whenever the address changes, not just on load |
| The social card (og.jpg) still showed the old uppercase, gradient style | Re-rendered in the home screen's look |
| html-validate: seven identical "More projects" landmarks, and unescaped `&` in some text | The pager is no longer a landmark; text from the data is escaped |

## Owner review: order, links, animation and tidier panels

| Asked | Done |
| --- | --- |
| Order: About, Experience, Work, Skills, Education, Contact | The tiles and the panels follow it |
| LinkedIn and Gmail beside the résumé, at the top | LinkedIn, Email and Résumé in the top bar. On desktops the email address shows in full; on tablets it reads "Email"; on phones all three are round icon buttons with names for screen readers |
| Cards that open with an animation | Opened from a tile, the panel's card grows out of the tile, and its content fades in once it has mostly grown; closing shrinks it back into the tile. None under reduced motion |
| Experience simpler and better organised | A timeline: dates in their own column, a line joining the roles with a filled dot for the current one, then the role, company, one line and the achievements. Wider panel on desktops |
| Every section, minimal and organised | Each panel opens with its title and one grey line saying what it holds. About drops the "path so far" list (Experience and Education already tell it) and keeps the intro, "How I work" and "What's next". Education shows the specialisation and CGPA as two small boxes, and certifications with a tick. Skills gets the wider panel |
| Open the site at gaurangg123.github.io | The site is built for the root address; the old `/portfoliowebiste/` address forwards. The repository rename makes it live there |

Found and fixed during this round: "Dec 2023 – Jan 2024" ran into the timeline dot (wider date column); the closing animation was cut short because Back fires two events (only the first now acts).

## Owner review: a blink when panels open, and the Work list

| Reported | Found | Fixed |
| --- | --- | --- |
| "A glitch: the 3D comes up for a millisecond and goes back" | Recorded frame by frame on a phone: just after a panel grew out of its tile (about half a second in), its card blinked fully transparent, showing the home screen and the sphere, then faded back in. The card's original CSS fade-in restarted when the grow animation's class was removed. | The class now stays until the panel closes, so the fade-in can't restart. A test samples every frame for most of a second and checks the card never drops below full opacity. |
| "In Work, At Tata Technologies, the project names and Experiments are all bold: confusing" | The group headings used the same type as the project names. | Section labels across the panels are now small grey capitals with a hairline and a count ("At Tata Technologies — 5 projects", "Experiments — 2 of my own"); each group's projects sit in one outlined box, separated by hairlines. "How I work", "What's next" and "Certifications" use the same label style. |

## Small changes, larger effect

The owner likes the site and asked for minute changes, in the same theme, that make more impact.

| Weak spot | Change |
| --- | --- |
| The sphere was decoration, unrelated to the tiles | It answers them: pointing at a tile turns the sphere to that tile's place and lights as many nodes as it holds, in the text colour, joined like a constellation |
| Tile lines repeated their titles ("Experience: Where I've worked") | They say what is inside: "3 roles since 2023", "5 at work, 2 of my own", "4 areas, data to AI", "B.Tech, 2 certifications" |
| Every panel was a dead end | Each section ends with a link to the next |
| Nothing stood out in the top bar | The résumé is the one filled button on the page |
| The project drawings were navy, the only place outside the black-and-white theme | Neutral greys; each drawing keeps its accent colour |
| "LEADERBOARD" touched the edge of its label; "Pune, India" left a stray dot at the end of a line on phones | A wider label; the place has its own line on phones |

## Automated layout checks (final run)

**96 / 96 screens clean**: the home screen and nine panels at 8 sizes in dark, plus the home screen and Work in light (1920×1080, 1440×900, 1366×768, 1024×768, 768×1024, 430×932, 402×874, 375×667). No sideways overflow, nothing past the right edge, no clipped text, no broken images, no targets under 24px, no console errors, and the home screen never scrolls. Details are in `qa/screenshots/layout-checks.json`.

## Screenshots

- `qa/screenshots/desktop/`, `tablet/`, `mobile/`: the home screen, Work, three projects (Knowledge Portal, Resume Matching, Bug Detailer), About, Experience, Skills, Education and Contact at each size; the home screen and Work also in the light theme.
- Regenerate them with `node qa/capture-screenshots.js qa/screenshots`, after starting `node tools/serve.js 4173`.

## Known limitations

- **Live site:** not inspected visually here, because the host is unreachable from this environment. **BLOCKED.**
- **Safari / iOS:** checked at iPhone sizes in Chromium only; no WebKit engine is available here. Nothing used is known to differ in Safari (CSS grid, `inert`, `dvh` units, view transitions with a fallback). **BLOCKED.**
- **Phones in landscape** (for example 844×390): the home screen is taller than the screen and scrolls; everything else works.
