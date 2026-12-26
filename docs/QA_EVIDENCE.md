# QA 증거 기록 — PKPilot0027 #5 REV06 (DEMO 이후 제품 고도화 · 콘텐츠 라이브러리 · AI 엔진 · UX 마감)

> 이 문서의 **맨 앞부분이 REV06 최종 기록**입니다. REV05·REV04·REV02·R1.1–R3.0 기록은 아래에 이력으로 보존되어 있습니다.

## REV06 — 메타

- 근거: `HyangDan2/PKPilot0027#5` 코멘트 `issuecomment-8092367490` (REV06 — DEMO 이후 제품 고도화) · `handoffs/🚀-pkpilot0027-5-rev06-제품-고도화/plan.md`
- 브랜치: `feat/rev06-product-advancement` (base `main` `b674593bcaf360251656fed01aec27ef4d688675`) · **Draft PR (`DO NOT MERGE`, PR 번호는 최종 보고 참조)** — `main`·GitHub Pages·Releases·`.github/workflows/` 미변경
- 커밋 작성자: `HD2` (저장소 git config) · 마일스톤 커밋 `feat(rev06-p1)` → `feat(rev06-p2)` → `feat(rev06-p3)`
- 앱 버전: `1.6.0-rev06.advance` (정직한 사전 릴리스 표기, GA 승인 아님)
- 실행일: 2026-12-26 (KST) · 증거 폴더 `/workspace/work/pk27-rev06-evidence/`
- 환경: Node v22.16.0 · Vite 8.4.5 · TypeScript 5.9.3 · Vitest 5.1.2 · Playwright 1.65.1 (Chromium 1259 헤드리스)

## REV06 — 명령 결과

| 항목 | 명령 | 결과 |
| --- | --- | --- |
| TypeScript | `npm run typecheck` | **PASS** (오류 0) — `logs/typecheck.log` |
| 단위 테스트 | `npm run test` | **PASS — 17 files / 127 tests** (REV05 13 files/109 → +4 files, +18 tests) — `logs/unit-rev06.log` |
| 프로덕션 빌드 | `npm run build` | **PASS** (2.39s) — `logs/build-final.log`. 라이브러리 174.94 kB(gzip 34.26 kB)·rev06 19.51 kB·presentation 45.60 kB는 지연 청크. 메인 1,464.59 kB(gzip 442.56 kB)는 기존 대형 청크 경고 유지 |
| E2E (Playwright) | `npx playwright test` 3개 최종 청크(단일 워커, `webServer: vite preview` 4179) | **PASS — 17 files / 46 tests** (데스크톱 43 + 모바일 3) — `logs/e2e-final-part1.log`(34) · `e2e-final-part2.log`(9) · `e2e-final-part3-mobile.log`(3) |
| 신규 REV06 E2E | `tests/e2e/u17-rev06-advance.spec.ts` | **PASS — 6 tests** (홈 145종·시리즈 묶음·히어로 매트, 프레젠테이션 5페이지 덱 편집, 에셋 라이브러리 314종 검색·추가·교체, 모바일 시트 위 0px 재배치, AURORA 대비·레이아웃 진단, AI 캠페인 호출 15→3 절감) |
| 신규 단위 테스트 | `libraryCatalog`(4) · `campaignBenchmark`(1) · `campaignEngine`(5) · `layoutReview`(5) + `fontCatalog`/`templateLibrary`/`ai`/`r11R30PiiGuard` 갱신 | **PASS** — 포함 127 |
| 템플릿 렌더 | `node tools/thumbs/render.mjs --mode thumbs --ids <REV06 21종>` + `--mode full` | **PASS** — 썸네일 145장(신규 21장) + 2000px PNG 21장(`templates/t01..t21-*.png`) → `contact-sheet-rev06-templates.jpg` · `docs/template-contact-sheet-rev06.jpg` |
| 에셋 렌더 | `node tools/assets/gen-rev06-library.mjs` | **PASS** — 신규 240종(WebP 1200² 128 + 투명 PNG 800² 112) + 320px 썸네일 240장 → `contact-sheet-rev06-library.jpg`, `library-review/*.jpg`, `library-samples/` |
| PII grep 감사 | 18개 패턴 · repo + evidence 290파일 | **total_matches = 0** — `logs/pii-audit.txt` |
| Before/After 캡처 | `scripts/rev06-capture.mjs before/after` (4179 실빌드) | **PASS** — `metrics/before-metrics.json` → `metrics/after-metrics.json`, `screenshots/before-*.png` → `after-*.png` |
| **Live BYOK Gemini** | 실키 필요 | **NOT RUN** — 키 없음. `geminiMock` 목 전송 계약 테스트만 통과. 로컬 템플릿/편집은 키 0으로 동작하고 BYOK 경로는 별도 버튼·문구로 분리 유지 |
| **물리 iOS/Android 기기** | — | **NOT RUN** — Chromium 390×844·iPhone 13 지표 에뮬레이션만 |
| **main 병합·Pages·Release** | — | **NOT RUN** — Draft PR만 생성 |

### REV06 E2E 46개 (모두 PASS) — 최종 로그 3개

- part1 (34): `u01`(4) · `u02`(3) · `u03`(2) · `u04`(1) · `u05`(2) · `u07`(3) · `u10`(3) · `u11`(4) · `u12`(3) · `u14`(1) · `u15`(4) · `u16`(4)
- part2 (9): `u08`(2) · `u09`(1) · **`u17`(6 — REV06)**
- mobile (3): `u06`(2) · `u13`(1)

## REV06 — 정직한 라이브러리 집계 vs 목표

| 항목 | REV05 출발점 | **REV06 최종** | R1.1 목표 | R2·R3 장기 목표 | 판정 |
| --- | --- | --- | --- | --- | --- |
| 번들 글꼴 패밀리 | 60 (KO 27 + 라틴 33) | **120** (한글 지원 **39** + 라틴 전용 **81**) · woff2 139개 · 27.07 MB | 100+ 패밀리 · 한글 20+ | 200→300+ | **R1.1 달성** · R2/R3 미달 |
| 재사용 에셋 (인앱 라이브러리) | 74 아트 플레이트 | **314종** = 기존 74 편입 + 신규 240 (배경 32·텍스처 26·패턴 30·일러스트 40·아이콘 50·프레임 16·배지 16·편집 요소 30) | 300+ | 1000→3000+ | **R1.1 달성** · R2/R3 미달 |
| 템플릿 | 124종 · 선반 11개 | **145종** = R1.0 24 + R1.1–R3.0 100 + REV06 21 (단일 13 + 프레젠테이션 덱 8종·34슬라이드) · 선반 **12개**(프레젠테이션 신설) + 캠페인 시리즈 2묶음(AURORA·KŌRI) | — (대표 세트·내용 슬라이드) | 300→1000+ | R2/R3 미달 |
| 라이선스 증빙 | OFL 1.1 60 | **OFL 1.1 120/120** (패밀리별 원문 `docs/licenses/OFL-1.1-*.txt`, 원본 URL·SHA-256 `src/fonts/catalog.json`·`docs/FONT_CATALOG.md`) · 신규 에셋 240+기존 74 = **CC0-1.0 HD2Lab 오리지널** (`docs/licenses/CC0-1.0-HD2Lab-REV06.txt`, `docs/THIRD_PARTY_NOTICES.md`) | 실제 라이선스·원본 증빙 | — | **달성** |

- **신규 폰트 60 패밀리**: 모두 google/fonts `ofl/<slug>/` 실물에서 `OFL.txt`에 `SIL OPEN FONT LICENSE Version 1.1` 문구가 있는지 확인 후 수집(한글 12 + 라틴 48: sans 16·serif 9·display 10·hand 9·mono 4). `Noto Sans KR`는 별칭에서 실제 번들 가변 패밀리(100–900)로 승격. 139개 woff2 전수 `bytes`·SHA-256 재대조 일치, 빈 파일 0. `@font-face`는 `font-display: swap` 선언만 하고 문서에 쓰일 때만 지연 로드.
- **신규 에셋 240종**: 전부 HD2Lab 오리지널 절차적 Canvas 2D 그래픽(`tools/assets/gen-rev06-library.mjs`). 제3자 사진·스톡·로고·인물·워터마크·글자 0. 314종 전수 파일 존재·바이트·SHA-256·썸네일·라이선스·출처를 `tests/unit/libraryCatalog.test.ts`가 검증. 인앱 '디자인 라이브러리' 탭에서 한국어 검색('커피' → 사진 `art-brew`·아이콘 `ic-coffee`), 분류 필터, 320px 썸네일 지연 로딩, **캔버스에 추가**(편집 이미지 레이어 `assetId=as_t01_brew`)·**선택 이미지 교체**(`lib_ic_coffee`, crop 리셋)를 E2E `u17`이 검증.
- **템플릿 품질·묶음**: KŌRI 3종(포스터·SNS·상세)을 AURORA와 같이 시리즈로 라벨링하고, 홈 기본 화면·검색에서 시리즈 파생 6종을 선반에서 빼 **‘캠페인 시리즈’ 묶음으로 한 번만** 표시(중복 진열 제거, 총 카드 145 유지). 단일 콘텐츠 팩 13종은 포스터 3·SNS 2·제품 2·상세 3·브랜드 2·초대 1로 대표 세트를 넓혔고, 프레젠테이션 덱 8종은 표지뿐 아니라 목차·시장 지표·편집 가능 막대 차트·타임라인·패키지 가격표·로드맵 등 34장의 실제 내용 슬라이드(모든 글자·도형·사진이 개별 편집 레이어, 플래튼 0)를 포함합니다.

## REV06 — Phase 2 AI 엔진 계측 (Before → After)

실제 스토어 경로 `editorStore.createCampaignSet(useAi=true)` + 합성 Gemini 전송 fixture(`tests/unit/campaignBenchmark.test.ts`, ratios 1:1·4:5·16:9). 상세: `metrics/campaign-benchmark.md`, `metrics/campaign-before.json` → `metrics/campaign-after.json`.

| 지표 | Before (b674593) | After (REV06) | 변화 |
| --- | --- | --- | --- |
| 모델 호출 합계 | 15 | **3** | **-80.0%** |
| 텍스트(아트 디렉션) 호출 | 3 | **1** | -66.7% |
| 이미지 생성 호출 | 12 | **2** | **-83.3%** |
| 페이지 수 / 이미지 레이어 수 | 3 / 6 | 3 / 6 | 유지 |
| 페이지가 쓰는 고유 생성 자산 | 6 | **2** | -66.7% |
| IndexedDB 저장 생성 이미지 | 6 | **2** | -66.7% |

- Before: 비율마다 `generateDesigns` 호출(1 텍스트 + 2초안×2이미지 = 5회 × 3비율 = 15회), 첫 초안만 채택해 나머지 초안·같은 캠페인 비주얼을 다시 생성·폐기.
- After: `generateCampaignSet` — 텍스트 1회로 **하나의 아트 디렉션 + 공용 비주얼 1~4개 브리프 + 비율별 페이지**, 참조된 공용 자산당 이미지 1회(2회)만 생성. 각 페이지는 같은 `assetId`를 `focus`/`zoom` 크롭으로 비율에 맞게 재구성(3비율 3개 서로 다른 crop, 비율 왜곡 0)하고 글자·도형 레이어는 개별 편집 가능. E2E 목 전송 `u17`도 실제 요청 1 텍스트 + 2 이미지 = 3회를 확인.
- **부분 완료 복원력**: `generateCampaignSet`에서 공용 이미지 1개가 429/취소/실패해도 페이지 3장 전부가 글자·도형 + 성공한 이미지로 즉시 사용 가능하고 `failedAssets`·경고를 반환(재시도 루프 없음). 요청 비율이 응답에 없으면 가장 가까운 페이지를 비율에 맞게 재배치(`reflowCampaignPage`, 경고). `generateDesigns`/`editDesign`의 개별 이미지 실패·취소도 레이어 단위로 건너뛰고 완료된 텍스트·도형·이전 이미지를 보존하며 경고를 채팅/시안 설명에 표시. 기존 문서·잠금 레이어·글꼴·직접 편집은 보존.
- **레이아웃 진단 패스** (`src/domain/layoutReview.ts`, Studio 더보기 → ‘레이아웃 진단’): 브라우저 캔버스 `measureText`(Node는 결정적 휴리스틱)로 줄바꿈/텍스트 넘침, 아트보드 이탈, 배경을 알 수 있는 텍스트의 WCAG 대비(사진 위 오버레이는 의도된 디자인으로 제외), 이미지 업스케일 해상도, 인쇄 300mm 기준 PPI(정보)를 검사. **겹침·여백은 결함으로 잡지 않음**(`overlapsFlagged: 0`). 자동 보정은 정확히 1회(높이 확장·경계 보정·고대비 색 교체, 잠금 레이어 불변, Undo 가능)이고 재검토 후 남은 항목만 표시 — 무한 루프·템플릿 핀셋룰 0 (`tests/unit/layoutReview.test.ts` 5건, `u17` 다이얼로그 스모크).
- **로컬 템플릿 vs Live BYOK 분리**: 로컬 templates/brand/assets 편집은 키 없이 오프라인, 캠페인 다이얼로그는 ‘로컬 레이아웃으로 세트 만들기 (AI 미사용)’과 ‘AI로 세트 만들기 (BYOK)’ 버튼·문구를 명시적으로 분리.

## REV06 — Before / After 실측 (`metrics/before-metrics.json` → `metrics/after-metrics.json`)

Before는 base `b674593` 빌드, After는 최종 빌드를 같은 `scripts/rev06-capture.mjs`·같은 뷰포트로 측정했습니다.

| 화면 · 뷰포트 | 지표 | Before (b674593) | After (REV06) |
| --- | --- | --- | --- |
| 홈 PC 1440×900 | 첫 대표 카드 상단 y / 대표 썸네일 | 211 / 316×252 ×4 | **211 / 316×252 ×4** (REV05 골격 유지) |
| 홈 PC 1440×900 | 첫 선반 카드 상단 y | 550 | **550** (묶음은 선반 아래 배치, 폴드 유지) |
| 홈 PC 1440×900 | 대표 카드 여백·배경 | padding 12px + 밝은 표면 여백(혼합 비율 흰 여백) | **padding 0px + 작품 자체 블러 매트**(`::before` blur+dark, 계산 배경 rgb 20,18,28) · `u17` 검증 |
| 홈 PC 1440×900 | 템플릿 카드 총수 / 선반 | 124 / 11 | **145 / 12** (+캠페인 시리즈 2묶음 6장) |
| 홈 모바일 390×844 | 첫 작품 상단 y / 폴드 위 카드 | 240 / 6 | 240 / 6 (유지) |
| 홈 모바일 390×844 | placeholder 폭/가용 폭 | 128 / 273px 1줄 | 128 / 273px 1줄 (유지) |
| **스튜디오 모바일 390×844** | 편집 시트 높이 / 상단 y | 228px / 616 | 228px / 616 (유지) |
| 스튜디오 모바일 390×844 | **캔버스 상단 / 하단 y** | 183 / **641 (시트 위로 25px 겹침)** | **126 / 583 (겹침 0px · 시트까지 33px 여유)** |
| 스튜디오 모바일 390×844 | 시트 위로 보이는 캔버스 높이 | 433 / 458px (94.5%) | **458 / 458px (100%)** |
| 스튜디오 모바일 390×844 | 펼침(540px) 시 겹침 | — | **0px** (`u17` — 축소 후 시트 위 재배치) |
| 스튜디오 PC 1440×900 | 편집 패널 / 캔버스 | 328px / 601×751 (zoom 115%) | 328px / 626×783 (zoom 120%, 데스크톱 패딩 −32px) |
| 모든 뷰포트 | 가로 overflow | 0 | **0** |
| **AURORA ‘오 드 퍼퓸’ 대비** | 타입 라인 색/굵기 · 배경 | `#D9C8B4` w500 · 사진 위 (평균 beam 대비 **5.49:1**) | **`#FFF3E2` w700 + 편집 가능한 `부제 스크림` `#0F0918` o0.82** · 어두운 그림자 **16.38:1** · 순백 최악 **10.84:1** (`u17`, 대비 검사에서 결함 0) |

- 모바일 재배치 구현: 고정 편집 시트(`#edit-drawer`) 높이를 `CanvasStage`가 감지해 `.canvas-scroll` 하단 패딩을 시트 높이+8px만큼 예약하고, 남은 보이는 영역 기준으로 `fit` 배율·중앙 정렬을 다시 계산(펼침/접힘 전환도 ResizeObserver로 추적). 캔버스는 여전히 `zoomMode: fit`.
- 히어로 매트 구현: `TemplateThumb`이 썸네일 URL을 CSS 변수로 넘기고 `.gallery-featured .template-media::before`가 같은 작품을 `blur(22px) saturate(1.2) brightness(0.66)`로 깔아 흰 박스 대신 어두운 작품 매트를 만듦(추가 `<img>` 없음 → 149개 이미지 수 유지).
- AURORA 수정: `src/examples/templates/poster.ts`에 `t05_sub_scrim` 도형 레이어 추가, `t05_sub`·`t05_sub_type`을 편집 가능한 텍스트 레이어 그대로 두고 색·굵기만 조정(제목 자간 14 유지).

## REV06 — 증거 파일 지도 (`/workspace/work/pk27-rev06-evidence/`)

- 스크린샷(After): `screenshots/after-home-pc-1440x900.png` · `after-home-mobile-390x844.png` · `after-studio-mobile-390x844-edit.png`(0px 겹침) · `after-studio-mobile-390x844-edit-expanded.png` · `after-studio-pc-1440x900.png` · `after-studio-pc-1440x900-aurora-zoom.png`
- REV06 E2E 스크린샷: `screenshots/u17-home-pc-1440x900.png`(히어로 매트) · `u17-presentation-slide-2-1440x900.png`(멀티페이지 목차 슬라이드) · `u17-asset-library-1440x900.png` · `u17-mobile-studio-sheet-390x844.png` · `u17-layout-review-1440x900.png` · `u17-campaign-ai-shared-assets-1440x900.png` · `u17-campaign-ai-wide-page-1440x900.png`
- Before 스크린샷: `screenshots/before-*.png` (base b674593)
- 템플릿 렌더: `templates/t01..t21-*.png` (2000px) · `contact-sheet-rev06-templates.jpg` · `contact-sheet-rev06-library.jpg` · `library-review/*.jpg` · `library-samples/`
- 지표·로그: `metrics/before-metrics.json` · `metrics/after-metrics.json` · `metrics/campaign-before.json` · `metrics/campaign-after.json` · `metrics/campaign-benchmark.md` · `logs/*.log` · `logs/pii-audit.txt`
- 콘텐츠 문서: `docs/FONT_CATALOG.md`(120 패밀리 전수) · `docs/EXAMPLE_ASSETS.md` §9–§10(에셋 314종 해시·출처·템플릿 145종) · `docs/THIRD_PARTY_NOTICES.md` · `docs/licenses/OFL-1.1-*.txt` 120개 · `docs/licenses/CC0-1.0-HD2Lab-REV06.txt`

---

# QA 증거 기록 — PKPilot0027 #5 REV05 이력

> 아래는 REV05 이전 기록입니다.

## REV05 — 메타

- 근거: `HyangDan2/PKPilot0027#5` 코멘트 `issuecomment-8090667447` (REV05 — UI 마감·아트 정련) · `handoffs/✨-pkpilot0027-5-rev05-ui-마감-아트-정련/plan.md`
- 브랜치: `feat/r11-r30-creative-studio` (base `e33673911c20460595c567c88683c1e925d1c182`) · **Draft PR #6** (`DO NOT MERGE`) — `main`·Pages·Release·`.github/`·Draft PR #4 미변경
- 앱 버전: `1.5.0-rev05.polish` (정직한 사전 릴리스 표기, GA/R3.0 승인 아님)
- 실행일: 2026-12-26 (KST) · 증거 폴더 `/workspace/work/pk27-rev05-evidence/`
- 환경: Node v22.20.0 · Vite 8.4.5 · TypeScript 5.9.3 · Vitest 5.1.2 · Playwright 1.65.1 (Chromium 1259 헤드리스)

## REV05 — 명령 결과

| 항목 | 명령 | 결과 |
| --- | --- | --- |
| TypeScript | `npm run typecheck` | **PASS** (오류 0) — `logs/typecheck.log` |
| 단위 테스트 | `npm run test` | **PASS — 13 files / 109 tests** (REV04 107 + REV05 아트 정련 가드 2) — `logs/unit-rev05.log` |
| 프로덕션 빌드 | `npm run build` | **PASS** — `logs/build.log` |
| E2E (Playwright) | `npx playwright test` (배치 7회, `webServer: vite preview` 4179) | **PASS — 16 files / 40 tests** (데스크톱 37 + 모바일 3) — `logs/e2e-A..G.log` |
| 신규 REV05 E2E | `tests/e2e/u16-rev05-ui.spec.ts` | **PASS — 4 tests** (모바일 홈 placeholder·자동확장·작품 비가림, PC 균형 그리드, 모바일 컴팩트 편집 시트·핸들·Escape·환영 배너 제거, 캠페인 시리즈 라벨·t087 편집 레이어) |
| 템플릿 렌더 | `node tools/thumbs/render.mjs --mode thumbs` + 14종 배치 full PNG (`scripts/render_full_chunks.py`) | **PASS** — 썸네일 124장 WebP 재생성 + 2000px PNG 124장 → `contact-sheet-rev05.jpg` · `focus-t087-cooking.jpg` · `focus-t093-t099-architecture.jpg` · `focus-t025-t046-t079-aurora.jpg` |
| PII grep 감사 | 14개 패턴 · repo+evidence 210파일 | **total_matches = 0** — `logs/pii-audit.txt` |
| **Live BYOK Gemini** | 실키 필요 | **NOT RUN** — 키 없음. `geminiMock` 목 전송 계약 테스트만 통과. 배너 `Live AI NOT RUN` 표기 유지 |
| **물리 iOS/Android 기기** | — | **NOT RUN** — Chromium iPhone 13 지표 에뮬레이션만 |
| **main 병합·Pages·Release** | — | **NOT RUN** — Draft PR #6만 갱신 |

### REV05 E2E 40개 (모두 PASS) — `logs/e2e-A..G.log`

- A (13): `u01`(4) · `u04`(1) · `u15`(4) · **`u16`(4 — REV05 UI·아트 가드)**
- B (7): `u02`(3) · `u03`(2) · `u05`(2)
- C (3, mobile 390×844): `u06`(2) · `u13`(1)
- D (7): `u07`(3) · `u09`(1) · `u10`(3)
- E (7): `u11`(4) · `u12`(3)
- F (1): `u14`(1)
- G (2): `u08`(2 — 124 템플릿 무결성·보안 경계)

## REV05 — Before / After 실측 (`metrics/before-metrics.json` → `metrics/after-metrics.json`)

Before는 `e336739` worktree 빌드(`/workspace/.worktrees/pk27-rev05-before`)를 4180에서, After는 최종 빌드를 4179에서 같은 스크립트(`scripts/rev05-capture.mjs`)로 측정했습니다.

| 화면 · 뷰포트 | 지표 | Before | After |
| --- | --- | --- | --- |
| 홈 PC 1440×900 | 첫 화면에 **완전히 보이는** 카드 수 | 2 | **4** |
| 홈 PC 1440×900 | 폴드 위 카드 수(일부 포함) | 4 | **8** |
| 홈 PC 1440×900 | 대표 4종 썸네일 높이 | 537 / 483 / 421 / 527 (비균일 모자이크) | **252 × 4 (균일 행)** |
| 홈 PC 1440×900 | 첫 선반(SNS) 카드 상단 y | 1345 | **550** |
| **홈 모바일 390×844** | placeholder 글자 폭 / 가용 폭 | 382 / 273px → **2줄 잘림** (`scrollH 62` ≠ `clientH 39`) | **128 / 273px → 1줄** (`scrollH 39 = clientH 39`) |
| 홈 모바일 390×844 | 긴 입력 자동 확장 / 자연 최대높이 | 112px 상한(JS), CSS `max-height: none` | **CSS `max-height: 120px` + 내부 스크롤** (`scrollH 178`, `clientH 120`, `overflow-y: auto`) |
| 홈 모바일 390×844 | 카드 도구 버튼 ↔ 작품(썸네일) 겹침 | 1,920 px² × 8카드 | **0 px² × 8카드** (캡션 행 전용, 영역 100% 비가림) |
| 홈 모바일 390×844 | 첫 선반 카드 상단 y | 817 | **771** |
| **스튜디오 모바일 390×844** | 하단 잘린 환영 배너(`mobile-reply`) | 표시(true) | **미표시(false)** (대화 결과·오류 맥락에서만 표시) |
| 스튜디오 모바일 390×844 | 편집 시트 높이 / 뷰포트 비율 | 640px / 75.8% | **228px / 27.0%** (`clamp(196px,27dvh,240px)`) |
| 스튜디오 모바일 390×844 | 시트 위로 보이는 캔버스 높이 | 40px | **433px** (캔버스 458px의 94.5%) |
| 스튜디오 모바일 390×844 | 핸들 버튼 / 펼침 / Escape | 없음(장식 div) | **있음** · 228→**540px** 펼침 · Escape 1회 접힘(aria=false), 2회 닫힘 |
| 스튜디오 모바일 390×844 | 편집 시트 배경 딤(`sheet-backdrop`) | true | **false** (캔버스 직접 선택 유지) |
| 스튜디오 PC 1440×900 | 편집 패널 / 캔버스 | 328px 사이드 · 캔버스 601×751 | **유지** (선택 시 속성 탭 즉시, 5탭+＋+닫기 잘림 수정) |
| 모든 뷰포트 | 가로 overflow | 0 | **0** |

## REV05 — 구현 요약

1. **모바일 홈 프롬프트** (`HomeScreen.tsx`·`Composer.tsx`·`app.css`): placeholder `예: 겨울 향수 포스터`(128px, 1줄). `useLayoutEffect`+`scrollHeight` 자동 확장, CSS `max-height:120px`(컴팩트 84px) 상한 후 내부 스크롤. `visualViewport` resize/scroll·window resize에서 재측정 + 포커스 필드 `scrollIntoView`로 키보드 열림/닫힘 대응.
2. **PC 홈 균형 그리드** (`TemplateGallery.tsx`·`app.css`): 2fr 모자이크 대신 대표 4종을 동일 4열 행(썸네일 252px, `object-fit: contain`, 라운드 패널)으로. 첫 화면에 4 대표 + 첫 선반 4 = 8카드, 실제 썸네일 720px WebP·`loading="lazy"` 유지.
3. **카드 도구 캡션 행 이동**: 즐겨찾기·미리보기 버튼을 썸네일 위 플로팅에서 캡션 행 오른쪽으로 이동(작품·제목과 겹침 0px²). 데스크톱은 호버/포커스, 터치/모바일은 상시 표시·제목 2줄 클램프. 카드에 `AURORA 캠페인 01–03` 시리즈 라벨 추가.
4. **컴팩트 편집 시트** (`EditDrawer.tsx`·`StudioHeader.tsx`·`Studio.tsx`·`app.css`): 모바일 하단 시트 기본 228px(약 27%) — 탭·핵심 속성만 보이고 캔버스 433px 노출, 딤 배경 제거로 캔버스 직접 선택 유지. 핸들 버튼(탭·드래그 ±26px)으로 540px 펼침/접힘, Escape는 펼침→접힘→닫힘, `×` 닫기. 캔버스에서 요소 선택 후 상단 편집 토글을 누르면 속성 탭이 바로 열림.
5. **모바일 하단 상태줄**: 템플릿 열기 환영 메시지(`kind: 'text'`)는 `mobile-reply`에서 제외 — 대화 결과(`edit`·`drafts`)·오류일 때만 표시.
6. **아트 디렉션** (`catalog.data.ts`·`layouts/thumb.ts`·`layouts/cover.ts`·`layouts/product.ts`·`layouts/detail.ts`·`layouts/brand.ts`·`layouts/sns.ts`·`examples/templates/{poster,cover}.ts`):
   - t087 쿠킹 썸네일: `citrus-pop` → `pasta` 파스타 접시 사진 + EP 배지·어두운 하단 띠·8분 완성 pill. `citrus-pop`은 주스 카드 t010으로 이동.
   - t093 건축 포트폴리오: 웜 아이보리+테라코타 에디토리얼 구도(대형 Space Grotesk + 우측 파사드 사진 + 테라코타 바). t099 건축 제안서: 신규 `gen-arch-blueprint.jpg`(1400×1400, 157,660 B) 블루프린트 입면 도면 + 흰 제목·치수선·옐로 포인트 — 자산·팔레트·서체·구도 완전 분리.
   - t025·t046·t079 AURORA: **`AURORA 캠페인 01–03` 시리즈로 명시**(카드 라벨·미리보기 칩·`TemplateMeta.series`). t025는 편집 레이어 타이포 교정(제목 Playfair 158px·자간 14, 한글 부제 2단 분리 + `오 드 퍼퓸` 자간 10, CTA 스탬프·가격 34px·용량 캡션 위계, 10레이어), t046은 에메랄드+골드 프레임 인셋 광고(팔레트·구도 분리), t079는 사진 없는 편집형 노트 피라미드 상세(지속시간·확산·계절 지표 + 가격·CTA).
   - t121 리뉴얼 공지: t117과 중복이던 `rust-bauhaus` → `dunes-warm` 샌드 그라데이션 띠 + 공지 패널 구도로 변경.
   - 나머지 124종 콘택트 시트 전수 육안 감사(`contact-sheet-rev05.jpg`), 주제-비주얼 불일치·동일 구도는 위 항목에서 수정. 새 자산은 `tools/assets/gen-rev05-assets.mjs`, `docs/EXAMPLE_ASSETS.md` §8, `src/templates/art.ts`에 정확한 바이트·해시로 기록. 편집 레이어 전면 유지(평면 이미지 대체 0).
7. **테스트·문서**: `tests/unit/templateLibrary.test.ts` REV05 가드 2건, `fontCatalog.test.ts` 자산 74종, `u01`/`u04` AURORA 10레이어·첫 화면 4대표 완전 노출, 신규 `u16-rev05-ui.spec.ts` 4건, `docs/EXAMPLE_ASSETS.md` §7–8, `package.json`·`APP_VERSION` `1.5.0-rev05.polish`.

## REV05 — NOT RUN · 한계 (정직 표기)

1. **Live BYOK Gemini — NOT RUN**: 실키 없음. 목 전송 계약 테스트만 통과, 화면 배너 `Live AI NOT RUN` 유지.
2. **물리 iOS/Android 기기 — NOT RUN**: Chromium iPhone 13 지표(390×844, 844×390) 에뮬레이션만. 소프트 키보드 실제 동작은 `visualViewport` 코드 경로·리사이즈 시뮬레이션으로만 확인.
3. **목표 미달 유지**: 글꼴 60 패밀리(100+ 목표 미달) · 템플릿 124종(300/1000 목표 미달) · 아트 74종.
4. **124종 전수 재설계 아님**: 콘택트 시트 전수 감사 후 명시된 약점(t087·t093·t099·t025·t046·t079·t121·t010)과 중복 구도를 수정했고, 다른 템플릿의 사진 재사용(예: 카페·세럼 계열)은 구도·용도 차이를 유지했습니다.
5. **PDF 한글 임베드 없음**(고해상도 래스터, 벡터는 SVG) — REV04와 동일.
6. **`main` 병합 · Pages · Release 없음**: Draft PR #6만 갱신.

### REV05 증거 파일 (`/workspace/work/pk27-rev05-evidence/`)

- Before→After 동일 화면: `screenshots/before-*` · `screenshots/after-*` — `home-pc-1440x900.png`, `home-mobile-390x844.png`, `home-mobile-390x844-autogrow.png`, `studio-mobile-390x844.png`, `studio-mobile-390x844-edit.png`, `studio-mobile-390x844-edit-expanded.png`, `studio-pc-1440x900.png`, `studio-pc-1440x900-aurora-zoom.png`, `studio-pc-aurora-canvas-zoom.png`
- 실측: `metrics/before-metrics.json`, `metrics/after-metrics.json`, `logs/capture-before.out`, `logs/capture-after.out`
- 아트: `contact-sheet-rev05.jpg` (124종), `focus-t087-cooking.jpg`, `focus-t093-t099-architecture.jpg`, `focus-t025-t046-t079-aurora.jpg`, `templates/t001…t124-*.png`
- 로그: `logs/typecheck.log`, `logs/unit-rev05.log`, `logs/build.log`, `logs/e2e-A..G.log`, `logs/thumbs-rev05.log`, `logs/pii-audit.txt`
- 스크립트: `scripts/rev05-capture.mjs`, `scripts/render_full_chunks.py`, `scripts/make-contact-sheet-rev05.py`, `scripts/pii-audit.py`

---

# QA 증거 기록 — PKPilot0027 #5 REV04 (UI/UX · 아트 디렉션 교정)

> 이 문서의 **맨 앞부분이 REV04 최종 기록**입니다. R1.1–R3.0·R10 REV02 기록은 아래에 이력으로 보존되어 있습니다.

## REV04 — 메타

- 근거: `HyangDan2/PKPilot0027#5` 코멘트 `issuecomment-8087975864` (REV04 — UI/UX + Art Direction Rework) · `handoffs/🎨-pkpilot0027-5-rev04-ui-ux-아트-교정/plan.md`
- 브랜치: `feat/r11-r30-creative-studio` (base `5edc6f3`) · **Draft PR #6** (`DO NOT MERGE`) — `main` 병합·Pages·Release·`.github/` 변경 없음
- 앱 버전: `1.5.0-rev04.rework` (정직한 사전 릴리스 표기, GA 아님)
- 커밋: `cdb6363` Step 1(UI) · `c8473e4` Step 2(아트·글꼴) · Step 3(브리프·캠페인·재비율 테스트·버전·문서)
- 실행일: 2026-12-26 (KST) · 증거 폴더 `/workspace/work/pk27-rev04-evidence/`
- 환경: Node v22.16.0 · npm 10.9.2 · Vite 8.4.5 · TypeScript 5.9.3 · Vitest 5.1.2 · Playwright 1.65.1 (Chromium 1259 헤드리스)

## REV04 — 명령 결과

| 항목 | 명령 | 결과 |
| --- | --- | --- |
| TypeScript | `npm run typecheck` | **PASS** (오류 0) — `logs/typecheck.log` |
| 단위 테스트 | `npm run test` | **PASS — 13 files / 107 tests** (기존 99 + 글꼴 카탈로그 5 + 멀티페이지·비율 보존 3) — `logs/unit.log` |
| 프로덕션 빌드 | `npm run build` | **PASS** — `index` 1,375.23 kB (gzip 421.41) · `dist` 32 MB (woff2 69개 18.4 MB, 지연 로드; REV04 아트 40종 포함) — `logs/build.log` |
| E2E (Playwright) | `npx playwright test` (배치 5회, `webServer: vite preview` 4179) | **PASS — 15 files / 36 tests** (데스크톱 33 + 모바일 3) — `logs/e2e-batch1..5.log` |
| 템플릿 렌더 | `node tools/thumbs/render.mjs --mode thumbs/full` | **PASS** — 썸네일 124장 WebP 재생성 + 2000px PNG 124장 → `contact-sheet-rev04.jpg` · `docs/template-contact-sheet-rev04.jpg` |
| PII grep 감사 | 11개 패턴 · repo+evidence 227파일 | **total_matches = 0** — `logs/pii-audit.txt` |
| 내보내기 실물 검증 | `u12` 산출물 (PyMuPDF/PIL/zipfile) | **PASS** — `metrics/export-checks.json` (아래 표) |
| **Live BYOK Gemini** | 실키 필요 | **NOT RUN** — 키 없음. `geminiMock` 목 계약 테스트만 통과. 배너 `Live AI NOT RUN` 표기 |
| **물리 iOS/Android 기기** | — | **NOT RUN** — Chromium iPhone 13 지표 에뮬레이션만 |
| **main 병합·Pages·Release** | — | **NOT RUN** — Draft PR #6만 |

### REV04 E2E 36개 (모두 PASS) — `logs/e2e-batch1..5.log`

- 배치1 (12): `u01`(4) · `u03`(2) · `u04`(1) · `u05`(2) · `u07`(3)
- 배치2 (3): `u08`(2 — 124 템플릿 무결성) · `u09`(1 — 6개 선반 대표 템플릿 편집·저장·내보내기)
- 배치3 (15): `u10`(3) · `u11`(4) · `u12`(3) · `u14`(1 — 라이트/다크 시각 증거) · **`u15`(4 — REV04 UI 회귀 가드)**
- 배치4 (3, mobile 390×844): `u06`(2) · `u13`(1)
- 배치5 (3): `u02`(3 — 프롬프트→초안→스튜디오 모의 전송)
- 신규 `u15-rev04-ui.spec.ts`: 홈 PC/모바일 아트워크 우선·칩 1줄·필터 시트, 스튜디오 온디맨드 채팅·슬림 PageStrip·＋ 팝오버·레이어 행 선택 노출·블리드 라벨 한 줄·모바일 캔버스 높이, 공유 브리프 재사용.

### REV04 내보내기 실물 검증 (`metrics/export-checks.json`)

| 산출물 | 검증 결과 |
| --- | --- |
| `exports/u12-campaign-3p-bleed3mm.pdf` | **3페이지** · 827×827 / 827×1029.5 / 1217×692 pt (블리드 3mm 포함) |
| `exports/u12-transparent-1080.png` | 1080×1080 **RGBA** · alpha=0 픽셀 **681,793** |
| `exports/u12-poster-3x.png` | 3240×3240 (3×) |
| `exports/u12-campaign-batch.zip` | `testzip()` 정상 · **4 엔트리**(페이지 PNG 3 + manifest.json) |
| `exports/u12-multipage.hd2design.json` | `version 2` · `schemaVersion 2` · `pages 3` (1080×1080 · 1080×1350 · 1600×900) |

## REV04 — Before / After 실측 (`metrics/before-metrics.json` → `metrics/after-metrics.json`)

| 화면 · 뷰포트 | 지표 | Before | After |
| --- | --- | --- | --- |
| 홈 PC 1440×900 | 첫 카드 상단 y | 507 | **211** |
| 홈 PC 1440×900 | 폴드 위 카드 수 | 2 | **4** |
| 홈 PC 1440×900 | 카테고리 칩 줄 수 | 2 | **1** |
| 홈 좁은 PC 1024×768 | 첫 카드 y / 폴드 위 | 500 / 2 | **205 / 4** |
| **홈 모바일 390×844** | **첫 카드 상단 y** | **668** | **240** |
| 홈 모바일 390×844 | 폴드 위 카드 수 | 1 | **6** |
| 홈 모바일 390×844 | 칩 줄 수 | 5 | **1** |
| 홈 가로 844×390 | 첫 카드 y / 폴드 위 | 502 / 0 | **238 / 2** |
| 스튜디오 PC 1440×900 | PageStrip 높이 | 55 | **37** |
| 스튜디오 PC 1440×900 | AI 패널 폭 | 360 | **0 (접힘, 온디맨드)** |
| 스튜디오 PC 1440×900 | 캔버스 영역 높이 / 면적% | 733 / 33.2% | **751 / 34.8%** |
| 스튜디오 PC 1440×900 | 1페이지 비율 드롭다운 노출 | true | **false** |
| **스튜디오 모바일 390×844** | **PageStrip 높이** | **263** | **39** |
| 스튜디오 모바일 390×844 | 캔버스 영역 높이 / 면적% | 354 / 30.4% | **458 / 50.9%** |
| 스튜디오 모바일 390×844 | 하단 시트 높이 | 152 | **98** |
| 스튜디오 가로 844×390 | PageStrip / 캔버스 높이 | 229 / 68 | **33 / 230** |
| 스튜디오 좁은 PC 1024×768 | AI 패널 폭 / 캔버스 영역% | 328 / 36.7% | **0 / 39.0%** |
| 모든 뷰포트 | 가로 overflow | 0 | **0** |

## REV04 — 구현 요약

1. **Home** (`TemplateGallery.tsx`·`HomeScreen.tsx`·`Composer.tsx`·`app.css`): 타이틀/설명 숨김(접근성 h2 유지), 한 줄 컴포저(아이콘만), 컴팩트 검색+한 줄 칩 스크롤+필터 아이콘 팝오버(비율·즐겨찾기·개수), 카드 메타 제거·호버/터치 도구, 대표 그리드 압축.
2. **Studio** (`StudioHeader.tsx`·`AddElementMenu.tsx`·`Studio.tsx`·`store.ts`): 단일 상단 바, More 메뉴, `chatCollapsed` 기본 true, 닫기 버튼, 빈 상태/팁 문구 축소.
3. **PageStrip** (`PageStrip.tsx`): 1페이지 초슬림 바, `＋` 메뉴 안 비율 선택(활성 비율 초기값), 다중 페이지 칩 + `⋯` 페이지 메뉴.
4. **편집 컨트롤** (`EditDrawer.tsx`·`LayersPanel.tsx`·`SelectionBar.tsx`·`PropertiesPanel.tsx`): ＋ 팝오버, 선택 행만 액션 노출, 고급 속성 `<details>`, 빈 선택 시 바 미표시.
5. **Export** (`ExportDialog.tsx`): 형식 카드 우선, 조건부 옵션, `인쇄 여백 (블리드)` nowrap.
6. **Art direction** (`layouts/kit.ts` `stamp()`·`note()` + poster/menu/product/detail/brand/cover/invite 변환, R1.0 인쇄 7종): 인쇄물 알약 제거. 아트 40종 추가(`tools/assets/gen-rev04-assets.mjs`), 42종 템플릿 아트/설명 교체, 124종 썸네일 재렌더.
7. **Fonts** (`src/fonts/catalog.json`·`catalog.ts`, `FontPicker.tsx`, `fonts.css`): 데이터 레지스트리 60 패밀리(한글 27 + 라틴 33, 69 woff2 18.4MB, 전부 OFL 1.1·해시·출처·라이선스 기록), 지연 로딩(패널에서 보이는 항목만 IntersectionObserver로 샘플 렌더), 검색(한글 별칭 포함)·미리보기·출처/글리프 표시, 레거시 키 유지, 안전 한글 대체 스택.
8. **AI/Campaign/Brief** (`store.ts`·`AgentDialog.tsx`·`CampaignDialog.tsx`): 공유 브리프 + 캠페인 드래프트 지속, 브랜드 키트 자동 선택, 로컬 vs BYOK 분리·`Live AI NOT RUN` 표기.
9. **다중 페이지·비율** (`reflow.ts`, 신규 단위 테스트 3건): 사용자 편집·글꼴·잠금·레이어 순서·위계 보존, 다른 페이지 불변 검증.
10. **버전·문서**: `1.5.0-rev04.rework`, `docs/FONT_CATALOG.md`, `docs/EXAMPLE_ASSETS.md` §7, `THIRD_PARTY_NOTICES.md`, `docs/ROADMAP_PLAN.md` §5.

## REV04 — NOT RUN · 한계 (정직 표기)

1. **Live BYOK Gemini — NOT RUN**: 실키 없음. 목 전송 계약 테스트만.
2. **물리 iOS/Android 기기 — NOT RUN**: Chromium iPhone 13 지표 에뮬레이션만.
3. **글꼴 100+ 패밀리 목표 미달**: 60 패밀리(한글 27·라틴 33). 한글 20+ 목표는 달성.
4. **템플릿 300/1000 목표 미달**: 정본 124종.
5. **PDF 한글 임베드 없음**: 고해상도 래스터 PDF(벡터는 SVG).
6. **참고 이미지 완전 복원 불가**: 팔레트(로컬)·레이아웃 제안(BYOK)까지.
7. **`main` 병합 · Pages · Release 없음**: Draft PR #6만 갱신.

---

# QA 증거 기록 — PKPilot0027 R10-0002 REV02 (PREMIUM FRONTEND & TEMPLATE STUDIO)

> 이 문서의 앞부분이 **REV02 최종 기록**입니다. REV01·REV00 기록은 문서 뒤쪽에 이력으로 보존되어 있습니다.

## REV02 — 메타

- 작업 근거: `HyangDan2/PKPilot0027#3` 코멘트 `WO-PKP0027-R10-0002 REV02 — PREMIUM FRONTEND & TEMPLATE STUDIO / EXECUTE` (`issuecomment-8080498269`)
- 브랜치: `feat/r10-ai-first-redesign` · Draft PR #4 (`base: main`, 기준 `f36f18deb323f616dfc5c3770efd81cd48ebdcf8`) — **DO NOT MERGE**
- 이전 후보: `dbd5748db14505e0a4a1ca7591acb30d1d16b42e` (REV01)
- 실행일: 2026-12-26 (KST) · 앱 버전 `1.3.0-r10.rev02`
- 환경: Node.js v22.16.0 · npm 10.9.2 · Vite 8.4.5 · TypeScript 5.9.3 · Vitest 5.1.2 · Playwright 1.65.1(헤드리스 Chromium 1259) · Linux 샌드박스
  - 샌드박스 전용: `PLAYWRIGHT_BROWSERS_PATH=/workspace/.pw-browsers`, `LD_LIBRARY_PATH=/workspace/.browserlibs/usr/lib/x86_64-linux-gnu:/workspace/.pwlibs/root/usr/lib/x86_64-linux-gnu`, `PW_CHROMIUM=/workspace/.pw-browsers/chromium-1259/chrome-linux64/chrome`
- 증거 등급: **PASS(실브라우저)** = 로컬 빌드 실제 실행 / **PASS(모의 전송)** = Gemini 엔드포인트로 가는 요청을 Playwright 라우트로 계약 형태 응답 / **NOT RUN** = 미실행(정직 표기)

## REV02 — 명령 결과

| 항목 | 명령 | 결과 |
| --- | --- | --- |
| TypeScript | `npm run typecheck` (`tsc --noEmit`) | **PASS** (오류 0) |
| 단위 테스트 | `npm run test` (`vitest run`) | **PASS — 9 files / 78 tests passed** (기존 8/71 + `templates.test.ts` 7) |
| 프로덕션 빌드 | `npm run build` | **PASS** — JS 1,193.89 kB(gzip 375.52) · CSS 60.55 kB · 글꼴 woff2 8종(별도 파일·지연 로드) · `dist/templates/{art 21장, thumbs 24장}` · `dist` 12 MB |
| E2E | `npx playwright test` (`webServer: vite preview` 4179) | **PASS — 20 passed / 0 failed / 0 skipped** (desktop 18 + mobile 2) |
| 템플릿 렌더 | `node tools/thumbs/render.mjs --mode both` | **PASS** — 24종 2000px PNG + 720px WebP 썸네일(856 KB) 생성, 콘택트 시트 `contact-sheet-24.png` |
| **실모델 Live UAT** | 실제 Gemini BYOK 키 | **NOT RUN** — 환경에 키 없음. AI 흐름 캡처는 Playwright 모의 전송(`rev02-ai-mock-*`)이며 Live PASS로 표기하지 않음 |
| **물리 기기(iOS/Android) 실기** | 터치·한글 키보드 | **NOT RUN** — Chromium iPhone 13 지표 에뮬레이션만 |
| **main 병합·Pages·Release** | — | **NOT RUN** — 별도 PO 승인 경계. `main`·Pages·`.github/` 변경 없음 |

### REV02 E2E 20개 (모두 PASS)

- U01 `u01-home.spec.ts` (4): **갤러리 우선 첫 화면**(대표 4 + 선반 6×4=24, 카드 비율 보존, 지연 로드·전량 디코드, 폴드 위 대표 시안, 개발 용어·수치 0, 폰트 게이트), **필터·검색·빈 상태**, 설정 대화상자(키 격리), 템플릿→편집 복사본→최근 작업.
- U02 (3) · U03 (2): 기존 AI-first 생성/대화 수정(모의 전송) 그대로 PASS.
- U04 (1): on-demand 편집 패널·드래그·정렬·그룹·잠금·복제·브랜드·크기 복제본(새 Aurora 자산 이름 반영).
- U05 (2): 자동 저장·재개방·대화 복원·PNG/PDF/SVG·패키지 왕복.
- U06 (2): 모바일 390×844 갤러리(**2열, 가로 스크롤 0·잘림 0, 카드 24**), 생성→스튜디오(하단 스택)→채팅 시트→수정→편집 시트→다운로드→재개방, 844×390 가로.
- U07 (3): 외부 요청 0·키 격리·401 처리·악성 응답 거부.
- U08 (2): **24종 전수** — 각 템플릿 클릭→편집 복사본(새 레이어 id)·레이어 7~20개·text+shape(+image)·모든 레이어 아트보드 내부·IndexedDB 사진 자산(JPEG·1000px+) 검증, 같은 템플릿 2회 열기 = 독립 복사본 2개; SVG 이스케이프·출력 상한 차단.
- U09 (1): **6개 용도 대표 6종**(bloom-class·jazz-week·sneaker-ad·dining-banner·strategy-cover·birthday-invite) — 갤러리→캔버스에서 텍스트 레이어 직접 선택→문맥 바 인라인 수정→Undo/Redo→사진 선택→`이미지 바꾸기`(로컬 fixture)→Undo 복원→PNG(2배)·PDF·SVG 다운로드→새로고침→최근 작업 재개방까지 편집 내용 유지. **API 키 0·외부 요청 0**.

## REV02 — 구현 요약

### A. 홈: 디자인 우선 갤러리 (`HomeScreen.tsx` · `TemplateGallery.tsx` · `app.css`)
- 헤더(HD2Lab 브랜드·테마 토글·설정) 아래 “무엇을 만들까요?” 한 줄 입력(참고 이미지 첨부·`만들기`) → **바로 아래 실제 24종 갤러리**.
- **대표 시안 4종**: 세로 4:5 AURORA(큰 히어로) + 16:9 NOVA BUDS(와이드) + 1:1 MORNING BREW + 4:5 청첩장. 1440×900에서 폴드 위에 대표 히어로가 보임(테스트 검증).
- **용도 필터 7칩**(전체 + 6 용도, 모바일은 줄바꿈 — 가로 스크롤 없음) + **검색**(제목·디자인 언어·키워드·용도·비율·샘플 문장, AND 검색) + **빈 상태**(“조건에 맞는 템플릿이 없어요” + 전체 보기).
- **선반 6줄 × 4장**: 각 선반은 한 비율로 정렬(1:1 · 4:5 · 16:9) — `aspect-ratio: w/h` 프레임에 원본 비율 그대로 `object-fit: cover`(=동일 비율이라 크롭 0). `loading="lazy"` + 스켈레톤 + 로드 실패 대체 문구. 호버 시 카드 리프트·보더·“이 템플릿으로 시작 →” 알약, 여는 동안 스피너.
- 최근 작업은 입력 아래 조용한 1줄 카드(최대 6), 썸네일은 문서에서 렌더. **API 키·설정·온보딩 없이도** 템플릿 열람·열기 가능.
- 다크(Navy & Lavender)·라이트, PC 1440·모바일 390 모두 실제 캡처 검수. 가로 overflow 0.

### B. 24종 템플릿 (`src/examples/kit.ts` · `templates/{sns,poster,product,banner,cover,invite}.ts` · `types.ts` · `index.ts`)
- 6 용도 × 4 시안, 24개 디자인 언어 전부 다름(감성 라이프스타일 · 에디토리얼 미니멀 · 볼드 네오 · 모노크롬 에디토리얼 · 럭셔리 · 볼드 타이포그래픽 · 북 에디토리얼 · 네오 레트로 · 럭셔리 미니멀 · 다크 인덜전트 · 코지 에디토리얼 · 스포티 볼드 · 다크 테크 · 컬러풀 팝 · 클린 코퍼레이트 · 웜 다이닝 · 미니멀 코퍼레이트 · 에디토리얼 리서치 · 아키텍처 모노 · 컬러블록 볼드 · 클래식 웨딩 · 모던 그리드 · 플레이풀 컬러 · 뮤지엄 모노).
- 전부 **실제 Fabric 문서**(`schemaVersion 1`) — 레이어 7~18개(총 233: 텍스트 146 · 도형 66 · 사진 21). 사진은 `public/templates/art/*.jpg`(자체 제작 21장, 3.66 MB)에서 **열 때에만** fetch→data URL→IndexedDB `AssetRecord`로 변환. 글자·가격·날짜·CTA·도형은 편집 가능한 레이어.
- 열기: `openTemplate(id)` — 라이브러리 문서 불변, `doc.id`/레이어 id 재발급, 새 프로젝트 저장, 환영 메시지. 여는 중 카드 스피너/비활성.
- 사진 없는 타이포·그래픽 전용 3종(t17 LOOP, t20 BRAND STRATEGY, t23 생일) 포함 — 사진 21장은 모두 다른 장면.
- 자산·라이선스·인벤토리: [docs/EXAMPLE_ASSETS.md](EXAMPLE_ASSETS.md), [THIRD_PARTY_NOTICES.md](../THIRD_PARTY_NOTICES.md).

### C. 스튜디오 FE (`SelectionBar.tsx` · `Studio.tsx` · `StudioHeader.tsx` · `CanvasStage.tsx`)
- **문맥 바**: 캔버스에서 객체를 선택하면 그 객체에 필요한 컨트롤만 상단 중앙에 표시 — 글자는 인라인 textarea(줄바꿈 유지, 실시간 반영·coalesce Undo), 사진은 `이미지 바꾸기`(로컬 파일), 도형은 이름, 공통으로 `속성`(패널 열기)·복제·삭제. 선택 없음 → 조용한 힌트 1줄. 모바일은 하단 스택의 문맥 행.
- 레이어/속성/브랜드 패널은 `편집` 또는 `속성`을 누를 때만 열림(기본 접힘). 헤더에 **대화 패널 접기** 토글(캔버스 전체 폭 사용). 대화 패널 상단에 “대화로 고치기” 제목·예시 힌트.
- Ctrl/⌘+휠(트랙패드 핀치 포함) 확대/축소, 기존 ±/맞춤 버튼·스크롤 팬·선택 테두리·저장 표시 유지. 다운로드(PNG·PDF·SVG)는 헤더 검은 버튼 하나.
- AI 흐름은 기존 경로 재사용: 홈 한 줄 요청 → 초안 카드 → 고르기 → 대화로 카피/색/이미지 수정(레이아웃 언어 유지, 바뀐 부분만 diff).

## REV02-1 — 예시 문구 개인정보 안전 치환 (2026-12-26)

- 지적: 템플릿 예시 문구에 실거주 생활권 지명·국문 인명이 들어가 있었음. 예시 지명은 전부 **서울시 강남구**로, 인명은 가상의 일본식 이름으로 치환.
- 범위: 템플릿 13종(t02·t03·t04·t06·t07·t08·t11·t16·t19·t21·t22·t23·t24)의 텍스트 레이어 23개(치환 전 지명·인명 원문은 PII 규칙에 따라 문서에 남기지 않음) + 템플릿 제목 2건(t08·t23) + `tests/e2e/u09` 대표 목록의 t23 제목 + `docs/EXAMPLE_ASSETS.md` 제목 3건.
- 내부 템플릿 id(`bloom-class` … `exhibition-guide`)·에셋 파일명은 변경하지 않음(기존 링크·테스트 유지).
- 재렌더: `node tools/thumbs/render.mjs --mode both` → 2000px PNG 24장 · WebP 썸네일 24장(변경 13장) · `contact-sheet-24.png` · `docs/template-contact-sheet-24.jpg`. 변경 13종 PNG 전부 육안 확인(줄바뀜·겹침·넘침 0).
- 재검증: `npm run typecheck` PASS 0 · `npm run test` PASS 9 files / 78 tests · `npm run build` PASS · `npx playwright test` PASS 20 passed.

| 템플릿 | 레이어 | 이전 | 이후 |
| --- | --- | --- | --- |
| t02 bloom-class | t02_place | — (치환 전 예시 문구 · 폐기) | 서울시 강남구 블룸 스튜디오 · 4인 소수 정원 |
| t03 run-club-30 | t03_small | — (치환 전 예시 문구 · 폐기) | RUN CLUB · GANGNAM |
| t04 layer-exhibition | t04_meta | — (치환 전 예시 문구 · 폐기) | 2027. 1. 9 — 2. 28 · 갤러리 모루, 서울시 강남구 |
| t04 layer-exhibition | t04_credit | — (치환 전 예시 문구 · 폐기) | 사진 사토 아오이 · 기획 갤러리 모루 |
| t06 jazz-week | t06_place | — (치환 전 예시 문구 · 폐기) | 강남아트홀, 서울시 강남구 · 전석 55,000원 · 예매 오픈 1. 15 |
| t06 jazz-week | t06_lineup | — (치환 전 예시 문구 · 폐기) | 사토 렌 트리오 · 다카하시 유키 콰르텟 · 미나 퀸텟 · 아오이 빅밴드 |
| t07 book-talk | t07_sub | — (치환 전 예시 문구 · 폐기) | 작가 사토 하루와의 겨울 북토크 |
| t07 book-talk | t07_date | — (치환 전 예시 문구 · 폐기) | 2027. 1. 24 (일) 오후 4시 · 책방 오후, 서울시 강남구 |
| t08 vintage-market | 제목(템플릿·문서) | — (치환 전 예시 문구 · 폐기) | 강남 빈티지 마켓 포스터 |
| t08 vintage-market | t08_title | — (치환 전 예시 문구 · 폐기) | 강남 빈티지 마켓 |
| t08 vintage-market | t08_place | — (치환 전 예시 문구 · 폐기) | 서울시 강남구 옛 시장 골목 일대 · 셀러 24팀 |
| t08 vintage-market | t08_footer | — (치환 전 예시 문구 · 폐기) | 주최 강남 골목 상인회 · 무료 입장 |
| t11 candle-ad | t11_caption | — (치환 전 예시 문구 · 폐기) | HAND POURED IN GANGNAM |
| t16 dining-banner | t16_eyebrow | — (치환 전 예시 문구 · 폐기) | OSTERIA SERA · 강남구 |
| t19 architecture-cover | t19_office | — (치환 전 예시 문구 · 폐기) | 건축사사무소 소라 · 하야시 렌 |
| t21 wedding-invite | t21_names | — (치환 전 예시 문구 · 폐기) | 사토 렌 · 타카하시 유키 |
| t21 wedding-invite | t21_address | — (치환 전 예시 문구 · 폐기) | 서울시 강남구 테헤란로 120 |
| t22 open-house | t22_place | — (치환 전 예시 문구 · 폐기) | 서울시 강남구 테헤란로 402, 4층 스튜디오 402 |
| t23 birthday-invite | 제목(템플릿·문서) | — (치환 전 예시 문구 · 폐기) | 하루의 7번째 생일 초대장 |
| t23 birthday-invite | t23_title | — (치환 전 예시 문구 · 폐기) | 하루의 / 7번째 생일 |
| t23 birthday-invite | t23_place | — (치환 전 예시 문구 · 폐기) | 우리 집 · 서울시 강남구 테헤란로 21, 2층 |
| t24 exhibition-guide | t24_place | — (치환 전 예시 문구 · 폐기) | 강남아트홀 제1전시실 · 무료 |
| t24 exhibition-guide | t24_credit | — (치환 전 예시 문구 · 폐기) | 도예 · 설치 아오이 |

## REV02 — 시각 셀프 검수 (직접 확인한 것과 고친 것)

- 24종 원본 `templates/t01…t24-*.png`(2000px) **전부 개별 확인** + `contact-sheet-24.png` 확인. 어색한 줄바꿈·겹침·저대비 발견 시 즉시 수정:
  - t09 세럼: 제목·부제가 트래버틴 받침대 위에 걸쳐 저대비 → 하단 라벨 띠(불투명 0.90)+프레임 안으로 재배치.
  - t10 카카오: 하단 띠 0.58→0.74, 한글 제목 위치·크기 조정으로 초콜릿 질감 위 가독성 확보.
  - t19 건축: `VOID`와 한글 부제 간격이 붙어 보여 부제·구분선을 +12px 이동.
  - t20 전략: `PLAYBOOK`과 부제 간격 조정(+12px).
  - Featured 카드 한글 제목이 모바일에서 “광/고”로 쪼개지던 줄바꿈 → `word-break: keep-all`로 단어 단위 개행.
  - 카드가 대표 영역에서 내용 폭으로 줄어들던 문제 → `.template-card { width: 100% }`.
- 스크린샷 전부 확인: `screenshots/rev02-home-{light,dark}-1440x900.png`, `rev02-home-{light,dark}-full-1440.png`, `rev02-home-mobile-{light,dark}-390x844.png`, `rev02-home-mobile-light-full-390.png`, `rev02-gallery-filter-poster-light-1440x900.png`, `rev02-gallery-filter-banner-dark-1440x900.png`, `rev02-gallery-search-luxury-light-1440x900.png`, `rev02-gallery-empty-light-1440x900.png`, `rev02-gallery-mobile-{filter-banner,search}-390x844.png`, `rev02-home-with-recent-light-1440x900.png`, `rev02-studio-edited-light-1440x900.png`, `rev02-studio-dark-image-selected-1440x900.png`, `rev02-studio-mobile-edited-{light,dark}-390x844.png`, `rev02-export-menu-{light-1440x900,mobile-light-390x844}.png`, `rev02-ai-mock-{drafts,applied-light,chat-edit-dark}.png`.
- E2E 산출물 확인: `screenshots/u09-*-edited-1440x900.png` (6), `exports/u09-{bloom-class,jazz-week,sneaker-ad,dining-banner,strategy-cover,birthday-invite}-edited.{png,pdf,svg}` (18) — PNG 2배 해상도(2160×2160 · 2160×2700 · 3200×1800), PDF `%PDF-`, SVG 벡터(XML). 직접 열어 글자·사진·레이어 일치 확인.

## REV02 — 증거 경로

- 전체: `/workspace/work/pk27-r10-0002-rev02-evidence/`
- 템플릿 원본 24장: `templates/t01-morning-brew-sns.png` … `t24-exhibition-guide.png` (최장변 2000px, 61 MB)
- 콘택트 시트: `contact-sheet-24.png` (2540×3786, 라벨: 번호·제목·용도·비율·디자인 언어)
- 스크린샷: `screenshots/rev02-*` (23장) · `screenshots/u01-*` `u06-*` `u08-*` `u09-*` 등 E2E 캡처
- 내보내기 실파일: `exports/u09-*-edited.{png,pdf,svg}` (6 템플릿 × 3 형식), `exports/u05-*`, `exports/u07-*`, `exports/u08-*`
- 로그: `logs/{typecheck,unit,build,e2e,visual,thumbs-and-full-render}.log`
- 스크립트: `scripts/{build-art.py,make-contact-sheet.py,rev02-evidence.mjs,env.sh}`, `art-manifest.json`, `inventory.json`, `fonts-src/`(서브셋 전 원본·서브셋 산출), `raw-art/`(생성 원본 PNG)
- 재현: `node tools/thumbs/render.mjs --mode both` (저장소 내) · `python3 scripts/make-contact-sheet.py templates <abs out>` · `node scripts/rev02-evidence.mjs`

---

# QA 증거 기록 — PKPilot0027 R10-0002 REV01 (DESIGN FIRST / UX 최소화 교정)

> 이 문서의 앞부분이 **REV01 최종 기록**입니다. REV00(2026-12-26) 기록은 문서 뒤쪽에 이력으로 보존되어 있으며, REV00의 증거 경로(`pk27-r10-0002-evidence/`)와 구 스크린샷은 REV01로 대체되었습니다.

## REV01 — 메타

- 작업 근거: `HyangDan2/PKPilot0027#3` 코멘트 `WO-PKP0027-R10-0002 REV01 — DESIGN FIRST / UX 최소화 교정 EXECUTE` (`issuecomment-8071271496`)
- 브랜치: `feat/r10-ai-first-redesign` · Draft PR #4 (`base: main`, 기준 `f36f18deb323f616dfc5c3770efd81cd48ebdcf8`) — **DO NOT MERGE**
- 실행일: 2026-12-26 (KST) · 앱 버전 `1.2.0-r10.rev01`
- 환경: Node.js v22.16.0 · npm 10.9.2 · Vite 8.4.5 · TypeScript 5.9.3 · Vitest 5.1.2 · Playwright 1.65.1(헤드리스 Chromium 1259) · Linux 샌드박스
  - 샌드박스 전용: `PLAYWRIGHT_BROWSERS_PATH=/workspace/.pw-browsers`, `LD_LIBRARY_PATH=/workspace/.browserlibs/usr/lib/x86_64-linux-gnu:/workspace/.pwlibs/root/usr/lib/x86_64-linux-gnu`, `PW_CHROMIUM=/workspace/.pw-browsers/chromium-1259/chrome-linux64/chrome`
- 실행 로그: `/workspace/work/pk27-r10-0002-rev01-evidence/logs/{typecheck,unit,build,e2e,visual}.log`
- 스크린샷: `/workspace/work/pk27-r10-0002-rev01-evidence/screenshots/` (40장) · 대표 산출물: `.../exports/`
- 증거 등급: **PASS(실브라우저)** = 로컬 빌드 실제 실행 / **PASS(모의 전송)** = Gemini 엔드포인트로 가는 요청을 Playwright 라우트로 계약 형태 응답(엔진·파서·렌더러·UI 전체 경로 실제 실행) / **NOT RUN** = 미실행(정직 표기)

## REV01 — 명령 결과

| 항목 | 명령 | 결과 |
| --- | --- | --- |
| TypeScript | `npm run typecheck` (`tsc --noEmit`) | **PASS** (오류 0) |
| 단위 테스트 | `npm run test` (`vitest run`) | **PASS — 8 files / 71 tests passed** |
| 프로덕션 빌드 | `npm run build` | **PASS** (`dist/assets/PretendardVariable-*.woff2` 2,057.68 kB 1개 + JS/CSS) |
| E2E | `npx playwright test` (`webServer: vite preview` 4179) | **PASS — 18 passed / 0 failed / 0 skipped** (desktop 16 + mobile 2) |
| **실모델 Live UAT** | 실제 Gemini BYOK 키 | **NOT RUN** — 환경에 키 없음. 모의 전송을 Live PASS로 표기하지 않음 |
| **물리 기기(iOS/Android) 실기** | 터치·한글 키보드 | **NOT RUN** — Chromium iPhone 13 지표 에뮬레이션만 |
| **main 병합·Pages·Release** | — | **NOT RUN** — 별도 PO 승인 경계 |

### REV01 E2E 18개 (모두 PASS)

- U01 `u01-home.spec.ts` (3): 첫 화면(비율 칩 0·키 안내 0·**번들 Pretendard Variable 적용/로딩 검증**), 설정 대화상자(키 콜아웃·키 격리), 예시→스튜디오→최근 작업.
- U02 `u02-generate.spec.ts` (3): 포스터 4:5 · SNS 광고 1:1 · 제품 배너 16:9 — **비율 칩 없이 프롬프트 문구로 아트보드 추론**, 모의 전송 → 초안 카드(개발 메타 없음) → 스튜디오 → PNG 2배 산출.
- U03 `u03-conversational-edit.spec.ts` (2): 최소 diff 보존·직접 편집 보존·이미지 재생성·Undo/Redo, 전체 재생성 초안·참고 이미지 교체.
- U04 `u04-manual-edit.spec.ts` (1): on-demand 편집 패널·드래그·정렬·그룹·잠금·복제·브랜드·크기 변경 복제본.
- U05 `u05-persistence-export.spec.ts` (2): 자동 저장·새로고침 재개방·대화 복원·PNG/PDF/SVG 실파일·**설정으로 이동한 패키지 가져오기** 왕복·잘못된 패키지 거부.
- U06 `u06-mobile.spec.ts` (2): 390×844 첫 화면(**예시 세로 목록 — 가로 스크롤·잘림 0**), 생성→스튜디오(하단 스택·확대/축소 비겹침)→채팅 시트→대화 수정→편집 시트→다운로드 시트→PNG 2160×2700→재개방. 844×390 가로 overflow 0.
- U07 `u07-security.spec.ts` (3): 외부 요청 0·키 격리·헤더 전송·키 마스킹·오류 시 문서 보존·악성 응답 거부.
- U08 `u08-examples-boundaries.spec.ts` (2): 예시 3종 완전 편집 가능(레이어 8개·사진 자산), SVG 이스케이프·출력 상한 사전 차단.

## REV01 — 한글 폰트 결함: 원인 분석과 수정

### 증상
REV00 캡처(`u01-home-1440x900.png`, `u05-export-menu-1440x900.png`, `u06-home-mobile-390x844.png`)의 큰 한글 제목(예: “무엇을 만들까요?”, “겨울 한정판”)이 **비트맵/도트 폰트**로 렌더됨.

### 원인 (실측 진단, 수정 전 빌드 대상)
1. `src/main.tsx`가 `@fontsource-variable/noto-sans-kr/index.css`를 import하고, 그 패키지는 `@font-face { font-family: 'Noto Sans KR Variable' }`로 글꼴을 등록한다. 파일 124개 유니코드 서브셋 woff2가 `dist/`에 포함되어 있었다.
2. 그러나 `src/styles/tokens.css`의 `--sans`는 `system-ui, -apple-system, …, "Pretendard", "Noto Sans KR", …`로 **`Noto Sans KR Variable`을 부르지 않았다.** `"Noto Sans KR"`이라는 패밀리는 등록된 적이 없어 브라우저가 시스템 폰트로 폴백했다.
3. 샌드박스 Chromium의 `fc-match sans-serif` → `Liberation Sans`(한글 글리프 없음) → 한글은 `Unifont`(비트맵)로 폴백 → 도트 형태 렌더.
4. 수정 전 프로브 실측: `getComputedStyle(.home-title).fontFamily = system-ui, -apple-system, …, "Noto Sans KR", …`(번들 패밀리 없음), `document.fonts.check('800 32px "Noto Sans KR"', '무엇을 만들까요?') === false`, `document.fonts.load('800 32px "Noto Sans KR"', …)` → 매칭 0건. 반면 `'Noto Sans KR Variable'`는 로드됨(Fabric 캔버스의 `fontStack()`만 이 이름을 사용 → PNG 내보내기 글자는 정상, DOM은 도트).
5. 추가: REV00의 `FONT_STACKS`는 `Georgia`/`Arial`/`Noto Serif KR` 레이어의 한글 폴백을 시스템에 의존해서, 한글 글리프가 없는 라틴 글꼴 레이어(예: 대화 수정으로 `Georgia` 제목에 ‘겨울 한정판’ 입력)는 다시 비트맵으로 떨어졌다.

### 수정
- **Pretendard Variable 로컬 번들**: 공식 배포본 `web/variable/woff2/PretendardVariable.woff2`(2,057,688 B, 전체 한글 음절 + 라틴, 굵기 45–920 가변)을 `src/assets/fonts/PretendardVariable.woff2`로 변형 없이 복사. 라이선스 전문 `docs/licenses/OFL-1.1-Pretendard.txt`(SIL OFL 1.1). CDN 없음, Vite가 해시 자산으로 번들.
- `src/styles/fonts.css`: `@font-face { font-family: "Pretendard Variable"; font-weight: 45 920; font-display: swap; src: url(...woff2) format("woff2-variations"), url(...woff2) format("woff2"); }`
- `src/styles/tokens.css`: `--sans: "Pretendard Variable", Pretendard, "Noto Sans KR Variable", "Noto Sans KR", "Apple SD Gothic Neo", "Malgun Gothic", system-ui, -apple-system, sans-serif;` (첫 이름이 @font-face 이름과 정확히 일치)
- `src/domain/schema.ts` `FONT_STACKS`: `Noto Sans KR` 키 → `"Pretendard Variable"` 선두. `Georgia`/`Arial`/`Noto Serif KR` 스택에도 한글 폴백으로 `"Pretendard Variable"`을 바로 뒤에 배치 → 라틴·세리프 레이어의 한글도 번들 글꼴로 렌더.
- `src/editor/fabricSync.ts` `ensureCanvasFonts()`: 실제 텍스트 레이어의 문자·굵기·스택으로 `document.fonts.load()` 호출 + `document.fonts.ready` 대기 후 Fabric 측정·래스터화(캔버스·PNG/PDF·썸네일·SVG 측정 모두 같은 경로).
- `@fontsource-variable/noto-sans-kr` 제거(package.json/lock, import, 번들 124개 woff2 제거, `OFL-1.1-NotoSansKR.txt`·고지 정리). `dist/` 글꼴 파일 124개 → 1개(2.0 MB).
- 회귀 가드: U01 E2E가 `getComputedStyle(.home-title).fontFamily`가 `"Pretendard Variable"`로 시작하고 `document.fonts.check('700 32px "Pretendard Variable"', '무엇을 만들까요?') === true`, `document.fonts`에 로드된 Pretendard Variable face가 1개 이상임을 검증. SVG 단위 테스트도 `font-family="&quot;Pretendard Variable&quot;, Pretendard…"` 확인으로 갱신.

### 수정 후 실측 검증
- 프로브: `.home-title` computed `font-family` = `"Pretendard Variable", Pretendard, …`, `font-size` 40px, `document.fonts.check` = **true**, 로드된 face = `Pretendard Variable 45 920 loaded`(1개), 네트워크 실패 0·콘솔 오류 0.
- **DOM 확대 캡처** `screenshots/rev01-typography-dom-crop.png`(DPR 3, 제목+입력창): “무엇을 만들까요?”, “만들고 싶은 디자인을 한 줄로 적어 주세요…” 매끄러운 벡터 곡선, 도트 없음.
- **캔버스 확대 캡처** `screenshots/rev01-typography-canvas-crop.png`(DPR 3, 예시 포스터 한글 부제·CTA·가격): 매끄러움 확인.
- **내보내기 확대 캡처** `screenshots/rev01-typography-export-crop.png`(2배 PNG 2160×2700에서 1000×810 크롭): “겨울의 첫 빛을 담은 / 오 드 퍼퓸 / 지금 만나보기 / 50ml · ₩128,000” 벡터 선명.
- 대화 수정으로 만든 한글 제목(Georgia 레이어, `u03-manual-edit-1440x900.png`·`u05-export-menu-1440x900.png`): “겨울 한정판”이 Pretendard로 매끄럽게 1줄 렌더(수정 전에는 도트 2줄).

## REV01 — 디자인·UX 교정 내역

| 영역 | 제거/이동 | 새 구조 |
| --- | --- | --- |
| 첫 화면 | 비율 칩 4개, 상시 API 키 안내 문구, 예시 카테고리 뱃지(pill), 홈 헤더 패키지 가져오기 아이콘, 보라 그라데이션 배경 | “무엇을 만들까요?”(26–40px/700) · 한 줄 컴포저(참고 이미지 아이콘 + `만들기`) · 예시 3종 · 조용한 최근 작업. 라이트 `#f6f6f8` / 다크 `#0d0f15` + `--stage` 중립 스테이지 |
| 비율 | — | `inferRatioIdFromPrompt()`: `4:5·16:9·9:16·1:1` 명시 → 스토리/릴스, 배너/썸네일/가로, 포스터/표면/세로 → 기본 1:1. 채팅(`set_artboard`)·스튜디오 크기 변경 가능 |
| 키 없음 | 홈 상시 안내 | `만들기` 클릭 시에만 설정 대화상자 + 상단 콜아웃 “AI로 만들려면 Gemini API 키를 한 번만 넣어 주세요” + 키 입력칸 autofocus, 홈 대화에 오류+`설정 열기` 링크 |
| 스튜디오 헤더 | 아이콘만 나열 | 홈 · (브랜드) · 프로젝트 이름(내용 폭 자동) + `저장됨` · Undo/Redo · `편집` · 검은 `다운로드` 강조 버튼 · 테마 토글 · 설정. 모바일은 라벨 숨긴 34px 아이콘 |
| 대화/초안 | `레이어 8 · 이미지 1 · 1080×1350`, 큰 보라 말풍선 | 사용자 말풍선=잉크, 어시스턴트=배경 없음+작은 ✦. 초안 카드=미리보기·이름·`이 시안으로 계속`만 |
| 토스트 | 하단 중앙(캔버스·확대/축소·입력 가림) | 상단 크롬 밴드(데스크톱 top 9px, 모바일 헤더 아래 6px) 1줄 알약형. 모바일 캔버스·확대/축소(우하단)·입력(하단 스택)과 비겹침 (`u06-studio-mobile-390x844.png`) |
| 다운로드 | 3항목+설명+노트 | `다운로드` 버튼 → PNG·PDF·SVG 형식 3개 + 마지막 저장(있을 때). 모바일은 bottom sheet |
| 패키지·모델·브랜드 | 홈/기본 화면 | 설정 대화상자로 이동. 브랜드 키트는 편집 패널 `브랜드` 탭 유지 |
| 모바일 예시 | 가로 캐러셀(2번째 카드 잘림) | 화면 폭에 맞춘 세로 카드 목록(썸네일 116px + 카테고리·비율·제목), 가로 scroll 0 |
| 모바일 스튜디오 | 하단 오버레이(그라데이션)·상단 확대/축소(토스트와 충돌)·남은 공백 | 캔버스(flex) + 하단 스택(응답 스트립·남은 시안·입력) 일반 흐름, 확대/축소는 스테이지 우하단, 편집/다운로드/대화는 bottom sheet |
| 편집 패널 | — | on-demand 유지. 중립 표면, 탭·추가 도구·속성 폼은 기존 엔진 그대로 |

## REV01 — 예시 자산 출처·라이선스

- `src/examples/assets/aurora-art.jpg` 1080×1350 · 101,731 B — AURORA 퍼퓸 포스터(4:5), 미드나잇 퍼플 스튜디오의 앰버 유리 퍼퓸 보틀 + 골드 캡.
- `src/examples/assets/brew-art.jpg` 1080×1080 · 196,759 B — MORNING BREW 카페 광고(1:1), 크림 트래버틴 위 라떼 아트 오버헤드.
- `src/examples/assets/buds-art.jpg` 1600×900 · 64,548 B — NOVA BUDS 제품 배너(16:9), 딥 네이비 스튜디오의 매트 차콜 무선 이어폰 + 케이스.
- 생성: 2026-12-26 로컬 `images` 명령(HD2Lab 자체 제작, `work/pk27-r10-0002-rev01-evidence/raw-art/` 원본 → 비율 크롭·리사이즈·JPEG q85–86). 글자·로고·워터마크·제3자 브랜드·인물 없음.
- **정직 표기**: 자체 제작 **정적 샘플 에셋**이며 **실제 Gemini BYOK(Live) 출력이 아님**. 상세: `docs/EXAMPLE_ASSETS.md`.
- 각 예시는 사진 `image` 레이어 1개 + 편집 가능한 `text`/`shape` 레이어 7개, 총 **8개**(기존 테스트 계약 유지). 제목·부제·CTA·가격 모두 편집 가능.
- 글꼴: Pretendard Variable(SIL OFL 1.1, `docs/licenses/OFL-1.1-Pretendard.txt`) — `THIRD_PARTY_NOTICES.md`·`docs/BRAND_PROVENANCE.md` 갱신.

## REV01 — 스크린샷 (`screenshots/`, 40장, 전부 실제 빌드 실행 + 직접 시각 검수)

- **라이트/다크 (신규)**: `rev01-home-light-1440x900.png`, `rev01-home-dark-1440x900.png`, `rev01-studio-light-1440x900.png`, `rev01-studio-dark-1440x900.png`, `rev01-home-mobile-light-390x844.png`, `rev01-home-mobile-dark-390x844.png`, `rev01-studio-mobile-light-390x844.png`, `rev01-studio-mobile-dark-390x844.png`
- **키 없음 안내**: `rev01-missing-key-guide-1440x900.png`(설정 콜아웃), `rev01-missing-key-home-1440x900.png`(홈 대화 오류+설정 열기)
- **한글 타이포 확대**: `rev01-typography-dom-crop.png`, `rev01-typography-canvas-crop.png`, `rev01-typography-export-crop.png`
- **E2E 캡처 (PC 1440×900)**: `u01-home-1440x900.png`, `u01-home-recent-1440x900.png`, `u01-example-studio-1440x900.png`, `u02-{poster,sns-ad,product-banner}-{drafts,studio}-1440x900.png`, `u03-{manual-edit,after-edits,full-regeneration-drafts}-1440x900.png`, `u04-edit-panel-1440x900.png`, `u05-{export-menu,studio-reopened,home-after-reload}-1440x900.png`, `u08-example-{aurora-poster,morning-brew-sns,nova-buds-banner}-1440x900.png`
- **E2E 캡처 (Mobile)**: `u06-home-mobile-390x844.png`, `u06-drafts-mobile-390x844.png`, `u06-studio-mobile-390x844.png`, `u06-chat-sheet-mobile-390x844.png`, `u06-edit-sheet-mobile-390x844.png`, `u06-download-sheet-mobile-390x844.png`, `u06-home-mobile-landscape-844x390.png`, `u06-studio-mobile-landscape-844x390.png`
- **README 커밋 캡처**: `docs/screenshots-r10-home-desktop.png`, `docs/screenshots-r10-studio-desktop.png`, `docs/screenshots-r10-home-mobile.png`, `docs/screenshots-r10-studio-mobile.png`
- 검수 중 발견해 수정한 것: 모바일 예시 가로 잘림(세로 목록 전환), 토스트 3줄 줄바꿈·헤더/캔버스 겹침(1줄·헤더 아래로 도킹, 문구 축약), 헤더 `저장됨` 간격(`field-sizing: content`), 최근 작업 썸네일이 자리표시자로 캐시되던 문제(에셋 로드 후 렌더), Georgia 레이어 한글 도트 폴백(스택 보완), MORNING BREW 가격 문구 겹침(문구·색·굵기 조정).

## REV01 — 대표 산출물 (`exports/`, 실측)

| 파일 | 크기(byte) | 실측 |
| --- | --- | --- |
| `example-aurora-poster.png` | 3,315,253 | 2160×2700 — 예시 포스터 2배 내보내기 |
| `example-morning-brew.png` | 6,052,261 | 2160×2160 — 예시 SNS 광고 2배 |
| `example-nova-buds.png` | 2,094,256 | 3200×1800 — 예시 제품 배너 2배 |
| `u02-poster.png` | 3,261,686 | 2160×2700 — 모의 전송 포스터 시나리오 |
| `u02-sns-ad.png` | 5,970,372 | 2160×2160 — 모의 전송 SNS 광고 |
| `u02-product-banner.png` | 2,079,995 | 3200×1800 — 모의 전송 제품 배너 |
| `u05-poster.png` | 3,260,607 | 2160×2700 — 대화 수정(‘겨울 한정판’) 반영 |
| `u05-poster.pdf` | 2,873,478 | `%PDF-`, MediaBox `0 0 810 1012.5`, 이미지 포함 |
| `u05-poster.svg` | 139,420 | `viewBox="0 0 1080 1350"`, 한글 `<text>/<tspan>` + `<image href="data:image/jpeg;base64,...">` |
| `u06-poster-mobile.png` | 3,267,901 | 2160×2700 — 모바일 생성·편집 후 다운로드 |
| `u05-nova-buds.hd2design.json` | 91,047 | 패키지 v1, 이미지 data URL 포함, API 키 없음 |
| `u07-brew.svg` | 266,618 | 키 없이 수동 편집 후 SVG |
| `u08-escaped.svg` | 266,308 | `<script>` 텍스트 이스케이프 확인 |

## REV01 — PASS / FAIL / NOT RUN

| 분류 | 항목 | 상태 |
| --- | --- | --- |
| 정적 | typecheck · build · 단위 테스트 71 | **PASS** |
| 한글 폰트 | Pretendard Variable 로컬 번들, DOM/캔버스/캔버스 확대/2배 PNG 확대에서 도트 폴백 0, `document.fonts` 로딩 게이트 | **PASS** (실브라우저) |
| 디자인 | 라이트·다크 PC/모바일 실제 캡처 직접 검수(중첩 카드·그라데이션 과용·장식 뱃지 제거) | **PASS** (실브라우저 시각 검수) |
| 예시 3종 | 자체 제작 사진 아트 + 편집 가능한 레이어 8개씩, 2배 PNG 산출물 | **PASS** (실브라우저) |
| 첫 화면/키 안내 | 비율 칩·상시 키 안내·개발 메타 없음, 키 없이 `만들기` 시 단일 설정 콜아웃 | **PASS** (실브라우저) |
| 대표 시나리오 | 포스터·SNS 광고·제품 배너 모의 전송 생성·초안 카드·내보내기 | **PASS** (모의 전송) |
| 대화 수정/직접 편집/저장/보안 | 기존 계약 + delta E2E 18개 | **PASS** (실브라우저 + 모의 전송) |
| Mobile | 390×844·844×390 레이아웃·bottom sheet·예시 잘림 0·토스트 비겹침 | **PASS** (Chromium 에뮬레이션, **물리 실기 NOT RUN**) |
| **실모델 Live UAT** | 실제 Gemini BYOK 키로 텍스트+이미지 생성 | **NOT RUN** (키 없음) |
| **Pages 라이브 UAT / main 병합** | — | **NOT RUN** (PO 승인 전) |
| 실패 | — | **FAIL 0** |

## REV01 — 재현 스크립트

- `work/pk27-r10-0002-rev01-evidence/scripts/probe-font.mjs` — 폰트 로딩/계산 스타일 프로브
- `work/pk27-r10-0002-rev01-evidence/scripts/rev01-visual-evidence.mjs` — 라이트/다크·키 없음·타이포 확대·예시 2배 내보내기 캡처
- `work/pk27-r10-0002-rev01-evidence/raw-art/` — 예시 사진 원본(가공 전)

---

## 이전 기록 — REV00 (WO-PKP0027-R10-0002-REV00 · R1.0 AI-first 재설계, 2026-12-26)

> 아래는 REV00 제출 당시 기록입니다. REV01에서 위 항목들이 위 내용으로 교정·대체되었습니다.

- 실행일: 2026-12-26 (KST)
- 이슈/브랜치: `HyangDan2/PKPilot0027#3` · `feat/r10-ai-first-redesign` (Draft PR, `base: main`, 기준 `f36f18deb323f616dfc5c3770efd81cd48ebdcf8`)
- 환경: Node.js v22.20.0 · npm 10.x · Vite 8.4.x · TypeScript 5.9.3 · Vitest 5.1.2 · Playwright 1.65.1(헤드리스 Chromium) · Linux 샌드박스
  - 샌드박스 전용: `PLAYWRIGHT_BROWSERS_PATH=/workspace/.pw-browsers`, `LD_LIBRARY_PATH=/workspace/.libs`
- 실행 로그: `/workspace/work/pk27-r10-0002-evidence/logs/{typecheck,unit,build,e2e}.log`
- 산출물(REV00 당시, REV01로 대체됨): `/workspace/work/pk27-r10-0002-evidence/screenshots/` · `/workspace/work/pk27-r10-0002-evidence/exports/`
- 증거 등급: **PASS(실브라우저)** = 로컬 빌드 실제 실행 / **PASS(모의 전송)** = 실제 Gemini 엔드포인트로 가는 요청을 Playwright 라우트로 계약 형태 응답(엔진·파서·렌더러·UI 전체 경로 실제 실행) / **NOT RUN** = 미실행(정직 표기)

## 1. 명령 결과 요약

| 항목 | 명령 | 결과 |
| --- | --- | --- |
| TypeScript | `npm run typecheck` (`tsc --noEmit`) | **PASS** (오류 0) |
| 단위 테스트 | `npm run test` (`vitest run`) | **PASS — 8 files / 71 tests passed** |
| 프로덕션 빌드 | `npm run build` (`tsc --noEmit && vite build`) | **PASS** (`dist/` 생성) |
| E2E (PC + Mobile) | `npx playwright test` (`webServer: vite preview`, 포트 4179) | **PASS — 18 passed / 0 failed / 0 skipped** (desktop 16 + mobile 2) |
| **실모델 Live UAT** | 실제 Gemini BYOK 키로 텍스트+이미지 생성 | **NOT RUN** — 환경에 키 없음. Live PASS로 표기하지 않음 |
| **물리 기기(iOS/Android) 실기** | 터치·한글 키보드 | **NOT RUN** — Chromium iPhone 13 지표 에뮬레이션만 |
| **main 병합·Pages 교체·Release** | — | **NOT RUN** — 별도 PO 승인 경계 |

### 단위 테스트 파일 (8 files / 71 tests)

| 파일 | 수 | 검증 내용 |
| --- | --- | --- |
| `tests/unit/ai.test.ts` | 23 | Gemini 공식 계약: `x-goog-api-key` 헤더(URL·로그에 키 없음), `systemInstruction`·`contents[].parts[].inlineData`·`generationConfig.responseMimeType/responseModalities/imageConfig.aspectRatio`, 기본 모델(`gemini-3.8-flash`/`gemini-3.1-flash-image`), 400/401/403/429/5xx/네트워크/취소 매핑+키 마스킹, 응답 텍스트/이미지 추출(SVG 위장 등 비raster 거부, 안전 차단), 고정 레이어 수 규칙 제거 확인, 생성/편집/이미지 프롬프트, strict 스키마(script·URL·여분 필드 거부), 좌표 클램프·글꼴 allow-list·빈 이미지 슬롯 제거, 편집 diff(요청 레이어만 변경·나머지 바이트 동일·원본 불변·잠긴/없는 레이어 skip·assetId 패치 차단), 엔진 생성/편집(patch/full)·이미지 실패 시 원자성 |
| `tests/unit/schema.test.ts` | 6 | 문서·패키지 strict 스키마, `#RGB` 정규화, 비이미지 data URL 거부 (기존 계약 유지) |
| `tests/unit/documentOps.test.ts` | 10 | 레이어 생성/패치/클램프/정렬/그룹/리사이즈 복제/브랜드 로고 (기존 유지) |
| `tests/unit/assetIntegrity.test.ts` | 12 | 래스터 자산 data URL 무결성·바이트 상한·magic 검사 (REV01 P1 유지) |
| `tests/unit/package.test.ts` | 4 | 패키지 왕복·변조 거부·ID 재매핑 (기존 유지) |
| `tests/unit/svg.test.ts` | 8 | SVG 직렬화·이스케이프·crop·script/foreignObject 없음 (기존 유지) |
| `tests/unit/idb.test.ts` | 3 | IndexedDB 저장·단일 트랜잭션 가져오기·실패 시 기존 데이터 보존 |
| `tests/unit/exportBudget.test.ts` | 5 | 출력 해상도 상한(24M px·8192px) 스케일 선택 (기존 유지) |

### E2E 목록 (18 passed)

| # | 프로젝트 | 스펙 | 내용 | 시간 |
| --- | --- | --- | --- | --- |
| 1 | desktop | `u01-home.spec.ts` | 첫 화면 구성(입력·첨부·비율 4종·예시 3종·최근), Mock/기술 문구·캔버스 없음, 헤더 1행·접근 이름·overflow 0, 예시 썸네일 로드, 외부 요청 0 | 1.9s |
| 2 | desktop | `u01-home.spec.ts` | 설정 대화상자 분리(모델 기본값, Mock 컨트롤 없음), 세션 전용 키(로컬 스토리지·DOM 미노출), 키 지우기 | 1.3s |
| 3 | desktop | `u01-home.spec.ts` | 예시 → 편집 가능 프로젝트(레이어 8개, 편집 패널 닫힘) → 홈 최근 작업 1개 → 재개방 1080×1350 | 2.8s |
| 4 | desktop | `u02-generate.spec.ts` | **포스터(4:5, 1080×1350)**: 참고 이미지 첨부, 요청 → 시안 2개(미리보기 실제 렌더) → 선택 → 스튜디오, `imageConfig.aspectRatio=4:5`, image 레이어 실제 자산(IndexedDB `assets`), PNG 2배(2160×2700) 다운로드 | 3.6s |
| 5 | desktop | `u02-generate.spec.ts` | **SNS 광고(1:1, 1080×1080)**: 커피 광고 시안 2개 → 선택 → 텍스트 `오늘의 첫 커피`·이미지 자산 → PNG 2160×2160 | 3.4s |
| 6 | desktop | `u02-generate.spec.ts` | **제품 배너(16:9, 1600×900)**: 이어폰 배너 시안 2개 → 선택 → 텍스트 `NOVA BUDS`·레이어 13개 → PNG 3200×1800 | 3.3s |
| 7 | desktop | `u03-conversational-edit.spec.ts` | 대화 수정(제목만) → 직접 편집(글자 64·`#FFD166`) → 대화 수정(배경) → 선택 레이어 색 수정 → Undo/Redo → 이미지 재생성. 매 단계 다른 레이어·직접 편집·레이어 id·아트보드 보존, 원본 자산 보존, 편집 요청에 현재 문서 id 포함 | 9.1s |
| 8 | desktop | `u03-conversational-edit.spec.ts` | 전체 재생성(초안 카드, 선택 전 문서 불변) → 적용 → Undo 1회로 이전 디자인 완전 복원, 채팅 참고 이미지 첨부 → `use_reference_image`로 image 레이어 자산 교체(첨부 inlineData 전송) | 6.1s |
| 9 | desktop | `u04-manual-edit.spec.ts` | 편집 패널은 요청 시에만. 텍스트 추가/내용/크기/색, 사각형 드래그(오차<10px), Ctrl+D 복제·Delete·Undo/Redo, 가운데 정렬, 맨 앞/뒤, 다중 선택·그룹/해제, 잠금 후 드래그 무시, 아트보드 배경, image 레이어 crop 90%, 브랜드 키트 생성, 16:9 복제본(원본 보존·프로젝트 2개) | 9.3s |
| 10 | desktop | `u05-persistence-export.spec.ts` | 자동 저장 → 새로고침 → 최근 작업 → 레이어·대화(카드 2개)·편집 문구 복원. PNG 2160×2700(IHDR)·PDF `%PDF` MediaBox 810×1012.5pt·SVG `viewBox 0 0 1080 1350`·한글 `<tspan>`·도형 `<rect>`·`<image>` data URL·스크립트 없음. 내보내기 후 문서 불변 | 7.1s |
| 11 | desktop | `u05-persistence-export.spec.ts` | `.hd2design.json` 내보내기(이미지 포함·키 없음) → 홈에서 가져오기(새 프로젝트, 원본 보존) → 비raster 자산 패키지 거부(기존 데이터 불변) | 3.3s |
| 12 | desktop | `u07-security.spec.ts` | 키 없이 예시·편집·SVG 내보내기 외부 요청 0. 키 입력(세션 전용) 후 프로젝트·kv·localStorage·DOM·패키지·오류로그에 키 없음, AI 요청은 `generativelanguage.googleapis.com/v1beta/models/...` + `x-goog-api-key` 헤더로만, 지우기 시 세션 스토리지 제거 | 3.2s |
| 13 | desktop | `u07-security.spec.ts` | 키 없이 전송 → 설정 대화상자 자동 열림·안내·외부 요청 0. 401 → `API 키가 올바르지 않아요`(키는 `***` 마스킹)·문서 보존. 네트워크 실패 → `인터넷 연결을 확인해 주세요`·문서 보존 | 2.9s |
| 14 | desktop | `u07-security.spec.ts` | 악성 AI 응답(html/script 필드) → strict 스키마 거부·프로젝트/이미지 호출 0·스크립트 미실행 | 1.1s |
| 15 | desktop | `u08-examples-boundaries.spec.ts` | 예시 3종 모두 텍스트·도형·이미지 포함 8레이어 이상, 모든 레이어 아트보드 내부, 새 편집 복사본, 실제 JPEG 자산; 같은 예시 두 번 열면 독립 프로젝트 2개, 외부 요청 0 | 3.6s |
| 16 | desktop | `u08-examples-boundaries.spec.ts` | `<script>alert(1)</script> & "따옴표"` 텍스트 → SVG 이스케이프(`&lt;script&gt;`, `&amp;`, `&quot;`), `foreignObject` 없음. 5000×5000 아트보드 → PNG 내보내기 상한 오류 토스트·문서 보존 | 3.3s |
| 17 | mobile | `u06-mobile.spec.ts` | 390×844 첫 로드: overflow 0·헤더 1행·비율 4종·예시 가로 스크롤. 생성→초안→스튜디오: PC 사이드 패널 없음, 하단 고정 입력·응답 스트립·남은 시안 카드, 헤더 1행. 채팅 bottom sheet, 하단 입력으로 대화 수정, 편집 bottom sheet(텍스트 추가·40px), 다운로드 bottom sheet → PNG 2160×2700, 새로고침→최근 작업→재개방(레이어 9·편집 내용·배경 복원) | 9.5s |
| 18 | mobile | `u06-mobile.spec.ts` | 844×390 가로: 첫 화면·스튜디오 overflow 0, 하단 입력·캔버스 사용 가능 | 2.6s |

## 2. PASS / FAIL / NOT RUN

| 분류 | 항목 | 상태 |
| --- | --- | --- |
| 정적 | typecheck · build · 단위 테스트 71 | **PASS** |
| 첫 화면 | 입력·첨부·비율·예시 3종·최근, 캔버스/설정/ Mock 없음, PC·Mobile 레이아웃 | **PASS** (실브라우저) |
| 대표 시나리오 | 포스터(4:5)·SNS 광고(1:1)·제품 배너(16:9): 실제 생성 이미지가 image 레이어로 저장, 텍스트·도형 편집 가능, PNG 산출물 | **PASS** (모의 전송) |
| 대화 수정 | 최소 diff·레이어 보존·직접 편집 보존·이미지 재생성·전체 재생성 초안·참고 이미지 교체·Undo/Redo | **PASS** (모의 전송) |
| 직접 편집 | 패널 on-demand·레이어/속성/브랜드·드래그·정렬·그룹·잠금·복제·Undo | **PASS** (실브라우저) |
| 저장/내보내기 | 자동 저장·새로고침 재개방·대화 복원·PNG/PDF/SVG 실파일 검증·패키지 왕복·원본 보존 | **PASS** (실브라우저) |
| Mobile | 390×844·844×390 레이아웃·bottom sheet·터치 탭·하단 입력·다운로드 | **PASS** (Chromium 에뮬레이션, **물리 실기 NOT RUN**) |
| 보안 | 키 격리·외부 요청 최소화·오류 보존·SVG 이스케이프·악성 응답 거부·출력 상한 | **PASS** (실브라우저 + 모의 전송) |
| **실모델 Live UAT** | 실제 Gemini API 키로 텍스트+이미지 생성(품질·한도·한국어 출력) | **NOT RUN** (BYOK 키 없음) |
| **Pages 라이브 UAT** | `main` 병합 후 GitHub Pages 실배포 확인 | **NOT RUN** (PO 승인 전, `main` 미변경) |
| 실패 | — | **FAIL 0** |

## 3. 대표 산출물 (`exports/`, 실측)

| 파일 | 크기(byte) | 실측 |
| --- | --- | --- |
| `u02-poster.png` | 1,488,350 | 2160×2700 (2배) — 포스터 시나리오 |
| `u02-sns-ad.png` | 1,276,154 | 2160×2160 (2배) — SNS 광고 시나리오 |
| `u02-product-banner.png` | 1,215,170 | 3200×1800 (2배) — 제품 배너 시나리오 |
| `u05-poster.png` | 1,456,717 | 2160×2700 (2배), 대화 수정 문구 반영 |
| `u05-poster.pdf` | 1,744,521 | `%PDF-`, MediaBox `0 0 810 1012.5` (portrait), 이미지 1개 |
| `u05-poster.svg` | 89,985 | `viewBox="0 0 1080 1350"`, `<text>/<tspan>` 한글, `<rect>`, `<image href="data:image/jpeg;base64,...">`, script/foreignObject 없음 |
| `u06-poster-mobile.png` | 1,495,852 | 2160×2700 — 모바일에서 생성·편집 후 다운로드 |
| `u05-nova-buds.hd2design.json` | 87,375 | 패키지 v1, 이미지 data URL 포함, API 키 없음 |
| `u07-brew.svg` | 73,710 | 키 없이 수동 편집 후 SVG |
| `u08-escaped.svg` | 73,358 | `<script>` 텍스트 이스케이프 확인 |

## 4. 스크린샷 (`screenshots/`, 27장 — 모두 실제 실행 화면)

- **첫 화면**: `u01-home-1440x900.png`, `u01-home-recent-1440x900.png`, `u06-home-mobile-390x844.png`, `u06-home-mobile-landscape-844x390.png`
- **시안 카드(대표 3종)**: `u02-poster-drafts-1440x900.png`, `u02-sns-ad-drafts-1440x900.png`, `u02-product-banner-drafts-1440x900.png`
- **스튜디오(대표 3종)**: `u02-poster-studio-1440x900.png`, `u02-sns-ad-studio-1440x900.png`, `u02-product-banner-studio-1440x900.png`
- **대화/편집 흐름**: `u01-example-studio-1440x900.png`, `u03-manual-edit-1440x900.png`, `u03-after-edits-1440x900.png`, `u03-full-regeneration-drafts-1440x900.png`, `u04-edit-panel-1440x900.png`
- **저장/내보내기**: `u05-export-menu-1440x900.png`, `u05-studio-reopened-1440x900.png`, `u05-home-after-reload-1440x900.png`
- **Mobile**: `u06-drafts-mobile-390x844.png`, `u06-studio-mobile-390x844.png`, `u06-chat-sheet-mobile-390x844.png`, `u06-edit-sheet-mobile-390x844.png`, `u06-download-sheet-mobile-390x844.png`, `u06-studio-mobile-landscape-844x390.png`
- **예시 원본**: `u08-example-aurora-poster-1440x900.png`, `u08-example-morning-brew-sns-1440x900.png`, `u08-example-nova-buds-banner-1440x900.png`

모든 스크린샷을 눈으로 직접 확인: 깨진 이미지·겹침·가로 스크롤·잘린 버튼 없음(모바일 비율 칩·하단 시트 잘림을 발견해 CSS 수정 후 재촬영). 글꼴은 샌드박스 Chromium 환경의 Noto Sans KR 폰트로 렌더링됨.

## 5. NOT RUN · 한계

1. **실모델 Live UAT — NOT RUN**: 이 환경에 사용자 BYOK 키가 없어 실제 Gemini 호출은 수행하지 않았습니다. 요청 형식(`x-goog-api-key`, `systemInstruction`, `responseModalities`, `imageConfig.aspectRatio`)과 응답 파싱은 공식 문서 계약대로 구현·단위 테스트·모의 전송 E2E로 검증했습니다. 실제 키로의 품질·한도·모델 가용성 확인은 **PO가 키를 넣어 Live UAT** 후 판단해야 합니다.
2. **물리 기기 실기 — NOT RUN**: Chromium iPhone 13 지표(390×844, 844×390) + touch 탭 검증만 수행. 실제 iOS Safari/Android Chrome의 한글 IME·주소창 높이·touch 드래그 감도는 실기 확인이 필요합니다.
3. **생성 이미지 픽셀 편집 불가**: 생성 이미지는 독립 image 레이어로 이동·크기·회전·자르기·교체·삭제 가능하지만 픽셀 내부 편집은 불가(§README 4). 글자는 별도 text 레이어.
4. **PDF는 래스터 포함**: 한글 글꼴 임베드 없이 고해상도 래스터(2배)로 출력. 벡터 출력은 SVG.
5. **SVG 글꼴 대체**: `<text>`는 시스템 글꼴 스택(`font-family`) 참조 — 뷰어에 따라 자형/줄바꿈 차이 가능.
6. **웹폰트 1종 번들**: `Noto Sans KR Variable`(OFL). `Noto Serif KR`·`Pretendard`는 시스템 폴백.
7. **Pages UAT — NOT RUN**: `main`/`.github/workflows/`/Pages 설정을 건드리지 않았습니다.

## 6. 이전 라운드(REV01 P1/P2, R10-0001) 계약 유지

- 래스터 자산 data URL 무결성 검사(허용 MIME·canonical base64·magic·20MB 상한), 패키지 가져오기 단일 트랜잭션, 출력 상한 24M px·8192px, SVG 동적 값 이스케이프, 저장 문서 원본 보존은 기존 단위 테스트(`assetIntegrity` 12, `exportBudget` 5, `svg` 8, `package` 4, `idb` 3) 그대로 통과하며 유지됩니다.


---

## R1.1 → R3.0 (PKPilot0027#5) — 2026-12-26 · 브랜치 `feat/r11-r30-creative-studio`

증거 폴더: `/workspace/work/pk27-r11-r30-evidence/` (로그 `logs/`, 스크린샷 `screenshots/`, 산출물 `exports/`, 콘택트 시트·몽타주 루트).

### 검증 표

| 항목 | 결과 | 근거 |
| --- | --- | --- |
| `npm run typecheck` (`tsc --noEmit`) | **PASS** (0 errors) | `logs/typecheck.log` |
| `npm run test` (Vitest) | **PASS 12 files / 99 tests** | `logs/unit.log` — 신규 21: 스키마 v1→v2 마이그레이션·다중 페이지 연산·토큰·브랜드 적용·비율 재구성·ZIP 왕복·팔레트 양자화·캠페인 빌더·v2 패키지·템플릿 124 검증·PII 가드 |
| `npm run build` | **PASS** | `logs/build.log` · `logs/bundle-size.txt` |
| `npx playwright test` | **PASS 14 files / 32 tests** (데스크톱 29 · 모바일 3) | `logs/e2e-part1..5*.log` → `logs/e2e-all.log` |
| 템플릿 무결성 | 124종 전부 v2 문서 파싱·레이어 경계 내·크롭 비율 일치·레이아웃 시그니처 중복 0 | `tests/unit/templateLibrary.test.ts` |
| 다중 페이지 PDF | **3페이지**·페이지별 규격 + 3mm 블리드(827×827 / 827×1029.5 / 1217×692 pt)·재단 표시 | `exports/u12-campaign-3p-bleed3mm.pdf` · `logs/export-verify.txt` |
| 투명 PNG | 1080×1080 **RGBA**, alpha=0 픽셀 681,793 | `exports/u12-transparent-1080.png` |
| 3× PNG | 3240×3240 | `exports/u12-poster-3x.png` |
| 배치 ZIP | 4 엔트리(3 PNG + manifest.json), CRC 정상 | `exports/u12-campaign-batch.zip` |
| v2 패키지 | version 2 · pages 3(1:1·4:5·16:9) 왕복 import | `exports/u12-multipage.hd2design.json` |
| PII grep 감사 | **0 matches** (repo+evidence 150파일, 금지 지명 4 + 대문자 로마자 4 + 소유자 핸들/전화) | `logs/pii-audit.txt` · `tests/unit/r11R30PiiGuard.test.ts` |
| **Live BYOK Gemini** | **NOT RUN** — 실제 사용자 키 없음. 에이전트 3방향·부분 수정·캠페인 AI 경로는 `tests/e2e/geminiMock.ts` 전송 목으로 계약만 검증(동의 전 전송 0건 포함) | `tests/e2e/u11` |
| **물리 iOS/Android** | **NOT RUN** — Chromium iPhone 13 지표(390×844, 844×390) 터치 탭만 | `u06`, `u13` |

### 대표 스크린샷 (모두 1440×900 PC, 모바일은 390×844)

- 홈(라이트/다크)·브랜드 선반 다크·프리뷰 다크: `screenshots/r11-home-light-1440x900.png`, `r11-home-dark-1440x900.png`, `r11-gallery-brand-dark-1440x900.png`, `r11-preview-dark-1440x900.png` → 몽타주 `montage-r11-home-light-dark.jpg`
- R1.1 갤러리(비율·즐겨찾기·미리보기)·편집기(토큰·레이어·정렬 바·스냅 가이드): `u10-gallery-*-1440x900.png`, `u10-r11-studio-tokens-1440x900.png`, `u10-r11-layer-panel-1440x900.png`, `u10-r11-snap-guide-1440x900.png`, `r11-studio-align-layers-1440x900.png`, `r11-studio-tokens-1440x900.png`, `r11-studio-dark-1440x900.png`
- R2.0 브랜드 스튜디오·AI 에이전트(로컬/BYOK 방향)·비율 재구성(16:9·9:16)·캠페인 세트: `u11-brand-studio-1440x900.png`, `u11-agent-local-1440x900.png`, `u11-agent-byok-directions-1440x900.png`, `u11-reconfig-16x9-1440x900.png`, `u11-reconfig-9x16-1440x900.png`, `u11-campaign-dialog-1440x900.png`, `u11-campaign-set-studio-1440x900.png` → 몽타주 `montage-r20-brand-agent-resize.jpg`
- R3.0 다중 페이지 스트립·내보내기 옵션·에셋·프로젝트 매니저: `u12-multipage-strip-1440x900.png`, `u12-export-dialog-options-1440x900.png`, `r11-export-dialog-dark-1440x900.png`, `u12-asset-library-1440x900.png`, `u12-project-manager-1440x900.png` → 몽타주 `montage-r30-multipage-export.jpg` · 내보낸 산출물 렌더 `montage-r30-exported-artifacts.jpg`
- 모바일: `u13-home-light-mobile-390x844.png`, `u13-home-dark-mobile-390x844.png`, `u13-preview-sheet-mobile-390x844.png`, `u13-studio-page-strip-mobile-390x844.png`, `u13-multipage-mobile-390x844.png`, `u13-tokens-sheet-mobile-390x844.png`, `u13-export-sheet-mobile-390x844.png`, `u13-agent-sheet-mobile-390x844.png` → 몽타주 `montage-mobile-390x844.jpg`
- 템플릿 콘택트 시트: `contact-sheet-new-100.jpg`(신규 100종) · `contact-sheet-all-124.jpg`(전체) · 저장소 사본 `docs/template-contact-sheet-r11-r30.jpg`

### 이번 라운드에서 찾아 고친 것 (실측)

- `reconfigureRatio` 후 활성 페이지 미러 동기화(`syncActivePage`) 위치를 `updateDoc`로 고정 → 모든 변이 후 `pages[activePageIndex]` 일치.
- `buildPackage`가 활성 페이지 미러를 먼저 동기화하도록 수정 → 다중 페이지 패키지에 활성 페이지 변경분 누락 없음.
- 팔레트 양자화 정렬을 공유율 내림차순으로 변경(대표색 우선 표시).
- 캠페인 16:9 로컬 레이아웃 원형 도형이 아트보드 오른쪽 경계 초과 → 재배치.
- `ProjectsDialog` 훅 순서 위반(열 때마다 흰 화면) → 훅을 조기 반환 앞으로 이동.
- 모바일 다이얼로그를 엣지-투-엣지 하단 시트로 통일(폭 390), 페이지 스트립이 편집 패널과 겹치지 않게 줄바꿈, 선택 바를 페이지 스트립 아래로 이동.
- 문서의 옛 예시 문구 표(`REV02-1`)에서 치환 전 지명·인명 원문을 폐기 표기로 마스킹(PII 규칙).

---

## REV06 → REV07 — R2.0 콘텐츠 품질 · 생성 경험 강화 (PKPilot0027#5) — 2026-12-27 · 브랜치 `feat/rev06-product-advancement` · Draft PR #7 (DO NOT MERGE)

증거 폴더: `/workspace/work/pk27-rev07-evidence/` — `before/`·`after/`(각 38장 + 보충), `metrics/before.json`·`metrics/after.json`, `exports/`(실제 내보내기 산출물), `screenshots/`(E2E 실화면), `logs/`, `raw-photos/`(30장 원본 PNG + 콘택트 시트), `contact-sheet-rev07-upgraded-templates-decks.jpg`.

### 검증 표

| 항목 | 결과 | 근거 |
| --- | --- | --- |
| `npm run typecheck` (`tsc --noEmit`) | **PASS** (0 errors) | `logs/typecheck.log` |
| `npm run test` (Vitest) | **PASS 18 files / 144 tests** (신규 `tests/unit/rev07Quality.test.ts` 15개: KŌRI 캔들 의미·AURORA 스크림 제거·덱 4종 신규 슬라이드·critique 계약) | `logs/unit.log` |
| `npm run build` | **PASS** (Vite 8, 4.0s) | `logs/build.log` |
| `npx playwright test` (단일 워커, 청크 실행) | **PASS 18 files / 53 tests** (데스크톱 50 · 모바일 3 — 신규 `u18-rev07-quality.spec.ts` 7개 포함, 기존 u01/u04/u17 기대값 갱신) | `logs/e2e-*.log` |
| PII grep 감사 | **0 matches** — repo + evidence 300파일 · 14패턴(금지 지명 4·대문자 로마자 4·실명/핸들/전화/이메일/회사) + 기존 단위 가드 `r11R30PiiGuard` 통과 | `logs/pii-audit.txt` |
| 실 편집→저장→새로고침→내보내기 왕복 | 런치 덱 4번 슬라이드 `요약 문구` 텍스트 수정 → 저장 → 페이지 새로고침 → 프로젝트 다시 열기 → 텍스트 유지 확인 → 5페이지 PDF + 3200×1800 PNG 내보내기 | `u18` · `exports/u18-rev07-deck-launch-5p.pdf` · `exports/u18-rev07-deck-launch-flowchart.png` |
| **Live BYOK Gemini** | **NOT RUN** — 실 API 키 없음. 생성 파이프라인·자가 점검·도구 라운드·변형 적용은 전부 결정론적 합성 전송(단위 `fetchImpl` 목 + E2E `geminiMock`)으로만 검증 | `tests/unit/rev07Quality.test.ts` · `tests/e2e/u18` |
| **물리 iOS/Android 실기** | **NOT RUN** — Chromium 390×844(터치) 지표만 | `u18` mobile compact test · `u06`/`u13` |
| **PO/오너 승인 · 머지** | **NOT RUN** — Draft PR #7 유지, `main`·Pages·Releases·`.github/workflows/` 미변경 | 브랜치 상태 |

### Step 1 — 실제 아트워크 품질

**의미 정합 감사(REV06 템플릿 전수 + 기존 카탈로그 스팟체크)**

| 템플릿 | REV06 이전(문제) | REV07 이후(수정) |
| --- | --- | --- |
| KŌRI 포스터·SNS·상세 광고 (3종) | 캔들 사진 + `50ml · EAU DE PARFUM` · `₩98,000` 혼용 | 캔들 사진에 맞춰 **220g 소이 캔들 · 45시간 연소 · SOY WAX CANDLE · ₩58,000** + 캔들 케어 문구(첫 연소 2시간·심지 5mm) |
| KŌRI 브랜드 제안 덱 (5p) | `50ml`·`프래그런스`·세럼 언급 잔존 | `고요함을 담은 소이 캔들` · `미니 캔들 재구매` · `캔들 전용 박스와 리본` · `220g·90g 동시 테스트` |
| 카탈로그 메타 (KŌRI) | 프롬프트·키워드·스타일이 향수/EDP | 캔들·소이 캔들 키워드/프롬프트로 교체 (`향수` 키워드 제거) |
| NOIR 사운드바 광고 | 추상 그래픽이 사운드바 자리에 | 신규 `rev07-soundbar` 실사진(월넛 콘솔 위 사운드바) |
| 스피커 스펙 상세 | 추상 그래픽 | 신규 `rev07-speaker-sphere` 스피어 스피커 실사진 |
| STUDIO MORU 덱 공간 쇼케이스(신규) | — | `빛이 머무는 거실, 한남` 문구에 맞는 신규 `rev07-interior-living` 채광 좋은 거실 사진 + 하단 명암 패널 + 페이지 번호 다크 크림슨 |

- **AURORA 포스터**: `부제 스크림` 둥근 사각형(#0F0918 0.82, 486×146 @ 64,594 — 병 가장자리 침범) 삭제 → 부제·타입 라인을 왼쪽 여백(x 84–484, 병 시작 ≈ x 505)으로 정리. 실제 `aurora.jpg` 화소로 박스 내 최소 WCAG 대비 **5.60:1(부제 #FFF8EE) / 5.81:1(타입 라인 #FFF3E2) ≥ 4.5 AA** (E2E `u17` 실측). 모든 글자·도형·배경 사진은 개별 편집 레이어 유지.
- **라이브러리 314 → 364종**: 신규 HD2Lab 오리지널 50종 — 산업 사진 30종(8개 산업군, 서로 다른 30개 피사체·30개 해시, webp 짧은 변 800px) + `차트` 선반 12종(800² 투명 PNG) + 아이콘 8종. 제3자 스톡·워터마크·글자·로고 0, 색 바꾼 복제 0. `docs/EXAMPLE_ASSETS.md` §11·`docs/licenses/CC0-1.0-HD2Lab-REV07.txt`에 파일별 SHA-256 기록.
- **멀티페이지 덱 34 → 38슬라이드**: 피치덱 `경쟁 비교`(비교표 4행×4열, 모든 셀 텍스트 레이어) · 런치덱 `런치 플로우`(단계 박스 4 + 판단 노드 + YES/NO 분기선 + 핵심 지표 바) · 연간리포트 `대표의 편지`(에디토리얼 2단 편지 + 서명) · 모루 포트폴리오 `공간 쇼케이스`(풀블리드 사진 + 명암 패널) — 전부 개별 편집 레이어.

### Step 2 — 모바일·PC 에셋 선택 단순화 (before → after 실측)

| 지표 | before | after |
| --- | --- | --- |
| 모바일 228px 컴팩트 시트 — 화면 안에 실제 보이는 에셋 카드 | **0장** (첫 카드 top 895, 패널 바닥 844 밖) | **4장** (첫 카드 top 747–836, 썸네일 4개 즉시 노출) |
| 모바일 컴팩트 — 첫 썸네일 보임 | false | **true** |
| 모바일 컴팩트 — 헤더 구성 | 탭 + 검색 + 3줄 칩 | **한 줄 툴바**(분류 셀렉트 + 슬림 검색) · 칩은 펼침 시 노출 |
| 모바일 캔버스 겹침 (compact / expanded) | 0 / 0 px | **0 / 0 px** (drawerH 228 / 540) |
| 추가·교체 후 모바일 동작 | 에셋 탭이 편집 패널에 남음 | **컴팩트 시트 자동 닫힘 → 캔버스 복귀** (펼침 상태는 유지) |
| PC 카드 높이 | 160 px | **115–119 px** (4열 밀도↑, 화면당 12 → 15장) |
| PC 카드 메타 텍스트(해상도·분류 반복) | 있음 | **없음** (툴팁·aria-label로 이전) |
| PC 카드 버튼 문구 | `캔버스에 추가` (긴 텍스트) | **아이콘 `+`(툴팁/aria-label)** + 선택 이미지 컨텍스트 시 `교체` 배지·버튼 |
| 선택 이미지 교체 라벨 | `선택 이미지 교체` | **`교체`** (힌트 바: “선택한 이미지 배경 아트 · 썸네일을 누르면 이 레이어가 교체돼요”) |
| 라이브러리 총계 | 314 | **364** (`차트` 선반 추가) |

### Step 3 — AI 자가 점검·개선 계약 (선택)

- `src/ai/critique.ts`: 선택적 `generate → render → observe → refine` — ① 실제 문서 렌더 프리뷰(Fabric PNG 720px, 모델에 이미지 첨부) ② 결정론적 계측(`reviewDocumentLayout` 레이아웃/대비/PPI + 글꼴 로드 체크 `browserFontCheck`) ③ 모델은 미학·의미·구성·목적만 판단(`verdict keep|refine`, `critique`, `issues`) ④ 필요 시 `toolCalls`(`search_library`, `search_fonts` 최대 4회) → 실제 라이브러리·OFL 글꼴 검색 결과를 한 번의 후속 호출로 전달 ⑤ `operations`는 기존 편집 플랜 적용기로 최소 수정(`update_layer`, `add_layer`, `use_library_asset`, `regenerate_image` 등).
- **예산**: 기본 꺼짐. 켜면 초안당 텍스트 호출 최대 2회(검사 + 도구 후속 1회), 이미지 재생성 최대 1회, 라운드 1회. `keep` 판정은 정상 답(0건 수정). 하드코딩 좌표·강제 재작성·시나리오 상수 없음 — 모델이 준 연산만 적용. 취소(`AbortSignal`)·오류 시 완성된 초안을 그대로 반환. 토큰 사용량(`usageMetadata`)·호출 수를 `CritiqueBudgetReport`로 기록.
- **UI**: 홈 작성란 아래 `AI 자가 점검·개선` 스위치(`auto-refine-toggle`, localStorage 유지) + 설정 `생성 품질` 체크박스. 결과는 어시스턴트 말풍선에 `AI 자가 점검: 유지 — …` 또는 `AI 자가 점검: N건 다듬음 (…)`로 표시. 진행 상태 `stage`에 ‘AI 자가 점검 중’.
- **캠페인 절약 유지**: 공유 아트디렉션 캠페인(15→3 호출) 경로는 그대로이며 자가 점검 기본 꺼짐에서 텍스트 1 + 이미지 1(단일 초안) 등 기존 호출 수 불변(E2E `u18`에서 OFF 시 critique 요청 0건 실측).
- **PDF 정직성**: 내보내기 PDF 선택 시 `export-pdf-note`로 “현재 페이지를 고해상도 래스터로 담음(한글 글꼴 임베드 없음) · 편집 가능한 벡터는 SVG(현재 페이지) · 실제 텍스트·벡터 PDF는 향후 로드맵”을 명시.

### PASS / FAIL / NOT RUN

- **PASS**: 위 검증 표 전체 항목(typecheck·unit 144·build·E2E 53·PII 0·왕복 편집/저장/내보내기·before/after 지표).
- **NOT RUN**: Live BYOK Gemini(실 키 없음 — 합성 전송으로 계약만 검증), 물리 iOS/Android 실기, PO 승인·`main` 머지·Pages/Releases 배포(경계상 미수행).
- **남은 한계**: ① PDF는 여전히 래스터(향후 실제 텍스트/벡터 PDF) ② 자가 점검은 라운드 1회·텍스트 2회 상한 ③ 라이브러리 사진 30종은 AI 이미지 도구로 HD2Lab용 생성(제3자 스톡 아님) ④ 기존 카탈로그의 `aura-fragrance-sns` 등 초기 템플릿 일부는 여전히 기존 아트 세트를 재사용(AURORA 계열은 기존 향수 사진·문구가 서로 일치).
