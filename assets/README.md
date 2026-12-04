# DataForge visual assets

Original artwork made for **DataForge — Engineering Intelligence**, the portfolio of Gaurang Ashava.

- Every image here is drawn in code: SVG, or the hero's canvas renderer.
- Rasters are rendered locally by `tools/render-assets.js` in headless Chromium, using the site's own fonts.
- Nothing is stock photography, nothing is hotlinked, and nothing is AI-generated.
- The project images are **illustrations with sample content, not screenshots** of the real applications.

The website now uses only `hero/lattice-square.webp` (the sphere without JavaScript), `icons/`, `og.jpg` and the fonts and profile photo. The other folders are the artwork package from earlier versions of the site, kept so it stays complete and reproducible. `deliverables/dataforge-assets.zip` is a convenience package of the artwork, and the site never reads it.

## Folders

| Folder | Files | Used for |
| --- | --- | --- |
| `hero/` | `lattice-poster.webp` (1600×1000), `lattice-square.webp` (1200×1200) | Still frames of the 3D sphere (same seed and code as the live canvas). The square one stands in for the sphere without JavaScript. |
| `data-engineering/` | `pipeline.svg`, `pipeline.webp` | Domain motif: sources → pipes → transform → data-centre rack. |
| `ai-ml/` | `neural.svg`, `neural.webp` | Domain motif: a layered network emitting tokens. |
| `automation/` | `workflow.svg`, `workflow.webp` | Domain motif: trigger → agent → decision → act / notify. |
| `analytics/` | `chart.svg`, `chart.webp` | Domain motif: FY bars, a trend line and a comparison marker (shape only, no values). |
| `projects/` | `<slug>.svg`, `<slug>-1600.webp`, `<slug>-800.webp` ×7 | Covers for Knowledge Portal, Business Sheet, Contract Intelligence, Resume Matching, Data Migration, Bug Detailer and Web App Builder. (The site shows the animated drawings in `src/components/schematics.js` instead.) |
| `diagrams/` | `reference-architecture.svg`, `.webp` | The seven-stage reference architecture (sources → BI). |
| `backgrounds/` | `grid.svg`, `glow.svg` | The engineering grid tile and the page's lighting. |
| `icons/` | `favicon.svg`, `favicon-32.png`, `apple-touch-icon.png`, `logomark.svg` | The DataForge mark: a forged hexagon with a small network inside. |
| `og.jpg` | 1200×630 | Social preview card (Open Graph and X/Twitter), in the home screen's look. |

Other folders are not part of the artwork package:

| Folder | Contents |
| --- | --- |
| `profile/` | Portrait photograph |
| `fonts/` | Metropolis (public domain), used for headings; Inter (SIL OFL 1.1), used for text; Space Grotesk and JetBrains Mono (SIL OFL 1.1), used only by the artwork renderer |
| `css/`, `js/` | Generated bundles |

## Regenerating

```bash
npm install          # Playwright is a dev dependency
npm run build        # the hero stills render from the built script bundle
npm run assets       # tools/render-assets.js, then tools/package-assets.js
```

ImageMagick's `convert` encodes the WebP files.

- **Covers:** edit `tools/art/covers.js`.
- **Diagrams and backgrounds:** edit `tools/art/diagrams.js`.
- **Motifs:** edit `tools/art/motifs.js` (the reference architecture's data is `tools/art/architecture.js`).
- **Logomark:** edit `src/components/icons.js`.

## Licences

| Item | Licence |
| --- | --- |
| Artwork in this folder | © Gaurang Ashava, made for this portfolio |
| Icon strokes | Drawn in the style of [Lucide](https://lucide.dev) (ISC licence) |
| Fonts | [Metropolis](https://github.com/chrismsimpson/Metropolis): public domain (The Unlicense). SIL Open Font License 1.1: [Inter](https://github.com/rsms/inter), [Space Grotesk](https://github.com/floriankarsten/space-grotesk), [JetBrains Mono](https://github.com/JetBrains/JetBrainsMono) |
