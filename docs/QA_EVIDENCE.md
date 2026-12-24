# QA 증거 기록 — WO-PKP0027-R10-0001-REV00 (Phase D)

- 실행일: 2026-12-24 (KST)
- 브랜치/기준: `feat/r10-mvp-ai-design-studio` (Draft PR, `base: main`)
- 환경: Node.js v22.16.0 · npm 10.9.2 · Vite 8.4.5 · TypeScript 5.9.3 · Vitest 5.1.2 · Playwright 1.65.1(헤드리스 Chromium 159 / chromium-headless-shell-1255) · Linux 샌드박스
  - 샌드박스 전용 실행 환경: `PLAYWRIGHT_BROWSERS_PATH=/workspace/.pw-browsers`, `LD_LIBRARY_PATH=/workspace/.libs` (시스템에 없는 NSS/NSPR 라이브러리)
- 실행 로그: `/workspace/work/pkpilot0027/logs/{typecheck,unit,build,e2e}.log`
- 산출물: `/workspace/work/pkpilot0027/screenshots/` · `/workspace/work/pkpilot0027/exports/`

## 1. 명령 결과 요약

| 항목 | 명령 | 결과 |
| --- | --- | --- |
| TypeScript | `npm run typecheck` (`tsc --noEmit`) | **PASS** (오류 0) |
| 단위 테스트 | `npm run test` (`vitest run`) | **PASS — 6 files / 42 tests passed** |
| 프로덕션 빌드 | `npm run build` (`tsc --noEmit && vite build`) | **PASS** (`dist/` 5.3MB, 정적 자산 130개 — 번들 글꼴 subset 포함) |
| E2E | `npx playwright test` (`webServer: vite preview`) | **PASS — 14 tests: 10 passed, 4 skipped** (스킵 4건은 `testInfo.project.name` 가드로 desktop/mobile 프로젝트에 각각 한 번씩만 실행되도록 한 의도적 스킵) |

E2E 실행 목록(최종 실행):

| # | 프로젝트 | 테스트 | 결과 |
| --- | --- | --- | --- |
| 1 | desktop | U01 Mock AI 초안 생성 (1:1·16:9·4:5) | ✓ 25.3s |
| 2 | desktop | U02 수동 편집·Undo/Redo (API 키 없음) | ✓ 25.8s |
| 3 | desktop | U03 브랜드 키트·AI 재디자인·오류 보존 | ✓ 25.0s |
| 4 | desktop | U04 원본 보존 리사이즈·PNG/SVG/PDF | ✓ 24.0s |
| 5 | desktop | U05 IndexedDB 저장·복구·패키지 왕복 | ✓ 24.9s |
| 6 | desktop | U06 evidence (AI 미리보기·내보내기·브랜드 패널 화면) | ✓ 22.9s |
| 7 | desktop | U06 mobile 테스트 | – (project 가드) |
| 8 | desktop | U06 desktop 1440×900 | ✓ 22.9s |
| 9 | desktop | U06 mobile 테스트 | – (project 가드) |
| 10 | desktop | U07 네트워크·BYOK 키 격리 | ✓ 26.7s |
| 11 | mobile | U06 desktop 테스트 | – (project 가드) |
| 12 | mobile | U06 evidence mobile (390×844 AI 미리보기) | ✓ 22.7s |
| 13 | mobile | U06 desktop 테스트 | – (project 가드) |
| 14 | mobile | U06 mobile portrait 390×844 + landscape 844×390 | ✓ 28.2s |

단위 테스트 파일:

| 파일 | 검증 내용 |
| --- | --- |
| `tests/unit/schema.test.ts` (7) | strict 스키마 — 알 수 없는 필드·HTML 주입 필드·중복 ID·범위 밖 아트보드·비허용 색/글꼴/crop 거부, `#RGB` 정규화, 비이미지 data URL 패키지 거부 |
| `tests/unit/documentOps.test.ts` (10) | 레이어 생성/패치 클램프(제어문자 제거 포함), crop 정규화, 추가·삭제·복제·재정렬, 정렬(선택/아트보드), 그룹/해제, `resizeCopy`(원본 불변·균등 스케일·가운데 정렬·아트보드 한계), `scaleDocumentForRender`, 브랜드 로고 비율 |
| `tests/unit/ai.test.ts` (14) | 프롬프트에 프롬프트·용도·아트보드·브랜드 정보만 포함(키·자산 없음), 코드펜스/산문 JSON 추출, 스키마 위반 거부(script·src 필드), 좌표 클램프·글꼴 allow-list, Mock 3비율(1:1/16:9/4:5) 결정적 초안, 공급자별 엔드포인트·헤더·바디(키는 URL에 없음), 401/403/429/네트워크/취소 오류 매핑과 키 마스킹 |
| `tests/unit/package.test.ts` (4) | 참조 자산·연결 브랜드 키트만 포함, JSON 왕복, 변조 패키지 거부, 충돌 ID 재매핑(기존 데이터 불변), 동일 자산 재사용 |
| `tests/unit/svg.test.ts` (4) | 텍스트 줄바꿈 측정, 도형·텍스트 벡터 직렬화, 숨김 레이어 제외, XML 이스케이프, 이미지 data URL + clipPath crop, 빈 슬롯 경고·`IMAGE SLOT` 자리 표시자, `<script>`/`foreignObject` 없음 |
| `tests/unit/idb.test.ts` (3) | IndexedDB 저장·재로드, 패키지 가져오기 단일 트랜잭션, 쓰기 실패 시 기존 레코드 보존 |

## 2. U01~U07 결과표

증거 등급 표기: **Mock** = 네트워크 없는 Mock 어댑터 / **Live-path(모의 응답)** = 실제 공급자 요청 코드 경로를 Playwright 라우트 가로채기로 모의 응답해 검증 / **실모델 Live** = 실제 API 키로 실공급자 호출 / **물리 실기** = 실제 iOS/Android 기기.

| 기준 | 검증 내용 | 결과 | 증거 등급 | 증거 |
| --- | --- | --- | --- | --- |
| **U01** | Mock 초안 생성 3비율(1:1 1080², 16:9 1600×900, 4:5 1080×1350). 미리보기 모달의 `Mock · 개발/테스트 전용` 배지, 미리보기 이미지 비율 일치, 레이어 5개 이상(제목 텍스트·이미지 슬롯·도형), 적용 후 텍스트 레이어 실제 편집(내용·글자 크기 64), `마지막 생성: Mock`, 외부 요청 0, 콘솔 오류 0 | **PASS** | Mock | `tests/e2e/u01-ai-mock.spec.ts` · `screenshots/u06-desktop-ai-preview-1440x900.png` |
| **U02** | 키 없이 수동 편집: 텍스트 추가/내용/크기 96/굵기 800/색 `#FF3366`, 사각형 추가 후 캔버스 드래그(이동량 오차 < 8px/zoom), `Delete`→Undo→Redo→Undo, Ctrl+클릭 다중 선택·그룹/해제(그룹 멤버 클릭 시 2개 선택), 아트보드 기준 가로 가운데 정렬, 순서 맨 앞/맨 뒤, 복제(`제목 복사`), 잠금 후 드래그 무시·해제, 아트보드 배경 `#DDEEFF`, 외부 요청 0, 콘솔 오류 0 | **PASS** | 실브라우저(로컬) | `tests/e2e/u02-manual-edit.spec.ts` |
| **U03** | 브랜드 키트 생성·색상 `#123456` 추가·로고(PNG) 업로드·로고 레이어 삽입(`logo-120x60.png` 자산 연결)·선택 텍스트에 브랜드 색 적용·아트보드 적용. 선택 레이어 재디자인 미리보기(스코프 `선택 레이어 1개 재디자인`) → 취소 시 문서 동일 → 적용 시 변경 → Undo로 원본 복원. Live 경로 오류 7종: 401/403/429/비JSON/스키마 위반(script 필드 포함)/네트워크 실패/진행 중 취소 → 모두 오류 패널·토스트 표시, 레이어 목록 동일(문서 보존), 오류 문구에 키 미노출. 공급자 외 외부 요청 0 | **PASS** | Mock + Live-path(모의 응답) | `tests/e2e/u03-brand-ai-errors.spec.ts` |
| **U04** | 크기 변경: 16:9 프리셋 → 복제본 `첫 디자인 (1600×900)`, 원본(1080×1080, 레이어 5개) 목록에 보존·재개방 시 동일. 이미지 슬롯에 로컬 PNG 교체·crop 너비 100→80%. PNG 2x `3200×1800`(IHDR 실측 3200×1800, 181,362B), PNG 3x(1:1) `3240×3240`(IHDR 실측 3240×3240, 333,208B). SVG `viewBox 0 0 1600 900`(다음 절), PDF `1200×675 pt`(MediaBox 실측 `0 0 1200. 675.`, landscape, 이미지 1개, 195,533B). 실패·콘솔 오류 0, 외부 요청 0 | **PASS** | 실브라우저 + 실제 파일 검증 | `tests/e2e/u04-resize-export.spec.ts` · `exports/sample-*` |
| **U05** | 자동 저장 후 새로고침 → 레이어·텍스트 내용·글자 크기 120·이미지 자산(`photo-240x120.png`) 복구. `.hd2design.json` 내보내기(42,717B): format/version/schemaVersion·레이어 목록·자산 data URL·브랜드 키트 포함. 새 프로젝트(`배너 16:9`) 후 패키지 가져오기 → 동일 레이어·텍스트·자산 복구, 프로젝트 3개 보존. 잘못된 패키지 가져오기 → 오류 토스트(`기존 데이터는 그대로 유지`)·레이어·프로젝트 수 불변 | **PASS** | 실브라우저(IndexedDB) | `tests/e2e/u05-persistence-package.spec.ts` · `exports/roundtrip.hd2design.json` |
| **U06** | PC 1440×900: 3분할·헤더 56px·헤더 1행·아이콘 버튼 전부 접근 이름 보유·overflowX 0·라이트/다크 전환(`data-theme`, `color-scheme`, `theme-color #0B1020`, `localStorage['hd2-theme']`). Mobile(iPhone 13 지표, Chromium): 세로 390×844 — 헤더 52px·1행·overflowX 0, 좌측 드로어→텍스트 추가→자동 닫힘, 우측 하단 시트 자동 열림, **CDP 터치 드래그**(이동량 오차 허용 14px) 및 **터치 코너 리사이즈**(너비·높이 증가), 가로 844×390 — 1행·overflow 0·드로어 동작. 콘솔 오류 0·pageerror 0·외부 요청 0 | **PASS** (에뮬레이션) | 실브라우저 PC + Chromium 모바일 에뮬레이션 / **물리 실기 NOT RUN** | `tests/e2e/u06-viewports.spec.ts` · `tests/e2e/u06-evidence.spec.ts` · `screenshots/*` |
| **U07** | 초기 로드 후 수동 편집·저장·PNG/SVG/PDF 내보내기·패키지 내보내기 동안 **외부 요청 0**. OpenAI 선택·키 입력 후에도 `초안 생성` 전까지 외부 요청 0.localStorage·IndexedDB·콘솔·본문 텍스트·PNG/SVG/PDF/패키지 파일 어디에도 키 없음. `이 탭 세션에만 보관` 켜면 sessionStorage에만 저장(로컬·DB 미포함), 끄면 제거·새로고침 시 공급자 Mock으로 초기화(키 필드 없음). `초안 생성` 1회 → `https://api.openai.com/v1/chat/completions` **정확히 1건**만 외부 요청, Authorization 헤더 `Bearer <key>`, 본문 URL·바디에 키 없음, 본문에 프롬프트·용도·아트보드·브랜드만 포함(프로젝트 이름·로컬 이미지·다른 레이어 텍스트 없음). Live-path 모의 응답으로 미리보기(`Live · OpenAI`)→적용→레이어 편집 확인. 새로고침 후에도 외부 요청 증가 없음 | **PASS** | Live-path(모의 응답) / **실모델 Live UAT NOT RUN** | `tests/e2e/u07-network-security.spec.ts` · `exports/u07-*` |

## 3. 실제 생성된 내보내기 파일 (검증 실측)

| 파일 | 형식 | 실측 | 크기 | 검증 |
| --- | --- | --- | --- | --- |
| `exports/sample-16x9-2x.png` | PNG 2x (16:9 복제본, 로컬 이미지 + crop 80%) | 3200 × 1800 px | 181,362 B | PNG 시그니처·IHDR 폭/높이, 20KB 초과 |
| `exports/sample-1x1-3x.png` | PNG 3x (원본 1:1) | 3240 × 3240 px | 333,208 B | PNG 시그니처·IHDR |
| `exports/u06-evidence-2160x2160.png` | PNG 2x (1:1) | 2160 × 2160 px | 181,399 B | IHDR |
| `exports/sample-16x9.svg` | SVG (16:9) | `width/height 1600×900`, `viewBox 0 0 1600 900` | 41,126 B | 벡터 요소 `<text>`2·`<tspan>`3·`<rect>`4·`<ellipse>`1, `<image href="data:image/png;base64,…">`1, `<clipPath>`2, `preserveAspectRatio="none"`, 한글 텍스트 포함, `<script>`/`foreignObject` 없음 |
| `exports/sample-16x9.pdf` | PDF (16:9, 2x 래스터) | MediaBox `0 0 1200. 675.` pt · landscape · 1페이지 · `/Subtype /Image` 1 | 195,533 B | `%PDF-` 헤더, MediaBox 1200×675(=1600×0.75, 900×0.75), `/Count 1` |
| `exports/u07-no-key.pdf` | PDF (1:1) | MediaBox `0 0 810. 810.` pt | 112,114 B | MediaBox = 1080×0.75 |
| `exports/roundtrip.hd2design.json` | 패키지(왕복용, 사진 자산 포함) | — | 42,717 B | 패키지 스키마·자산 data URL 포함 |
| `exports/u07-no-key.hd2design.json` | 패키지(키 입력 전) | — | 4,005 B | 키 미포함 |
| `exports/u07-with-key.hd2design.json` | 패키지(키 입력 후) | — | 4,005 B | 키 문자열 미포함(바이트 검색) |
| `exports/u07-with-key.svg` | SVG(키 입력 후) | — | 3,464 B | 키 문자열 미포함 |
| `exports/invalid-package.hd2design.json` | 잘못된 패키지(거부 검증용) | — | 62 B | 가져오기 오류·기존 데이터 보존 확인용 |

> SVG 텍스트는 시스템 글꼴 스택(`"Noto Sans KR Variable", "Noto Sans KR", …`)을 참조하므로 뷰어의 글꼴에 따라 줄바꿈·자형이 달라질 수 있습니다. 이 사실은 SVG `<desc>`와 UI 경고에도 적힙니다. PDF는 한글 글꼴 임베드를 피하기 위해 고해상도 래스터(기본 2x)로 페이지에 배치합니다.

## 4. 스크린샷 (`/workspace/work/pkpilot0027/screenshots/`)

| 파일 | 해상도(실제 픽셀) | 내용 |
| --- | --- | --- |
| `u06-desktop-1440x900.png` | 1440×900 | PC 3분할 기본 화면 |
| `u06-desktop-selection-1440x900.png` | 1440×900 | 텍스트 레이어 선택 + 속성 패널 |
| `u06-desktop-dark-1440x900.png` | 1440×900 | HD2Lab 다크 테마(Navy & Lavender) |
| `u06-desktop-ai-panel-1440x900.png` | 1440×900 | AI(BYOK) 패널 |
| `u06-desktop-ai-preview-1440x900.png` | 1440×900 | Mock 초안 미리보기 모달 |
| `u06-desktop-export-dialog-1440x900.png` | 1440×900 | 내보내기 대화상자 + 실제 PNG 결과 표시 |
| `u06-desktop-brand-1440x900.png` | 1440×900 | 브랜드 키트 패널 |
| `u06-mobile-portrait-390x844.png` | 1170×2532 (CSS 390×844, DPR 3) | mobile 세로 기본 |
| `u06-mobile-portrait-drawer-390x844.png` | 1170×2532 | 좌측 도구 드로어 |
| `u06-mobile-portrait-sheet-390x844.png` | 1170×2532 | 우측 하단 시트(속성) |
| `u06-mobile-portrait-edited-390x844.png` | 1170×2532 | 터치 이동·리사이즈 후 |
| `u06-mobile-portrait-ai-preview-390x844.png` | 1170×2532 | mobile AI 미리보기 모달 |
| `u06-mobile-landscape-844x390.png` | 2532×1170 (CSS 844×390) | mobile 가로 |
| `u06-mobile-landscape-drawer-844x390.png` | 2532×1170 | mobile 가로 드로어 |
| `og-image-1200x630.png` | 1200×630 | OG 카드(`public/og-image.png` 사본) |

## 5. NOT RUN · 알려진 한계

- **실모델 Live UAT (실제 API 키로 OpenAI/Anthropic/Gemini 호출)**: NOT RUN. 요청/응답 계약·오류 매핑은 단위 테스트와 Playwright 라우트 모의 응답으로 검증했으나, 실제 공급자 계정·키·CORS 동작은 PO가 실키로 확인해야 합니다.
- **물리 iOS/Android 기기 실기**: NOT RUN. Playwright Chromium + iPhone 13 지표 + CDP 터치 이벤트로 세로/가로·드래그·코너 리사이즈를 검증했습니다.
- **GitHub Pages 실배포**: NOT RUN (워크플로 미등록·Pages 설정 변경 안 함). `docs/ci.yml.example` 참고.
- **SVG 뷰어별 글꼴 대체**: `<text>` 요소는 뷰어 글꼴을 사용하므로 다른 환경에서 줄바꿈·자형 차이가 있을 수 있음(문서에 명시).
- **PDF 벡터 아님**: PDF는 한글 글꼴 임베드 대신 고해상도 PNG 래스터를 페이지에 배치. 벡터 결과물은 SVG.
- **오프라인 새로고침**: 초기 정적 로드 이후 편집·저장·내보내기는 네트워크 없이 동작하지만, 서비스 워커는 구현하지 않아 오프라인 상태에서의 새로고침은 지원 범위 밖입니다.
- **번들 글꼴**: OFL `Noto Sans KR Variable` 1종. `Noto Serif KR`·`Pretendard` 등은 시스템 글꼴 스택으로 폴백합니다. 샌드박스(headless Chromium)의 시스템 한글 글꼴은 안티앨리어싱이 거친 비트맵처럼 렌더되어, 번들 글꼴을 쓰는 `Noto Sans KR` 텍스트가 스크린샷·내보내기에서 가장 선명하게 보입니다.
