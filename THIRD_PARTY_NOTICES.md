# THIRD_PARTY_NOTICES

HD2Lab AI Design Studio (PKPilot0027 R1.0–R3.0 · REV04) includes and depends on the open-source software below.
All trademarks, copyrights and licenses remain with their respective owners.

## Runtime dependencies

| Package | Version | License | Project |
| --- | --- | --- | --- |
| react | 19.3.1 | MIT | https://github.com/react/react |
| react-dom | 19.3.1 | MIT | https://github.com/react/react |
| fabric | 7.4.0 | MIT | https://github.com/fabricjs/fabric.js (© Juriy Zaytsev & contributors) |
| zod | 4.6.7 | MIT | https://github.com/colinhacks/zod (© Colin McDonnell) |
| idb | 8.0.4 | ISC | https://github.com/jakearchibald/idb (© Jake Archibald) |
| jspdf | 4.2.1 | MIT | https://github.com/parallax/jsPDF |

- **jspdf** pulls in these transitive packages (some appear as separate chunks in `dist/`):
  `@babel/runtime` 7.x (MIT), `fflate` 0.8 (MIT), `fast-png` 6.x (MIT), `html2canvas` 1.4.1 (MIT),
  `dompurify` 3.5.2 (MPL-2.0 OR Apache-2.0), `canvg` 3.0.11 (MIT), `core-js` 3.x (MIT).
  License texts are available from each package distribution.

## Bundled fonts (SIL Open Font License 1.1)

All families are bundled locally as woff2 under `src/assets/fonts/` (no CDN) and declared in `src/styles/fonts.css`.

| Font | File(s) | Weight | License · full text | Source |
| --- | --- | --- | --- | --- |
| Pretendard Variable | `PretendardVariable.woff2` (2,057,688 B, unmodified full glyph set) | 45–920 | **SIL OFL 1.1** (© 2021 Kil Hyung-jin, Reserved Font Name Pretendard) · `docs/licenses/OFL-1.1-Pretendard.txt` | https://github.com/orioncactus/pretendard — official release `web/variable/woff2/` |
| Noto Serif KR | `NotoSerifKR-Variable.woff2` (1,809,952 B) | 200–900 | **SIL OFL 1.1** (© 2012 Google Inc.) · `docs/licenses/OFL-1.1-NotoSerifKR.txt` | https://github.com/google/fonts `ofl/notoserifkr` — subset (all modern Hangul syllables U+AC00–D7A3 + Latin + punctuation) via `pyftsubset` to woff2 |
| Gowun Batang | `GowunBatang-Regular.woff2`, `GowunBatang-Bold.woff2` (477,016 B / 433,488 B) | 400 / 700 | **SIL OFL 1.1** (© 2021 The Gowun Batang Project Authors) · `docs/licenses/OFL-1.1-GowunBatang.txt` | https://github.com/google/fonts `ofl/gowunbatang` — subset to woff2 |
| Black Han Sans | `BlackHanSans-Regular.woff2` (89,848 B) | single weight, declared 100–900 | **SIL OFL 1.1** (© 2015 The Black Han Sans Project Authors) · `docs/licenses/OFL-1.1-BlackHanSans.txt` | https://github.com/google/fonts `ofl/blackhansans` — subset to woff2 |
| Nanum Pen Script | `NanumPenScript-Regular.woff2` (459,704 B) | single weight, declared 100–900 | **SIL OFL 1.1** (© 2010 NHN Corporation) · `docs/licenses/OFL-1.1-NanumPenScript.txt` | https://github.com/google/fonts `ofl/nanumpenscript` — subset to woff2 |
| Playfair Display | `PlayfairDisplay-Variable.woff2` (50,100 B) | 400–900 (Latin) | **SIL OFL 1.1** (© 2017 The Playfair Display Project Authors) · `docs/licenses/OFL-1.1-PlayfairDisplay.txt` | https://github.com/google/fonts `ofl/playfairdisplay` — Latin subset to woff2 |
| Bebas Neue | `BebasNeue-Regular.woff2` (7,852 B) | single weight, declared 100–900 (Latin) | **SIL OFL 1.1** (© 2010 Dharma Type) · `docs/licenses/OFL-1.1-BebasNeue.txt` | https://github.com/google/fonts `ofl/bebasneue` — Latin subset to woff2 |
| Space Grotesk | `SpaceGrotesk-Variable.woff2` (26,436 B) | 300–700 (Latin) | **SIL OFL 1.1** (© 2020 The Space Grotesk Project Authors) · `docs/licenses/OFL-1.1-SpaceGrotesk.txt` | https://github.com/google/fonts `ofl/spacegrotesk` — Latin subset to woff2 |

- The declared `font-family` names are the exact names the app CSS, `FONT_STACKS`, the Fabric canvas, PNG/PDF/SVG export and the
  `document.fonts.load` gate reference. Subsetting was done with `fontTools.pyftsubset` (unicode ranges + `--flavor=woff2`); no outlines were altered.
- R10 REV01 removed the previous `@fontsource-variable/noto-sans-kr` bundle (and its `OFL-1.1-NotoSansKR.txt`) because its registered
  family name did not match the CSS stack and the DOM fell back to a system bitmap Korean font.


### REV04 font catalog expansion — 60 bundled families (27 Korean-capable + 33 Latin)

REV04 generalises the font catalog to a data registry (`src/fonts/catalog.json`) and bundles **52 additional
SIL OFL 1.1 families** from [google/fonts](https://github.com/google/fonts) (`ofl/<slug>/`): 22 new Korean-capable
families and 30 Latin-only families, each subset with `fontTools.pyftsubset` (full modern Hangul U+AC00–D7A3 +
Latin + punctuation for Korean families; Latin + punctuation for Latin families) and saved as woff2 under
`src/assets/fonts/`. All are declared as `@font-face` with `font-display: swap` and load lazily. Full licence file,
source URL, weights, byte size and SHA-256 for every family: [docs/FONT_CATALOG.md](docs/FONT_CATALOG.md).
Licence texts: `docs/licenses/OFL-1.1-*.txt` (60 files). No outlines were modified; the families are unmodified
subsets of the official releases.

## Bundled template artwork (self-created)

- `public/templates/art/*.jpg` — **73 self-made plates**: 21 static sample photos (R1.0), 12 R1.1–R3.0 editorial graphics and 40 REV04 geometric/pattern/texture/badge/frame plates (`gen-*.jpg`, drawn by `tools/assets/gen-rev04-assets.mjs`). 18 were generated for this repository
  with the HD2Lab local image tool on 2026-12-26 and cropped/resized to the exact template ratio; 3 (`aurora.jpg`, `brew.jpg`, `buds.jpg`)
  are the self-created REV01 samples re-encoded at the same ratio. They are **not** live Gemini BYOK output, contain no third-party brands,
  real people or watermarks, and carry no third-party notice obligation. Per-file origin, prompt summary, size and SHA-256:
  [docs/EXAMPLE_ASSETS.md](docs/EXAMPLE_ASSETS.md).
- `public/templates/thumbs/*.webp` — 24 compressed gallery thumbnails (856 KB) rendered from the same template documents with the app's own
  Fabric exporter (`tools/thumbs/render.mjs`).
- `src/examples/assets/{aurora-art,brew-art,buds-art}.jpg` — the REV01 sample sources, kept only as static fixtures for the Playwright
  transport mock (`tests/e2e/geminiMock.ts`); they are not imported by app code and are not shipped in `dist/`.

## HD2Lab shared brand assets

The app chrome reuses assets from the owner's own repository `HyangDan2/HyangDan2.github.io`
(`main` `6762dc4c007de9b465af5d1aadb943444843844f`): `assets/hd2-theme.css`, `assets/hd2-theme.js`,
`assets/favicon.svg`, `assets/favicon-32x32.png`, `assets/favicon.ico`, and the Soft Iris / Navy & Lavender
tokens and `.mark` geometry from `style.css`. See [docs/BRAND_PROVENANCE.md](docs/BRAND_PROVENANCE.md).

## Development / test dependencies (not shipped in `dist/`)

| Package | Version | License | Project |
| --- | --- | --- | --- |
| vite | 8.4.5 | MIT | https://github.com/vitejs/vite |
| @vitejs/plugin-react | 6.4.0 | MIT | https://github.com/vitejs/vite-plugin-react |
| typescript | 5.9.3 | Apache-2.0 | https://github.com/microsoft/TypeScript |
| vitest | 5.1.2 | MIT | https://github.com/vitest-dev/vitest |
| jsdom | 31.3.0 | MIT | https://github.com/jsdom/jsdom |
| fake-indexeddb | 6.2.9 | Apache-2.0 | https://github.com/dumbmatter/fakeIndexedDB |
| @playwright/test | 1.65.1 | Apache-2.0 | https://github.com/microsoft/playwright |
| @types/node, @types/react, @types/react-dom | — | MIT | https://github.com/DefinitelyTyped/DefinitelyTyped |

## License of this repository

No license file is included; the code in this repository belongs to its owner (`HyangDan2`). Third-party
components listed above remain under their own licenses.
