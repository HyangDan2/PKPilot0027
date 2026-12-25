# THIRD_PARTY_NOTICES

HD2Lab AI Design Studio (PKPilot0027 R1.0 · R10 REV01) includes and depends on the open-source software below.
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

## Bundled font

| Font | Version / file | License | Source |
| --- | --- | --- | --- |
| Pretendard Variable | `src/assets/fonts/PretendardVariable.woff2` (2,057,688 B, weight 45–920, full Hangul + Latin) | **SIL Open Font License 1.1** (© 2021 Kil Hyung-jin, Reserved Font Name Pretendard) | https://github.com/orioncactus/pretendard — official release archive `web/variable/woff2/PretendardVariable.woff2`, redistributed unmodified, bundled locally (no CDN) |

- The full license text is in [`docs/licenses/OFL-1.1-Pretendard.txt`](docs/licenses/OFL-1.1-Pretendard.txt).
- Declared in `src/styles/fonts.css` as `font-family: "Pretendard Variable"`. The same family name is the first entry
  of the app CSS stack (`--sans`), the Fabric canvas/export stacks (`FONT_STACKS`), and the `document.fonts.load` gate.
- R10 REV01 removed the previous `@fontsource-variable/noto-sans-kr` bundle (and its license notice/`OFL-1.1-NotoSansKR.txt`)
  because its registered family name (`Noto Sans KR Variable`) did not match the CSS stack and the DOM fell back to a
  system bitmap Korean font.

## Bundled example artwork

- `src/examples/assets/{aurora-art,brew-art,buds-art}.jpg` — **self-created static sample images** generated for this
  repository with the HD2Lab local image tool (2026-12-26), cropped/resized to the example ratios. They are **not**
  live Gemini BYOK output, contain no third-party brands, people or watermarks, and carry no third-party notice
  obligation. Provenance, prompts and processing are recorded in [docs/EXAMPLE_ASSETS.md](docs/EXAMPLE_ASSETS.md).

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
