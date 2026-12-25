# HD2Lab | AI Design Studio — PKPilot0027 (R1.0 AI-first 재설계)

> 디자인 프로그램을 배우지 않고, **AI에게 디자인을 맡기는** 브라우저 로컬 · BYOK 디자인 앱.
> 첫 화면에 “무엇을 만들까요?” 입력창 하나. 말하면 시안이 나오고, 대화로 고치고, 한 번에 내려받습니다.

- 작업 근거: `HyangDan2/PKPilot0027` 이슈 `#3` — `WO-PKP0027-R10-0002-REV00` (`[R1.0 REVISION] AI-first Design Studio E2E 재설계`)
- 작업 브랜치: `feat/r10-ai-first-redesign` (Draft PR, `base: main`, `f36f18d`에서 분기)
- 상태: 설계 → 구현 → 통합 → 빌드 → 자체 E2E 완료. **`main` 병합, Pages 교체, Release/태그, `.github/workflows/` 변경은 하지 않았습니다(별도 PO 승인 필요).**

| 첫 화면 (PC 1440×900) | 결과+대화 (PC) | 첫 화면 (Mobile 390×844) | 결과+하단 입력 (Mobile) |
| --- | --- | --- | --- |
| ![Home](docs/screenshots-r10-home-desktop.png) | ![Studio](docs/screenshots-r10-studio-desktop.png) | ![Home mobile](docs/screenshots-r10-home-mobile.png) | ![Studio mobile](docs/screenshots-r10-studio-mobile.png) |

## 1. 무엇을 만들었나

기존 R1.0 MVP의 **Fabric.js 편집·저장·내보내기 엔진과 문서 계약(schemaVersion 1)**·HD2Lab 공용 테마는 그대로 재사용하고, **편집기 중심 UX를 AI-first로 전면 재설계**했습니다.

| 영역 | 구현 |
| --- | --- |
| **첫 화면** (`HomeScreen`) | “무엇을 만들까요?” 대화 입력 · 참고 이미지 첨부 · 4종 비율 칩(1:1·4:5·16:9·9:16) · 실제 예시 디자인 3종(포스터·SNS 광고·제품 배너 — 누르면 바로 편집 가능한 프로젝트로 열림) · 최근 프로젝트. 빈 도형 캔버스·설정 폼·기술 설명으로 시작하지 않음 |
| **시안 생성** | 한 번의 요청 → Gemini가 디자인 방향(짧은 한국어)과 **완성 시안 1~3개**를 카드로 제공. 카드를 고르면 스튜디오로 이동 |
| **대화형 수정** | 현재 문서(레이어 id 포함)를 이해해 **필요한 변경만 diff로 적용** (`update_layer`·`add_layer`·`remove_layer`·`set_background`·`set_artboard`·`regenerate_image`·`use_reference_image`). 건드리지 않은 레이어·직접 편집·id는 그대로 보존. 전부 새로 만들기는 사용자가 명시적으로 요청할 때만(초안 카드 → 고르면 한 번의 Undo로 되돌림) |
| **직접 편집(선택)** | 필요할 때만 헤더 `편집` 아이콘으로 패널 열기(PC: 우측 패널 / Mobile: bottom sheet). 레이어·속성·브랜드 키트 + 텍스트/도형/이미지 추가, 캔버스 드래그·리사이즈·텍스트 인라인 편집, 정렬·그룹·순서·잠금·복제, Undo/Redo(60단계) |
| **다운로드/저장** | 헤더 다운로드 아이콘 → **PNG(2배) · PDF · SVG** 각각 한 번에 저장(대화상자 없음). IndexedDB 자동 저장(320ms 디바운스) → 새로고침 후 첫 화면 “최근 작업”에서 재개방, 대화 기록도 함께 복원. `.hd2design.json` 패키지 저장/가져오기 유지 |
| **AI 연결(설정 메뉴)** | 별도 `설정` 대화상자: Gemini API 키(BYOK) · 탭 세션 보관 옵션 · 텍스트/이미지 모델 · 프로젝트 파일. **Mock 등 개발용 컨트롤은 일반 사용자 UI에서 제거** |
| **생성·편집 엔진** | Gemini 공식 `generateContent` BYOK: 텍스트 모델(`gemini-3.8-flash`)로 설계 JSON, 이미지 모델(`gemini-3.1-flash-image`)로 **실제 이미지**를 생성해 독립 `image` 레이어로 저장. 사용자 첨부 이미지도 독립 레이어. 빈 이미지 슬롯만 만들던 방향 폐기 |
| **PC UX** | 대화 패널(좌) + 결과 캔버스(중앙) + 요청 시 편집 패널(우). 상단 단일 행 아이콘, 모든 아이콘 버튼에 `aria-label`/툴팁 |
| **Mobile UX** | 결과 캔버스 + 하단 입력창 중심. 최근 응답 스트립·남은 시안 카드·대화 기록/편집/다운로드 모두 **bottom sheet**. 390×844·844×390에서 가로 overflow 0 |
| **HD2Lab 공용 브랜드** | `.mark` 듀얼 스큐 로고 · Soft Iris / Navy & Lavender 토큰 · `hd2-theme` 슬라이드 토글 · 타이틀/타이포그래피 유지 (`docs/BRAND_PROVENANCE.md`) |

### 기존 엔진에서 재사용한 것
- `src/domain/schema.ts` 문서 계약(schemaVersion 1, strict zod), `documentOps`, `package`, `assetIntegrity`, `svgExport`
- `src/editor/fabricSync.ts`, `exporters.ts`(PNG/PDF/SVG + 출력 상한 24M px·8192px), `src/db/idb.ts`
- `PropertiesPanel` · `LayersPanel` · `BrandPanel` · `CanvasStage` · `ThemeSlideToggle` · 공용 UI/아이콘/토큰

### 새로 설계한 것
- `src/ai/gemini.ts` — 공식 Gemini text/image 계약(요청 빌더·응답 파서·오류 매핑·키 마스킹)
- `src/ai/planSchema.ts` · `src/ai/plan.ts` · `src/ai/prompt.ts` · `src/ai/engine.ts` — 생성 플랜/편집 diff 스키마, 유연한 레이어 구성 프롬프트(고정 4~9 레이어 규칙 제거), 이미지 생성 오케스트레이션
- `src/examples/` — 손으로 만든 실제 예시 디자인 3종(문서 + 번들 아트 JPEG, `tools/examples-art.mjs`로 재생성)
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

- E2E는 `npm run build` 후 실행합니다. 스크린샷·다운로드 증거는 `PK27_OUT`(없으면 샌드박스 `/workspace/work/pk27-r10-0002-evidence`, CI는 `.qa-evidence`)에 저장됩니다. 샌드박스에서는 `PLAYWRIGHT_BROWSERS_PATH=/workspace/.pw-browsers`, `LD_LIBRARY_PATH=/workspace/.libs`가 필요했습니다.
- 예시 아트 재생성: `node tools/examples-art.mjs` (수작업 SVG → 번들 Chromium 래스터화. 생성형 AI 미사용)
- OG 카드 재생성: `node tools/make-og.mjs` → `public/og-image.png`

## 3. 사용 흐름

1. **첫 화면**: “무엇을 만들까요?”에 원하는 디자인을 한 줄로 적고(예: “겨울 향수 신제품 포스터를 우아하게”), 필요하면 참고 이미지를 붙이고 비율을 고른 뒤 `만들기`.
2. **시안 선택**: AI가 방향 설명과 완성된 시안 카드(미리보기·레이어/이미지 수)를 보여 줍니다. 카드를 누르면 스튜디오로 이동.
3. **대화로 수정**: “제목을 ‘겨울 한정판’으로 바꿔줘”, “배경을 밝게”, “선택한 글자 색을 바꿔줘”, “4:5 비율로 바꿔줘”, “사진 분위기를 바꿔줘”, “처음부터 완전히 새로 만들어줘”. 필요한 부분만 바뀌고 직접 편집한 레이어는 유지됩니다.
4. **직접 편집(선택)**: 헤더 `편집` 아이콘 → 레이어/속성/브랜드 패널(모바일은 bottom sheet). 캔버스에서 드래그·크기·회전, 텍스트 더블클릭 편집. `Ctrl/Cmd+Z` Undo, `Ctrl/Cmd+Shift+Z` Redo.
5. **저장·내려받기**: 자동 저장(상단 `저장됨`). 다운로드 아이콘 → PNG(2배)·PDF·SVG 한 번에 저장. 첫 화면 `홈` 아이콘으로 돌아가면 “최근 작업”에 프로젝트가 남습니다.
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
- **명시적 요청만 외부 통신**: 첫 로드·예시 열기·수동 편집·저장·내보내기·패키지는 외부 요청 0. AI 요청은 `generativelanguage.googleapis.com`으로만(Playwright E2E로 강제 검증).
- **SVG 안전**: 모든 동적 값 XML serializer 이스케이프, 허용 raster data URL만 `href` 출력, `clipPath` id 정규화 — 기존 계약 유지.
- **이미지 입력**: PNG/JPEG/WebP/GIF만, 12MB 이하, 최대 3200px로 축소 후 저장. 참고 이미지는 요청 시 1024px로 줄여 전송.

## 8. 확인된 사실과 NOT RUN

| 항목 | 상태 | 비고 |
| --- | --- | --- |
| 실모델 Live UAT (실제 Gemini API 키로 텍스트+이미지 생성) | **NOT RUN** | 이 환경에 BYOK 키 없음. 요청/응답 계약·엔진·UI 전체 경로는 Playwright 라우트 모의 전송(E2E 18개)·단위 테스트(71개)로 검증. **모의 테스트를 Live PASS로 표기하지 않음** |
| 물리 iOS/Android 기기 실기(터치·한글 입력기) | **NOT RUN** | Playwright Chromium iPhone 13 지표(390×844·844×390) + touch 탭으로 검증 |
| `main` 병합·Pages 교체·Release/태그 | **NOT RUN** | 별도 PO 승인 경계 |
| SVG 뷰어별 글꼴 대체 | 한계 | `<text>`는 시스템 글꼴 스택 참조 — 뷰어에 따라 줄바꿈·자형 달라질 수 있음 |
| PDF 벡터 | 한계 | PDF는 고해상도 래스터 포함(한글 글꼴 임베드 회피). 벡터는 SVG |
| 생성 이미지 픽셀 내부 편집 | 한계 | 이미지 레이어는 이동/크기/자르기/교체/삭제 가능, 픽셀 내부 편집은 불가(위 §4) |
| 3번째 이상 폰트(Noto Serif KR·Pretendard) 번들 | 한계 | 번들 글꼴은 `Noto Sans KR Variable`(OFL) 1종, 나머지는 시스템 폴백 |

## 9. 검증·증거

- 단위 테스트: `tests/unit/*.test.ts` — **71개** (Gemini 계약·플랜/편집 diff·보존/스키마/자산 무결성/SVG/출력 상한/패키지/IndexedDB)
- E2E: `tests/e2e/u01`~`u08` (Playwright, desktop 1440×900 16개 + mobile 390×844 2개) — **18개**
  - U01 첫 화면 · 설정 · 예시/최근, U02 대표 시나리오 3종(포스터·SNS 광고·제품 배너), U03 대화 수정→직접 편집→대화 수정→이미지 재생성→Undo/전체 재생성/참고 이미지, U04 직접 편집 패널, U05 저장·재개방·PNG/PDF/SVG·패키지, U06 모바일, U07 보안·키 격리·오류 보존, U08 예시·SVG 이스케이프·출력 상한
- 상세 결과·증거 파일 경로는 [docs/QA_EVIDENCE.md](docs/QA_EVIDENCE.md). 원본 로그·스크린샷·대표 산출물은 작업 워크스페이스 `/workspace/work/pk27-r10-0002-evidence/`.

## 10. Rollback · Pages UAT 인계

- 모든 변경은 `feat/r10-ai-first-redesign` 브랜치에만 있습니다(`base: main`, 기준 `f36f18deb323f616dfc5c3770efd81cd48ebdcf8`).
- **Rollback**: 배포 전에는 PR 닫기/브랜치 삭제로 원상복구. 병합 후에는 `git revert <merge-sha>` 후 재배포(사용자 데이터는 각 브라우저 IndexedDB에만 있어 앱 롤백으로 삭제되지 않음).
- **Pages UAT(별도 승인 후)**: PR을 `main`에 병합하면 기존 `.github/workflows/pages.yml`이 `npm run verify` → Playwright E2E → `dist` Pages 아티팩트 순서로 실행됩니다. 미리보기는 `npm run build && npm run preview` 또는 PR head 체크아웃 후 로컬 실행.
- **정식 Release/태그**: PO 승인 사항.

## 11. 라이선스·고지

- 서드파티 라이브러리·폰트 고지는 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md), 폰트 라이선스 전문은 `docs/licenses/OFL-1.1-NotoSansKR.txt`.
- HD2Lab 공용 테마 자산 출처는 [docs/BRAND_PROVENANCE.md](docs/BRAND_PROVENANCE.md).
