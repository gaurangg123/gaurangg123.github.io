# Visual QA report — DataForge 2.0

Rendered-page inspection of the production build, served the way GitHub Pages serves it.

**Method**

- Pages were opened in headless Chromium 1243 through Playwright 1.63.
- Screenshots were captured and inspected by eye, in both themes, at desktop, tablet and phone sizes.
- Every issue below was found in a screenshot, a measurement, a test or Lighthouse, then fixed and re-shot.

## What changed, visually

| Area | Before | Now |
| --- | --- | --- |
| Navigation | A horizontal bar across the top | A translucent rail fixed to the right edge, with a monogram, icon links with sliding names, a gliding ink on the current section, a reading-progress line, then Query the Engineer, the theme and the résumé. Phones get a floating button and a full-screen menu that opens as a circle from the button. |
| Opening | Name and tagline over the lattice | An editorial composition: a studio masthead line; the name in two staggered lines; *Engineering Intelligence.* and *Data & AI Engineer.* |
| Between sections | Stacked rectangles | Slanted bands; a tilted ribbon of tools under the opening. On desktop, short sections fill the screen, and soft fields of colour shift as the page is read. |
| About | Photo and text side by side | The portrait set off-grid with a plate and an ID card; *Now* and *Studied* facts; one panel with the path so far beside how I approach the work |
| Expertise | A tab list beside one stage | Four numbered plates in an even grid, each with its own animated illustration |
| Projects | An index beside one showcase | Three labelled groups: the featured project (its schematic beside its headline and buttons, the four facts beneath), an even 2×2 grid of the other company projects, and the lab. Each card leads with an animated line-drawn schematic and an outlined project number. On phones the grids become swipeable rows. |
| Experience | Track bars and cards | A compact timeline: big year marks on the left, a line with a node per role, the current role lit |
| Query the Engineer | A terminal section on the homepage | Its own page on one screen, laid out as a console: a one-line bar, the title, the transcript and a command line, with an instrument core beside it and a grid floor beneath; only the transcript scrolls. Plus an invitation section on the homepage. |

## Pass 1: composition, navigation and spacing

| # | Finding | Fix |
| --- | --- | --- |
| 1 | Content would run under a right-hand rail | `.container` keeps clear of `--rail-space`; a test checks every container against the rail |
| 2 | Query page: the brief column overflowed by 115px on phones (the topic row set its minimum width) | Columns sized `minmax(0, 1fr)` |
| 3 | The tilted ribbon caused 8–29px of horizontal scroll | The ribbon sits in a clipping wrapper |
| 4 | The portrait's running label sat inside the photo | Moved outside the frame |
| 5 | The lead project's illustration was letterboxed in a tall box, leaving empty bands | The illustration keeps its own proportions |
| 6 | Phones: Projects measured 6,304px and About 3,187px | The lead project stays whole and the rest scroll sideways (3,345px); the five approach steps scroll sideways (2,479px) |
| 7 | Case studies and the 404 page kept ~150px of space for the old top bar | Padding matches the new navigation |

## Pass 2: visual identity, animations and transitions

| # | Finding | Fix |
| --- | --- | --- |
| 8 | Light theme: rail, Query page, gallery and architecture | Checked; all on theme tokens. The Query page's network reads the theme colours |
| 9 | Page transitions and print rules still named the old top bar | Moved to the rail and the menu button |
| 10 | Motion | The lattice (pointer and cascades), plate illustrations, project schematics, the ribbon and the contact rings run only while visible, and stop under reduced motion |

## Pass 3: mobile, interaction and polish

| # | Finding | Fix |
| --- | --- | --- |
| 11 | 1024×768: the opening's index collided with the "Currently" line | The index stands at the lattice's foot only at 1280px and wider; below that it flows under the buttons |
| 12 | 1366×768: the scroll cue sat on the "Currently" line | Shown only where there is room |
| 13 | Phones: on the Query page the back-to-top button covered the send button | Hidden there, since the question box owns the bottom of the screen |
| 14 | Phones: the floating menu button covered a question scrolled into view | Questions scroll to clear it |
| 15 | Lighthouse (Query page): `role="log"` on a list, a send button without a name on phones, "See more" links | A `div` log; the button is labelled "Ask"; links say "Case study", "On the homepage", "Write" or "Open", with the item's name for screen readers |
| 16 | A question typed while an answer was still arriving was dropped | Queued |

## Owner review: changes after the first deployment

| # | Feedback | Change |
| --- | --- | --- |
| 17 | The running text on the left of the opening didn't look good | Removed |
| 18 | The index under the opening (enterprise applications · experiments · disciplines) didn't look good | Removed |
| 19 | "Read my resume" appeared twice; the audio channel wasn't wanted | Both removed from About (the résumé stays in the opening, the rail, the menu and Contact); the audio player, its script and file are gone |
| 20 | The path so far and how I approach the work didn't look good | One panel with two matching columns: a dated timeline, and five numbered stages |
| 21 | "In practice" opened a case study; Back then led somewhere else | The approach no longer links away. A case study's "Back to projects" now returns to the exact place on the homepage you left; opened directly, it goes to Projects. |
| 22 | Light theme: the drawings were hard to see | Firmer lines and white panels for the discipline and architecture drawings in the light theme |
| 23 | Projects felt hodgepodge: the lead project appeared without context; uneven gaps and offsets | Three labelled groups. The featured project is balanced. The other cards share one size, rows align and buttons line up. Disciplines are an even grid too. |
| 24 | Query the Engineer should be one page, with no page scrolling and no "Try asking" list | The page fits the screen on desktop and phones; only the conversation scrolls; the list is removed |
| 25 | Revalidate the whole site | Full-page review in both themes on desktop and phone. The thin line down the left margin and the label beside the portrait were also removed, for a cleaner edge. |

## Owner review: second round

| # | Feedback | Change |
| --- | --- | --- |
| 26 | The Query page's "Portfolio assistant · Local · answers from this portfolio, not an AI model" read as several headings and wrapped | One line in the console's bar: "Answers from this portfolio · no AI model". The homepage invitation's note says the same, on one line. |
| 27 | "How this works" was too detailed | Removed. A single footnote under the command line: "Enter to ask · ↑ for your last question · nothing you type is sent anywhere" |
| 28 | The Pause motion button on the opening didn't look good | Removed, with its script; an old saved pause is cleared, and reduced motion is still honoured |
| 29 | Gradient effects while scrolling, in both themes | Three soft fields of colour behind the page drift with the reading position and change mood with each section. This also fixed an old bug: the page colour on `<body>` had been painting over the background layers, so the faint grid now shows too. |
| 30 | The card illustrations looked AI-generated | Replaced by line-drawn schematics, one per project, built from what each project does (six capabilities around one portal; Excel to charts with a chatbot; a contract read into clauses, obligations and key details; requirements beside a profile, with a person deciding; SQL Server through E·T·V·L to Snowflake; and the two agents' inputs and outputs). They follow the theme and move gently only while on screen. The case studies use them as covers. |
| 31 | Sections didn't land as screens; at 1920 wide the last screen was cut off | On desktop, scrolling settles at section starts. Short sections fill the screen with their content centred. Contact and the footer share the last screen exactly, at every desktop size tested down to 1280×720. |
| 32 | Make Query the Engineer more futuristic, with a completely different UI | A console: a slim bar; a large title that shrinks once a conversation starts; numbered questions as command lines; answers as readout panels with corner marks and a scan as they arrive; a command line with a glowing edge when focused. On desktop, an instrument core turns beside it, faster while an answer is looked up, with a readout (status, the visitor's question count, source). A grid floor recedes beneath. Still one screen; only the transcript scrolls. |

## Owner review: third round (full-site check)

| # | Finding | Change |
| --- | --- | --- |
| 33 | The Architecture link landed with the stage details cut off at the bottom | The section now fits the screen at every stage, from 1920×1080 down to 1280×720. Spacing follows the screen's height, and a compact mode below 760px tall drops the stage subtitles and the small drawing. The detail area is as tall as the tallest stage, so switching stages never moves the page. |
| 34 | The page jumped by itself while scrolling | The scroll snapping added last round pulled the page back, for example to the opening a few wheel-notches down, or to a section's start from inside it. It is removed. A test wheel-scrolls and checks the page never moves on its own. |
| 35 | Arriving at a section from another page glided down the whole homepage | Smooth scrolling starts only once the page has loaded, so arrival is an instant jump; clicks within the page stay smooth |
| 36 | A thin violet line ran through the case-study explainers | A class-name clash: the Experience timeline's `.xp` line also drew on the case studies' `.xp` explainers. The timeline's rules are now scoped to its section. |
| 37 | Architecture: the streak along the track ran past the first stage, outside the frame | Clipped to the track |
| 38 | Short laptop screens: the opening, Education and the last screen were slightly taller than the screen | Height-aware sizes for the name, Education and the contact channels and footer; all fit at 1536×730 and 1366×657 |
| 39 | The theme change wasn't smooth | The new theme spreads in a circle from the button; elsewhere a short fade; instant under reduced motion |
| 40 | Query the Engineer: too much text and too wide; remove the suggestions; just Clear | No suggested or follow-up questions, no status line and no description. The bar holds the way back and Clear. Before the first question, the title, one line and the command line sit centred. Answers keep to 720px; on phones they use the full width. |

## Full-site audit: fourth round

| # | Finding | Change |
| --- | --- | --- |
| 41 | Case studies: the mission log kept "Repository and demo" lit when back at the top, and a short entry (The problem, Technologies) lit the next one when clicked | The current section is the last whose top has passed a third of the screen; above the first it's the first, at the end of the page the last; a clicked entry stays lit until the visitor scrolls by hand |
| 42 | Knowledge Portal: the line to the selected capability ran across its label | The selected card has a solid face under its tint, so the line stays behind it |
| 43 | The 404 page left a strip of page below the footer on large screens | The page stretches so the footer meets the bottom of the screen |
| 44 | Dark theme: the PDF and DOC badges in the Knowledge Portal preview failed contrast; the XLS badge in its walkthrough too | White type on the badges in both themes, and a deeper green for XLS |
| 45 | Keyboard: tabbing into a block that hadn't settled in yet focused content that was still invisible for a moment | A block shows at once when something inside it receives focus |
| 46 | Query: Ask with nothing typed did nothing | It returns to the box, with a small nudge |
| 47 | Without JavaScript, the opening's still image showed hard rectangular edges | Its edges fade out, on desktop and phones |

## Owner review: keep it simple, and better on phones

| # | Change |
| --- | --- |
| 48 | Section heads lose the giant outlined chapter numbers; the mono "02 // About" label stays |
| 49 | The background grid is gone; only the soft colour fields remain behind the page |
| 50 | The opening loses its "01 // Data · AI · …" line; on phones the status chips are hidden too, so it starts with the name |
| 51 | About loses the Now / Studied card, which repeated Experience and Education |
| 52 | Disciplines lose the outlined plate numbers, the D-0x codes and the bullet lists (they restated the paragraph above them); the illustration now spans the plate |
| 53 | Projects and case studies lose the M-0x / X-0x codes, which repeated the card numbers |
| 54 | The Query invitation loses its example questions, matching the Query page |
| 55 | Contact gives the address once: the duplicate Send an email / Download Resume buttons and the Email channel are gone (LinkedIn, GitHub and the résumé remain) |
| 56 | Query the Engineer on phones: a slim bar (back arrow, a turning ring beside "Query console", Clear, all clear of the menu button); the instrument core, smaller, above a centred title and the command line; once a conversation starts the core steps aside and the transcript fills the screen. The command line sits above the on-screen keyboard. |

Phone homepage: 17,800px → 16,800px.

## Scrollytelling: the data architecture

| # | Change |
| --- | --- |
| 57 | The architecture is now told by scrolling. Its seven stages' words scroll on the left; on the right a picture of the flow stays pinned: the stage list lights up to the stage being read, a line fills to it with a packet travelling along, and the stage's drawing takes the frame. The picture fits the screen from 1920×1080 down to 1280×720, and every stage, including the last, is read while it is pinned. |
| 58 | Phones: the picture becomes a slim bar pinned at the top (the seven stages as dots, the current stage's name), beside the menu button; the words scroll beneath. |
| 59 | Selecting a stage in the list scrolls to its words and moves focus there. Without JavaScript the stages read in turn with the list beside them; under reduced motion the picture changes without animating. |
| 60 | Simpler underneath: the click-through stepper, its script and styles, the old workflow styles and five unused drawings are gone; one component and one small script replace them. |

## Owner review: phones

| # | Finding | Change |
| --- | --- | --- |
| 61 | On a phone the scrollytelling wasn't noticeable | The pinned card on phones now carries the current stage's drawing as well as its number, name and the seven dots; the drawing changes and draws itself in as each stage is reached. The reading line sits just below the card, so the stage named is the one being read. |
| 62 | Project cards didn't fit an iPhone 17: scroll down, then swipe sideways | The sideways rows are gone everywhere: one card to a row on phones, two on tablets. Cards are short enough to be seen whole: the company cards keep "My part" and move the long result to the case study, the lab cards drop lines that repeated their group and summary, pictures are wider than tall, and on phones the two buttons have short names and share one line. Every card now fits the screen from iPhone SE (375×667, allowing for the browser's bars) to 1920×1080, including iPads and short laptops. |

## Automated layout checks (final run)

**9 / 9 viewports clean** (1920×1080 down to 360×800). The checks found no horizontal overflow, nothing past the edge (the intentional sideways rows excepted), no clipped controls, no broken images, no targets under 24px and no console errors. Details are in `qa/screenshots/layout-checks.json`.

## Screenshots

- `qa/screenshots/requested/`: the 17 views asked for, plus the project schematics (18) and the empty Query console (19). They cover:
  - desktop hero, right-side navigation, About, Expertise, Projects, Experience, Education, Architecture, Query promo, Contact and the Query page;
  - mobile homepage, mobile navigation, mobile Query page and mobile projects;
  - the light theme.
- `qa/screenshots/desktop/`, `tablet/`, `mobile/`: the hero at all nine sizes, every section at 1440×900, 1024×768 and 390×844, and the case-study head.
- Regenerate them with `node qa/capture-screenshots.js qa/screenshots --jpg`, after starting `node tools/serve.js 4173`.

## Known limitations

- **Live site:** the deployed site was not inspected visually here, because the host is unreachable from this environment.
- **Phone page length:** the homepage is about 17,900px tall on a phone. Every chapter is shown in full except where noted, and there are no empty bands.
