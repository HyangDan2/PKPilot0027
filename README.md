# HD2Lab | AI Design Studio — PKPilot0027 (R1.0 AI-first · REV02 PREMIUM FE & 24 TEMPLATES)

> 디자인 프로그램을 배우지 않고, **AI에게 디자인을 맡기는** 브라우저 로컬 · BYOK 디자인 앱.
> 첫 화면에 “무엇을 만들까요?” 입력창 하나. 말하면 시안이 나오고, 대화로 고치고, 한 번에 내려받습니다.

- 작업 근거: `HyangDan2/PKPilot0027` 이슈 `#3` — `WO-PKP0027-R10-0002 REV00` → `REV01` (DESIGN FIRST / UX 최소화 교정) → **`REV02` (PREMIUM FRONTEND & TEMPLATE STUDIO EXECUTE)**
- 작업 브랜치: `feat/r10-ai-first-redesign` (Draft PR #4, `base: main`, `f36f18d`에서 분기)
- 상태: REV00 구현 + REV01 교정 + **REV02 프리미엄 FE·24종 템플릿 스튜디오** 완료, 자체 검증 PASS. **`main` 병합, Pages 교체, Release/태그, `.github/workflows/` 변경은 하지 않았습니다(별도 PO 승인 필요).**

| 첫 화면 (PC 1440×900) | 결과+대화 (PC) | 첫 화면 (Mobile 390×844) | 결과+하단 입력 (Mobile) |
| --- | --- | --- | --- |
| ![Home](docs/screenshots-r10-home-desktop.png) | ![Studio](docs/screenshots-r10-studio-desktop.png) | ![Home mobile](docs/screenshots-r10-home-mobile.png) | ![Studio mobile](docs/screenshots-r10-studio-mobile.png) |

## R1.1 → R3.0 요약 (브랜치 `feat/r11-r30-creative-studio` · Draft PR · `main` 무변경)

이슈 `HyangDan2/PKPilot0027#5` 지시(`0027 3.0까지 완수해`)로 **R1.0 위에 R1.1 → R2.0 → R3.0**을 로컬 우선·BYOK 원칙 그대로 쌓았습니다. 서버·계정·과금·클라우드 없음.

| 단계 | 결과물 |
| --- | --- |
| **R1.1 디자인 라이브러리 · 편집기** | 템플릿 **124종**(R1.0 24 + 신규 큐레이션 100, 11개 선반) · 갤러리 검색/카테고리/비율 필터/즐겨찾기/빠른 미리보기 · 디자인 토큰(팔레트 10·폰트 페어링 9·밀도 3) · 스냅 가이드 · 빠른 정렬 · 레이어 순서/복제/표시/잠금/삭제 |
| **R2.0 AI 디자인 에이전트 · Brand Studio** | 브랜드 키트(역할 색·팔레트·글꼴·톤 메모·로고) 원클릭 적용(잠긴 레이어 불변, Undo 1회) · 에이전트: 브리프→3방향(BYOK Gemini)/부분 수정 · 키 없으면 **로컬 카탈로그 3안·오프라인 팔레트 추출**로 정직 폴백 · 참고 이미지 외부 전송 동의 게이트 · 비율 재구성(1:1·4:5·16:9·9:16, 레이어 보존) · 캠페인 세트(한 브리프→다중 비율 페이지 1프로젝트) |
| **R3.0 프로덕션 스위트** | 다중 페이지 문서 엔진(schema v2, 기존 v1 자동 마이그레이션 · 페이지 스트립) · 내보내기: 1×/2×/3× · PNG 투명 배경 · **다중 페이지 PDF(페이지별 규격·블리드·재단 표시)** · 배치 **ZIP**(전 페이지 PNG+manifest) · 프로젝트 매니저 · 로컬 에셋 라이브러리 · 프로젝트 JSON 패키지 v2 |

![R1.1–R3.0 신규 템플릿 100종 콘택트 시트](docs/template-contact-sheet-r11-r30.jpg)

- 검증: `tsc --noEmit` 0 · Vitest **12 files / 99 tests** · 프로덕션 빌드 · Playwright E2E **14 files / 32 tests** (데스크톱 29 + 모바일 3) PASS. 상세·실산출물 검증·NOT RUN은 `docs/ROADMAP_PLAN.md` §4, `docs/QA_EVIDENCE.md` R1.1→R3.0 절.
- 정직 표기: Live BYOK Gemini = **NOT RUN**(E2E는 전송 목 계약 검증만) · 물리 iOS/Android = **NOT RUN** · 구조적 변형 템플릿 0(124종 전부 큐레이션, 300/1000 목표 미달).

## 0. REV02 요약 (PREMIUM FRONTEND & TEMPLATE STUDIO)

기능은 늘리지 않고 시각 완성도와 완성형 템플릿에 집중했습니다. 기존 REV01의 번들 폰트·BYOK·저장·렌더러·보안 경계는 그대로입니다(새 서버·AI 엔진·다중 페이지 덱 엔진·협업·계정 없음).

| 영역 | REV02 |
| --- | --- |
| **첫 화면 = 디자인 갤러리** | “무엇을 만들까요?” 한 줄 입력 바로 아래에 **실제 24종 템플릿 갤러리**가 화면의 주인공. 대표 시안 4종(큰 세로 1 + 와이드 1 + 정사각·세로 2) + 용도 필터 6종 + 검색 + 용도별 선반 6줄. 카드는 템플릿 원래 비율 그대로(크롭 0), 압축 WebP 썸네일 지연 로드, 호버 시 “이 템플릿으로 시작”. 최근 작업은 입력 아래 조용한 한 줄. |
| **템플릿 24종** | 6 용도 × 4 디자인 언어: `SNS/홍보 카드`(1:1) · `포스터/행사`(4:5) · `상품·브랜드 광고`(4:5) · `배너`(16:9) · `프레젠테이션 표지`(16:9 단일 캔버스) · `초대·안내 카드`(4:5). 감성·에디토리얼·럭셔리·볼드 네오·네오 레트로·모노크롬·컬러풀·아키텍처·뮤지엄 등 24개 서로 다른 조판·타이포·사진/그래픽 구성. 전부 **편집 가능한 Fabric 레이어**(총 233개: 텍스트 146 · 도형 66 · 사진 21)로 구성, 클릭 시 레이어 id를 새로 발급한 **복사본**이 열립니다. API 키·크레딧 없이 동작. |
| **자산·글꼴** | 사진 21장(자체 생성 원본, `public/templates/art/` 3.66MB) + 썸네일 24장(앱 자체 렌더러, 856KB). 번들 글꼴을 **8종**으로 확장(OFL 1.1, 로컬 woff2·서브셋): Pretendard Variable · Noto Serif KR · Gowun Batang · Black Han Sans · Nanum Pen Script · Playfair Display · Bebas Neue · Space Grotesk. 출처·라이선스 전문: [docs/EXAMPLE_ASSETS.md](docs/EXAMPLE_ASSETS.md), [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md). |
| **스튜디오 FE** | 객체를 누르면 캔버스 위에 **선택 객체 문맥 바**만 떠오름: 글자는 인라인 입력(줄바꿈 유지), 사진은 `이미지 바꾸기`, 도형은 이름 + `속성`, 복제·삭제. 레이어/속성/브랜드 패널은 `편집` 또는 `속성`을 누를 때만. PC 대화 패널 접기 토글, Ctrl/⌘+휠·핀치 확대/축소, 선택 테두리·저장 표시 유지. 모바일은 하단 스택에 문맥 바 + 대화 + 입력. |
| **검증** | TypeScript 0 · Vitest 9 files / 78 tests · 프로덕션 빌드 · Playwright E2E **20 passed** (데스크톱 18 + 모바일 2) — 24종 전수 열기·레이어 무결성, 6개 용도 대표 6종 편집→저장→새로고침→PNG/PDF/SVG. 증거: `/workspace/work/pk27-r10-0002-rev02-evidence/` (`templates/t01…t24`, `contact-sheet-24.png`, `screenshots/rev02-*`, `exports/u09-*`). |

![template 24 contact sheet](docs/template-contact-sheet-24.jpg)

## 0. REV01 교정 요약 (DESIGN FIRST)

| 항목 | REV00 증상 | REV01 교정 |
| --- | --- | --- |
| **한글 폰트** | 첫 화면·스튜디오의 큰 한글 제목이 **비트맵/도트 폴백**으로 렌더 | 원인: `--sans` 스택이 번들 글꼴의 실제 등록 이름(`Noto Sans KR Variable`)을 부르지 않아 시스템 폴백(샌드박스에서는 Unifont 비트맵)으로 떨어짐. → **Pretendard Variable**(SIL OFL 1.1, 전체 한글·굵기 45–920, `src/assets/fonts/PretendardVariable.woff2` 1파일)을 로컬 번들하고 `src/styles/fonts.css`의 정확한 패밀리 이름 `"Pretendard Variable"`을 앱 CSS `--sans`·Fabric 캔버스 `FONT_STACKS`·PNG/PDF/SVG 내보내기·`document.fonts.load` 게이트가 모두 참조. Georgia/Arial/Noto Serif 레이어에도 한글 폴백으로 `Pretendard Variable`을 바로 뒤에 둠. U01 E2E가 `document.fonts.check('700 32px "Pretendard Variable"')`와 계산된 `font-family`을 검증 |
| **시각 디자인** | 보라색 그라데이션·중첩 카드·과한 그림자·장식 뱃지 | 중립 뉴트럴 표면(라이트 `#f6f6f8` / 다크 `#0d0f15`) + 절제된 HD2Lab Iris accent, 넉넉한 여백, 명확한 계층. HD2Lab `.mark`와 Soft Iris / Navy & Lavender 토글 유지. 라이트·다크 모두 실제 캡처 검수 |
| **타이포그래피 체계** | 48px 과대 제목, 작은 힌트 남발 | 제목 26–40px(가변), 본문 13.5–16px, 컨트롤 12.5–13.5px, 일관된 `letter-spacing: -0.01em`·줄간격. 힌트·기술 문구 최소화 |
| **예시 시안** | 손으로 그린 듯한 저품질 벡터(가짜 향수병·컵·이어폰) | 실제 사진 수준의 **자체 제작 정적 아트 3장**(퍼퓸 보틀 스튜디오 사진 · 라떼 오버헤드 사진 · 무선 이어폰 다크 스튜디오 사진) + 그 위에 **편집 가능한 text/shape 레이어 8개씩**. 출처·라이선스는 [docs/EXAMPLE_ASSETS.md](docs/EXAMPLE_ASSETS.md) |
| **홈 UX** | 비율 칩 4개·API 키 안내 문구·예시 뱃지·개발 메타 | “무엇을 만들까요?” 한 줄 입력 + 참고 이미지 아이콘 + `만들기` 버튼, 예시 카드, 조용한 최근 작업만. 비율은 프롬프트에서 자동 추론(`4:5 포스터`·`16:9 배너`·`9:16 스토리`·기본 1:1)하고 채팅/스튜디오에서 변경. 키가 없을 때 `만들기`를 누르면 **단일 설정 안내**(설정 대화상자의 한 줄 콜아웃 + 키 입력칸 포커스)만 표시 |
| **스튜디오 UX** | 시안 카드에 `레이어 8 · 이미지 1 · 1080×1350` 개발 메타, 토스트가 캔버스·확대/축소·입력창을 가림, 모바일 예시 2번째 카드 잘림 | 초안 카드는 미리보기+이름+`이 시안으로 계속`만. 토스트는 상단 크롬 밴드(모바일은 헤더 아래 여백)에 1줄로 도킹 — 캔버스·확대/축소·입력창 비가림. 모바일 예시는 **화면 폭에 맞춘 세로 목록**(가로 잘림 0), 결과 캔버스 + 하단 스택(응답 스트립·남은 시안·입력)은 일반 흐름 배치, 확대/축소는 입력 위 우하단, 편집·다운로드·대화는 bottom sheet |

## 1. 무엇을 만들었나

기존 R1.0 MVP의 **Fabric.js 편집·저장·내보내기 엔진과 문서 계약(schemaVersion 1)**·HD2Lab 공용 테마는 그대로 재사용하고, **편집기 중심 UX를 AI-first로 전면 재설계**했습니다.

| 영역 | 구현 |
| --- | --- |
| **첫 화면** (`HomeScreen`) | “무엇을 만들까요?” 한 줄 입력 · 참고 이미지 아이콘 · `만들기` · **24종 템플릿 갤러리**(대표 시안 4 + 용도 필터 6 + 검색 + 용도별 선반; 누르면 바로 편집 가능한 복사본이 열림) · 최근 프로젝트. 비율 칩·키 안내·설정 폼·기술 문구 없음 |
| **시안 생성** | 한 번의 요청 → Gemini가 디자인 방향(짧은 한국어)과 **완성 시안 1~3개**를 카드로 제공. 카드를 고르면 스튜디오로 이동. 비율은 프롬프트 문구로 자동 추론 |
| **대화형 수정** | 현재 문서(레이어 id 포함)를 이해해 **필요한 변경만 diff로 적용** (`update_layer`·`add_layer`·`remove_layer`·`set_background`·`set_artboard`·`regenerate_image`·`use_reference_image`). 건드리지 않은 레이어·직접 편집·id는 그대로 보존. 전부 새로 만들기는 명시 요청 시만(초안 카드 → 고르면 한 번의 Undo) |
| **직접 편집(선택)** | 객체를 선택하면 캔버스 위 **문맥 바**(글자 인라인 입력 / `이미지 바꾸기` / `속성` / 복제·삭제)만 표시. 더 필요할 때만 헤더 `편집` 버튼으로 패널 열기(PC: 우측 패널 / Mobile: bottom sheet). 레이어·속성·브랜드 키트 + 텍스트/도형/이미지 추가, 캔버스 드래그·리사이즈·텍스트 인라인 편집, 정렬·그룹·순서·잠금·복제, Undo/Redo(60단계) |
| **다운로드/저장** | 헤더 `다운로드` 버튼 → **PNG(2배) · PDF · SVG** 형식 선택만. IndexedDB 자동 저장(320ms 디바운스) → 새로고침 후 첫 화면 “최근 작업”에서 재개방(대화 기록 복원). `.hd2design.json` 패키지 저장/가져오기는 설정 대화상자로 이동 |
| **AI 연결(설정)** | 별도 `설정` 대화상자: Gemini API 키(BYOK) · 탭 세션 보관 · 모델 · 프로젝트 파일. 키가 비어 있으면 상단에 “AI로 만들려면 Gemini API 키를 한 번만 넣어 주세요” 한 줄 콜아웃. **Mock 등 개발용 컨트롤 없음** |
| **생성·편집 엔진** | Gemini 공식 `generateContent` BYOK: 텍스트 모델(`gemini-3.8-flash`)로 설계 JSON, 이미지 모델(`gemini-3.1-flash-image`)로 **실제 이미지**를 생성해 독립 `image` 레이어로 저장. 참고 이미지도 독립 레이어 |
| **타이포그래피** | 번들 글꼴 **8종**(전부 SIL OFL 1.1, 로컬 woff2 서브셋): Pretendard Variable · Noto Serif KR · Gowun Batang · Black Han Sans · Nanum Pen Script · Playfair Display · Bebas Neue · Space Grotesk. DOM·Fabric 캔버스·PNG/PDF/SVG 모두 같은 패밀리 이름을 사용하고, 렌더 전 `document.fonts` 로딩을 보장 |
| **PC UX** | 대화 패널(좌) + 결과 캔버스(중앙, 중립 스테이지) + 요청 시 편집 패널(우). 상단 단일 행 헤더(`편집`·`다운로드`는 아이콘+라벨) |
| **Mobile UX** | 결과 캔버스 + 하단 스택(응답 스트립·남은 시안·입력). 편집·다운로드·대화 기록은 bottom sheet. 예시는 화면 폭에 맞춘 세로 목록. 390×844·844×390 가로 overflow 0 |
| **HD2Lab 공용 브랜드** | `.mark` 듀얼 스큐 로고 · Soft Iris / Navy & Lavender 토큰 · `hd2-theme` 슬라이드 토글 유지 (`docs/BRAND_PROVENANCE.md`) |

### 기존 엔진에서 재사용한 것
- `src/domain/schema.ts` 문서 계약(schemaVersion 1, strict zod), `documentOps`, `package`, `assetIntegrity`, `svgExport`
- `src/editor/fabricSync.ts`, `exporters.ts`(PNG/PDF/SVG + 출력 상한 24M px·8192px), `src/db/idb.ts`
- `PropertiesPanel` · `LayersPanel` · `BrandPanel` · `CanvasStage` · `ThemeSlideToggle` · 공용 UI/아이콘/토큰

### 새로 설계한 것
- `src/ai/gemini.ts` — 공식 Gemini text/image 계약(요청 빌더·응답 파서·오류 매핑·키 마스킹)
- `src/ai/planSchema.ts` · `src/ai/plan.ts` · `src/ai/prompt.ts` · `src/ai/engine.ts` — 생성 플랜/편집 diff 스키마, 유연한 레이어 구성 프롬프트, 이미지 생성 오케스트레이션
- `src/styles/fonts.css` + `src/assets/fonts/PretendardVariable.woff2` — 로컬 번들 한글 가변 글꼴(OFL 1.1)
- `src/examples/` — 자체 제작 사진 아트 + 편집 가능한 레이어 8개씩의 예시 3종
- `HomeScreen` · `Studio` · `Composer` · `ChatThread` · `EditDrawer` · `ExportMenu` · `SettingsDialog` · `useIsMobile`
- `store.ts` AI-first 상태(첫 화면/스튜디오, 대화·초안 카드·채팅 영속화 `kv:chat:<projectId>`, 편집 패널/모바일 시트, 단일 클릭 export)

## 2. 빠르게 실행하기

요구 환경: Node.js 22+, npm.

```bash
npm install
npm run dev        # http://127.0.0.1:4179/ (Vite dev)
npm run build      # tsc --noEmit && vite build → dist/
npm run preview    # dist 정적 미리보기 (http://127.0.0.1:4179/)
npm run typecheck  # tsc --noEmit
npm run test       # Vitest 단위 테스트 (71개)
npm run test:e2e   # Playwright E2E (데스크톱 16 + 모바일 2 = 18개)
npm run verify     # typecheck + unit + build
```

- E2E는 `npm run build` 후 실행합니다. 스크린샷·다운로드 증거는 `PK27_OUT`(없으면 샌드박스 `/workspace/work/pk27-r10-0002-rev02-evidence`, CI는 `.qa-evidence`)에 저장됩니다.
- 템플릿 썸네일·원본 렌더: `node tools/thumbs/render.mjs --mode thumbs` (→ `public/templates/thumbs/*.webp`) / `--mode full` (→ 증거 `templates/t01…t24-*.png`).
- OG 카드 재생성: `node tools/make-og.mjs` → `public/og-image.png`
- 예시 사진 아트는 자체 제작 정적 샘플입니다([docs/EXAMPLE_ASSETS.md](docs/EXAMPLE_ASSETS.md)). 구 REV00의 손그림 SVG 생성기(`tools/examples-art.mjs`)와 `@fontsource-variable/noto-sans-kr` 번들은 제거했습니다.

## 3. 사용 흐름

1. **첫 화면**: “무엇을 만들까요?”에 원하는 디자인을 한 줄로 적고(예: “겨울 향수 신제품 포스터를 우아하게”), 필요하면 참고 이미지를 붙이고 `만들기`. 비율은 문구에 따라 자동(4:5 포스터 · 1:1 광고 · 16:9 배너 · 9:16 스토리, 기본 1:1).
2. **시안 선택**: AI가 방향 설명과 완성된 시안 카드(미리보기·이름)를 보여 줍니다. 카드를 누르면 스튜디오로 이동. 키가 없다면 `만들기`를 누른 순간 설정 대화상자와 한 줄 키 안내가 열립니다.
3. **대화로 수정**: “어떻게 바꿀까요?” 입력에 “제목을 ‘겨울 한정판’으로 바꿔줘”, “배경을 밝게”, “선택한 글자 색을 바꿔줘”, “4:5 비율로 바꿔줘”, “사진 분위기를 바꿔줘”, “처음부터 완전히 새로 만들어줘”. 필요한 부분만 바뀌고 직접 편집한 레이어는 유지됩니다.
4. **직접 편집(선택)**: 헤더 `편집` → 레이어/속성/브랜드 패널(모바일은 bottom sheet). 캔버스에서 드래그·크기·회전, 텍스트 더블클릭 편집. `Ctrl/Cmd+Z` Undo, `Ctrl/Cmd+Shift+Z` Redo.
5. **저장·내려받기**: 자동 저장(상단 `저장됨`). `다운로드` → PNG(2배)·PDF·SVG. `홈`으로 돌아가면 “최근 작업”에 프로젝트가 남습니다.
6. **예시로 시작**: 첫 화면 예시 3종 중 하나를 누르면 편집 가능한 복사본이 열립니다(키 없이도 편집·저장·다운로드 가능).

## 4. Gemini BYOK 계약 (공식 `generateContent`)

- **텍스트(디자인 기획/대화 수정)**: `POST https://generativelanguage.googleapis.com/v1beta/models/{textModel}:generateContent`
  - 헤더 `x-goog-api-key: <key>` (키는 URL·로그·저장소·내보내기에 넣지 않음), `systemInstruction`, `contents[0].parts = [{text}, ...참고 이미지 inlineData]`, `generationConfig.responseMimeType: "application/json"`
  - 기본 모델: `gemini-3.8-flash` (설정에서 변경 가능)
  - 응답: `candidates[0].content.parts[].text`의 JSON → strict zod 검증
- **이미지(시안 이미지 생성)**: 같은 엔드포인트, `{imageModel}` 기본 `gemini-3.1-flash-image`
  - `contents[0].parts = [{text: 이미지 프롬프트}, ...(참고 이미지 inlineData)]`
  - `generationConfig = { responseModalities: ["TEXT","IMAGE"], imageConfig: { aspectRatio: "1:1"|"4:5"|"16:9"|"9:16"|…, imageSize: "1K" } }`
  - 응답: `candidates[0].content.parts[].inlineData`(base64) → 엄격 raster data URL 검증(허용 MIME·canonical base64·magic·20MB 상한) → `AssetRecord` → 독립 image 레이어
- **이미지 레이어의 한계(정확히 표시)**: 생성 이미지는 **레이어 단위로 이동·크기·회전·자르기·교체·삭제**가 가능한 편집 가능한 레이어이지만, **이미지 픽셀 내부의 글자/사물을 직접 편집하는 것은 불가능**합니다. 글자는 항상 별도 `text` 레이어(벡터)로 생성되며, 이미지 생성 프롬프트에는 글자·로고·워터마크를 넣지 않도록 지시합니다.
- **전송 최소화**: 사용자가 입력한 요청·현재 문서(레이어 id/속성)·참고 이미지·선택 레이어 id·최근 대화 요약만 해당 요청 시 전송. 프로젝트 이름·다른 프로젝트·API 키는 보내지 않습니다.

## 5. AI 응답 계약 (strict schema)

- **생성 플랜** `{ direction, drafts: [ { label?, background?, layers: [...] } ] }` (1~3 시안)
- **편집 플랜** `{ direction, scope: "patch"|"full", operations?: [...], drafts?: [...] }`
  - `update_layer { id, patch }` — 요청된 속성만. `type/id/assetId`는 패치 불가
  - `add_layer { layer, index? }`, `remove_layer { id }`, `set_background { background }`, `set_artboard { ratio|width+height }`
  - `regenerate_image { id, prompt }`, `use_reference_image { id }`
- 레이어 타입: `text`(실제 편집 가능 카피) · `shape`(rect/ellipse/triangle) · `image`(`source: "generate"` + `prompt`, 또는 `"reference"`)
- 금지/거부: HTML·CSS·JS·SVG·원격 URL·계약 외 필드·script/onclick 등. 알 수 없는 필드는 strict 스키마에서 거부되어 문서가 바뀌지 않습니다.
- **빈 이미지 슬롯 금지**: AI 산출 image 레이어에 실제 자산이 없으면 그 레이어를 버립니다.
- 잠긴 레이어(`locked`)는 AI 편집에서 건너뜁니다.

## 6. 문서 계약·저장소 (schemaVersion 1 유지)

- 문서 JSON·패키지(`hd2lab.design-package` v1)·IndexedDB(`hd2-design-studio` v1: `projects`·`assets`·`brandKits`·`kv`)는 기존과 호환됩니다.
- 추가: `kv["chat:<projectId>"] = { messages, drafts }` — 대화 기록과 미적용 시안 문서(이미지는 `assets` 스토어 참조). 마지막 60개 메시지, 최근 10개 메시지의 미리보기 썸네일만 저장.
- `.hd2design.json` 가져오기: 스키마 → 실제 래스터 디코딩 검증 → 단일 IndexedDB 트랜잭션(기존 데이터 보존) — 기존 R1.0 REV01 P1/P2 계약 유지.

## 7. 보안·프라이버시 (구현 그대로)

- **코드 실행 없음**: 모델 응답·패키지·저장 문서 어디에도 HTML/JS/CSS를 삽입·평가하지 않습니다.
- **키 격리**: 키는 앱 메모리 또는 사용자가 켠 경우에만 `sessionStorage['hd2-design-ai-session']`. IndexedDB·localStorage·프로젝트 패키지·PNG/SVG/PDF·로그·DOM 텍스트에 넣지 않으며 오류 메시지에서 `***` 마스킹.
- **명시적 요청만 외부 통신**: 첫 로드·예시 열기·수동 편집·저장·내보내기·패키지는 외부 요청 0(폰트·예시 이미지 모두 로컬 번들, CDN 없음). AI 요청은 `generativelanguage.googleapis.com`으로만(Playwright E2E로 강제 검증).
- **SVG 안전**: 모든 동적 값 XML serializer 이스케이프, 허용 raster data URL만 `href` 출력, `clipPath` id 정규화 — 기존 계약 유지.
- **이미지 입력**: PNG/JPEG/WebP/GIF만, 12MB 이하, 최대 3200px로 축소 후 저장. 참고 이미지는 요청 시 1024px로 줄여 전송.

## 8. 확인된 사실과 NOT RUN

| 항목 | 상태 | 비고 |
| --- | --- | --- |
| 실모델 Live UAT (실제 Gemini API 키로 텍스트+이미지 생성) | **NOT RUN** | 이 환경에 BYOK 키 없음. 요청/응답 계약·엔진·UI 전체 경로는 Playwright 라우트 모의 전송(E2E 18개)·단위 테스트(71개)로 검증. **모의 테스트를 Live PASS로 표기하지 않음** |
| 물리 iOS/Android 기기 실기(터치·한글 입력기) | **NOT RUN** | Playwright Chromium iPhone 13 지표(390×844·844×390) + touch 탭으로 검증 |
| `main` 병합·Pages 교체·Release/태그 | **NOT RUN** | 별도 PO 승인 경계 |
| 예시 사진 아트 | 자체 제작 정적 샘플 | 실제 Gemini Live 출력이 아님. 출처·처리 기록은 [docs/EXAMPLE_ASSETS.md](docs/EXAMPLE_ASSETS.md) |
| SVG 뷰어별 글꼴 대체 | 한계 | `<text>`는 `font-family` 스택(`"Pretendard Variable", …`) 참조 — 뷰어에 따라 줄바꿈·자형 달라질 수 있음 |
| PDF 벡터 | 한계 | PDF는 고해상도 래스터 포함(한글 글꼴 임베드 회피). 벡터는 SVG |
| 생성 이미지 픽셀 내부 편집 | 한계 | 이미지 레이어는 이동/크기/자르기/교체/삭제 가능, 픽셀 내부 편집은 불가(위 §4) |
| 글꼴 번들 | 1종 | `Pretendard Variable`(OFL 1.1) 전체 한글 번들. `Noto Serif KR`·`Georgia` 등 라틴/세리프 레이어의 한글은 같은 번들 글꼴로 폴백 |

## 9. 검증·증거

- 단위 테스트: `tests/unit/*.test.ts` — **71개** (Gemini 계약·플랜/편집 diff·보존/스키마/자산 무결성/SVG/출력 상한/패키지/IndexedDB)
- E2E: `tests/e2e/u01`~`u08` (Playwright, desktop 1440×900 16개 + mobile 390×844 2개) — **18개**
  - U01 첫 화면(폰트 로딩·비율 칩/키 안내 없음 포함) · 설정 · 예시/최근, U02 대표 시나리오 3종(포스터·SNS 광고·제품 배너), U03 대화 수정→직접 편집→대화 수정→이미지 재생성→Undo/전체 재생성/참고 이미지, U04 직접 편집 패널, U05 저장·재개방·PNG/PDF/SVG·패키지, U06 모바일(예시 가로 잘림 0 포함), U07 보안·키 격리·오류 보존, U08 예시·SVG 이스케이프·출력 상한
- 상세 결과·증거 파일 경로는 [docs/QA_EVIDENCE.md](docs/QA_EVIDENCE.md). 원본 로그·스크린샷·대표 산출물은 작업 워크스페이스 `/workspace/work/pk27-r10-0002-rev02-evidence/`.

## 10. Rollback · Pages UAT 인계

- 모든 변경은 `feat/r10-ai-first-redesign` 브랜치에만 있습니다(`base: main`, 기준 `f36f18deb323f616dfc5c3770efd81cd48ebdcf8`).
- **Rollback**: 배포 전에는 PR 닫기/브랜치 삭제로 원상복구. 병합 후에는 `git revert <merge-sha>` 후 재배포(사용자 데이터는 각 브라우저 IndexedDB에만 있어 앱 롤백으로 삭제되지 않음).
- **Pages UAT(별도 승인 후)**: PR을 `main`에 병합하면 기존 `.github/workflows/pages.yml`이 `npm run verify` → Playwright E2E → `dist` Pages 아티팩트 순서로 실행됩니다. 미리보기는 `npm run build && npm run preview` 또는 PR head 체크아웃 후 로컬 실행.
- **정식 Release/태그**: PO 승인 사항.

## 11. 라이선스·고지

- 서드파티 라이브러리·폰트 고지는 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md), Pretendard 라이선스 전문은 `docs/licenses/OFL-1.1-Pretendard.txt`.
- 예시 사진 아트의 출처·라이선스: [docs/EXAMPLE_ASSETS.md](docs/EXAMPLE_ASSETS.md).
- HD2Lab 공용 테마 자산 출처는 [docs/BRAND_PROVENANCE.md](docs/BRAND_PROVENANCE.md).
