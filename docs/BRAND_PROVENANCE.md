# HD2Lab 공용 테마 출처 (BRAND_PROVENANCE)

이 앱의 앱 크롬(헤더·토큰·파비콘·테마 토글·OG 카드)은 **기존 HD2Lab 서비스의 공용 자산을 읽기 전용으로 조회해 재사용**했습니다. 타 저장소는 수정하지 않았습니다.

## 1. 참조한 정본

| 항목 | 출처 | 커밋 / 버전 |
| --- | --- | --- |
| 디자인 토큰(Soft Iris / Navy & Lavender), `.mark` 기하 | `HyangDan2/HyangDan2.github.io` `style.css` (`:root`, `[data-theme="dark"]`, `.mark`) | `main` `6762dc4c007de9b465af5d1aadb943444843844f` (2026-12-23T20:47:00Z) |
| 공용 라이트/다크 스위치 CSS | `HyangDan2/HyangDan2.github.io` `assets/hd2-theme.css` | 위 `main` (`blob e0db36693af5ae6b1742b9007e2bc87c01ea80ca`) |
| 공용 라이트/다크 스위치 런타임(계약 참조) | `HyangDan2/HyangDan2.github.io` `assets/hd2-theme.js` | 위 `main` |
| 듀얼 스큐 파비콘 | `HyangDan2/HyangDan2.github.io` `assets/favicon.svg`·`favicon-32x32.png`·`favicon.ico` | 위 `main` |
| 테마 토큰 재선언 선례 | `HyangDan2/Research-Hub` `src/styles/tokens.css`·`index.html`·`public/assets/hd2lab/*` | `main` `e15c3148` (12-23) |

## 2. 복사한 파일 (바이트 동일, `public/assets/hd2lab/`)

| 파일 | SHA-256 | 비고 |
| --- | --- | --- |
| `favicon.svg` | `5bef6e8ebe6f54d1fb8b95db06bc67b7667bdc269784b33adc3404ecc02d7104` | 64×64 듀얼 스큐 심볼 (투명 배경에 `#FAFAFD` 라운드 사각 + `#8B6CE8` 스트로크) |
| `favicon-32x32.png` | `005a29feb2d4af1eaa277a92af5a15adb4fc9df7034fb77f91ece9684cc841b8` | |
| `favicon.ico` | `ba4eed12a6f728684a1fce20812529647c9d0c1a1bb405a481b8b9e2a714b375` | |
| `hd2-theme.css` | `72a689d2128cc2a800356acf2f4cecf777a4fac3f9a969bdc9bd28f267187f5e` | `index.html`에서 `<link>`로 로드 |
| `hd2-theme.js` | `4f7f3a107c3cc53cc17badde796cc6f894bd9ae5eb4c0c6c5a9d3e51317e6b7f` | 업스트림 참조 사본(런타임 미로드 — 아래 3절) |

## 3. 재사용 방식과 차이

- **토큰**: `src/styles/tokens.css`에 Web-HQ `style.css`의 `:root` / `[data-theme="dark"]` 값을 **동일하게 재선언**하고(출처 주석 포함), 레이아웃용 로컬 스케일 토큰만 추가했습니다. 색상·타이포 스택(`--sans`, `--mono`)은 출처와 같습니다.
- **`.mark` 로고**: 헤더 브랜드 락업은 인라인 SVG 없이 CSS `.mark`(듀얼 스큐, `transform: skewY(-23deg)`, `::after` 오프셋)만 사용합니다(`현재 적용`: 헤더용으로 15×19px로 축소).
- **테마 토글**: 업스트림 `hd2-theme.js` 런타임은 페이지 로드 시 `[data-hd2-theme-slot]`이 없으면 우하단에 플로팅 버튼을 자동 주입합니다. React 헤더 안에 슬롯을 미리 둘 수 없어, **동일 계약을 `src/components/ThemeSlideToggle.tsx`로 재구현**했습니다.
  - 같은 DOM 클래스(`hd2-theme-toggle hd2-theme-toggle--slide`, `.hd2-theme-thumb`, `.hd2-theme-ic`), 같은 `role="switch"`/`aria-checked`, 같은 아이콘 경로.
  - 같은 저장 키 `localStorage['hd2-theme']`(`'light'|'dark'`), 같은 `hd2-theme-change` CustomEvent, 같은 `<meta name="theme-color">` 동기화(`#0B1020` / `#FAFAFD`), 같은 `storage` 이벤트 교차 탭 동기화, 같은 한국어 `aria-label`(`다크 모드`).
  - 첫 페인트 전 테마 적용 스크립트도 Web-HQ와 같은 인라인 스크립트를 `index.html`에 두었습니다.
  - `hd2-theme.js`는 참조용으로만 보관하고 로드하지 않습니다(중복 플로팅 토글 방지).
- **타이틀·메타**: `<title>HD2Lab | AI Design Studio</title>`, `og:site_name=HD2Lab`, `og:title`/`twitter:title` 동일 형식, `og:image` 1200×630(`public/og-image.png`).
- **OG 카드**: HD2Lab Diary 규격(1200×630, Soft Iris 배경 + `.mark` + 기능 4항목)에 맞춰 `tools/og-template.html`을 HTML/CSS로 작성하고 Chromium으로 합성했습니다(`tools/make-og.mjs`). 생성형 AI 이미지는 사용하지 않았습니다.
- **앱 테마와 사용자 디자인 분리**: 앱 크롬(이 문서의 자산)과 캔버스 문서(`artboard.background`, 레이어 색)는 분리되어 있습니다. 다크 모드에서도 아트보드 색은 문서 값 그대로입니다.

## 4. 추가로 번들한 글꼴 (앱 테마 자산 아님)

- **Pretendard Variable** (SIL OFL 1.1, © 2021 Kil Hyung-jin, Reserved Font Name Pretendard) — `src/assets/fonts/PretendardVariable.woff2` (2,057,688 B, 전체 한글 음절 + 라틴 글리프, 굵기 45–920 가변). 공식 배포본의 `web/variable/woff2/PretendardVariable.woff2`를 변형 없이 로컬 번들했습니다. 라이선스 전문: `docs/licenses/OFL-1.1-Pretendard.txt`. CDN 의존 없음.
- 선언: `src/styles/fonts.css`의 `@font-face { font-family: "Pretendard Variable"; font-weight: 45 920; }` — 앱 CSS `--sans`, Fabric 캔버스 `FONT_STACKS`, PNG/PDF/SVG 내보내기, `document.fonts.load` 게이트가 **모두 같은 패밀리 이름**을 참조합니다. (R10 REV01에서 기존 `@fontsource-variable/noto-sans-kr` 번들 및 이름이 어긋나던 `"Noto Sans KR"` 폴백 선언을 제거했습니다.)
- 폰트 스택: `"Pretendard Variable", Pretendard, "Apple SD Gothic Neo", "Malgun Gothic", "Noto Sans KR", sans-serif`. Georgia/Arial/Noto Serif KR 같은 라틴·세리프 레이어에도 한글 폴백으로 `"Pretendard Variable"`을 바로 뒤에 둡니다(시스템 비트맵 글꼴 폴백 방지).
- 예시 디자인 아트의 출처·라이선스는 [docs/EXAMPLE_ASSETS.md](EXAMPLE_ASSETS.md) 참고.
