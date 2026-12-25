# QA 증거 기록 — WO-PKP0027-R10-0002-REV00 (R1.0 AI-first 재설계)

- 실행일: 2026-12-26 (KST)
- 이슈/브랜치: `HyangDan2/PKPilot0027#3` · `feat/r10-ai-first-redesign` (Draft PR, `base: main`, 기준 `f36f18deb323f616dfc5c3770efd81cd48ebdcf8`)
- 환경: Node.js v22.20.0 · npm 10.x · Vite 8.4.x · TypeScript 5.9.3 · Vitest 5.1.2 · Playwright 1.65.1(헤드리스 Chromium) · Linux 샌드박스
  - 샌드박스 전용: `PLAYWRIGHT_BROWSERS_PATH=/workspace/.pw-browsers`, `LD_LIBRARY_PATH=/workspace/.libs`
- 실행 로그: `/workspace/work/pk27-r10-0002-evidence/logs/{typecheck,unit,build,e2e}.log`
- 산출물: `/workspace/work/pk27-r10-0002-evidence/screenshots/` · `/workspace/work/pk27-r10-0002-evidence/exports/`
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
