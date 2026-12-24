# HD2Lab | AI Design Studio — PKPilot0027 (R1.0 MVP)

> 브라우저 로컬·BYOK 디자인 워크벤치. AI는 **편집 가능한 레이아웃 초안**만 만들고, 이후의 편집·저장·출력은 **API 키 없이, 오프라인에서도** 이어집니다.

- 작업 근거: `HyangDan2/PKPilot0027` 이슈 `#1` — `WO-PKP0027-R10-0001-REV00`
- 작업 브랜치: `feat/r10-mvp-ai-design-studio` (Draft PR, `base: main`)
- 상태: Phase A(편집 엔진) → Phase B(AI BYOK 생성) → Phase C(리사이즈·출력) → Phase D(통합 검증) 완료.
  **`main` 병합, 정식 Release·태그, GitHub Pages 배포, `.github/workflows/` 등록은 하지 않았습니다(별도 승인 필요).**
- 화면

| PC 1440×900 | Mobile 390×844 | Mobile 844×390 |
| --- | --- | --- |
| ![PC](docs/screenshots-readme-desktop.png) | ![Mobile portrait](docs/screenshots-readme-mobile.png) | ![Mobile landscape](docs/screenshots-readme-landscape.png) |

> 위 README용 썸네일은 `/workspace/work/pkpilot0027/screenshots/`의 원본을 축소해 `docs/`에 복사한 것입니다.

## 1. 무엇을 만들었나

| Phase | 범위 | 구현 |
| --- | --- | --- |
| **A — 공통 편집 엔진** | 프로젝트 신규/열기/저장/복제, 단일 아트보드, 고유 레이어 ID·z-order | React + TypeScript + **Fabric.js 7** + 버전형 문서 JSON(zod 스키마 v1) |
| | 텍스트·도형·배경·로컬 이미지 추가/삭제, 클릭·다중 선택(Shift/Ctrl+클릭·마퀴), 이동·크기·회전, 정렬(6종)·그룹, 순서 이동, 잠금·복제, Undo/Redo | Fabric 컨트롤 + 문서 기반 히스토리 스택(60단계) |
| | 텍스트 폰트/크기/굵기/색상/정렬/줄간격/자간, 이미지 crop·투명도, 이미지 슬롯 → 로컬 이미지 교체 | 속성 패널. 이미지 crop은 문서에 비파괴 저장(0~100% 슬라이더) |
| | 브랜드 키트(이름/로고/색상/폰트) 등록·재사용 | IndexedDB 저장. 대표 색 적용·로고 삽입·아트보드 적용. **앱 테마와 완전히 독립** |
| | IndexedDB 자동 저장/복구, portable package export/import | `idb` 기반. 350ms 디바운스 자동 저장, 새로고침 복구. `.hd2design.json` 패키지(이미지 data URL 포함). 실패 시 기존 데이터 보존 + 명확한 오류 |
| | 무키·오프라인(초기 정적 로드 이후) 편집/저장/내보내기 | 런타임 외부 요청 0. 글꼴도 앱에 번들(OFL) |
| **B — AI BYOK 디자인 생성** | 프롬프트 + 브랜드 키트 + 용도·비율 → 레이아웃 JSON 초안 | 엄격한 `LayoutDraftSchema`(zod, strict) 통과 데이터만 반영. HTML/CSS/JS/SVG/원격 URL 필드 거부 |
| | 아트보드 전체 / 선택 레이어 재디자인, **자동 덮어쓰기 없음** | 항상 **미리보기 모달**(렌더 이미지 + 레이어 목록) → `적용`/`취소`. 적용 후 Undo 복원 |
| | 공식 브라우저 호출 공급자 | OpenAI · Anthropic(`anthropic-dangerous-direct-browser-access: true`) · Gemini(`x-goog-api-key`) · OpenAI-compatible endpoint(https/localhost). 우회 프록시 없음 |
| | 키 보관·오류 처리 | 키는 **메모리 또는 선택적 세션(sessionStorage)만**. 프로젝트·IndexedDB·localStorage·로그·내보내기·DOM 텍스트에 미포함. 401/403/429/네트워크/스키마/취소 시 문서 보존 |
| | Mock 어댑터 | 개발·자동 테스트 전용. 네트워크 0. UI에 `Mock · 개발/테스트 전용` / `Live · {공급자}` 배지로 항상 구분 |
| **C — 리사이즈/출력** | 16:9 · 1:1 · 4:5 · 사용자 지정 | **원본 보존**: 복제본을 새 프로젝트로 생성. 균등 비율(contain)로 줄이거나 늘려 가운데 재배치(무조건 늘이기·텍스트 왜곡 없음). 복제본에서 수동 보정 가능 |
| | PNG | 1~4x 배율, 정확한 픽셀 크기 `round(w×scale) × round(h×scale)`. 아트보드 전체 기준(핸들·줌·UI 미포함) |
| | SVG | 도형·텍스트는 **실제 벡터**, 이미지는 data URL + `clipPath` crop. 표현 못 하는 것(빈 이미지 슬롯·누락 자산)은 `<metadata>`·`<desc>`와 UI 경고로 명시. 모든 XML 속성/텍스트는 단일 serializer로 이스케이프하고, 검증된 허용 래스터 data URL만 `href`로 출력 |
| | PDF | jsPDF, 96dpi 기준 정확한 페이지 크기(`px × 0.75 = pt`)·방향(landscape/portrait). 2x 이상 래스터 포함(한글 글꼴 그대로) |
| | 출력 상한(REV01) | PNG/PDF 렌더는 결정적 상한(`24,000,000 px` · 축당 `8,192 px`, RGBA 약 96 MB/버퍼)을 canvas 할당 전에 검사. 상한 초과 시 UI가 경고·권장 배율을 안내하고 내보내기를 차단(원본 보존). 렌더/인코딩 예외는 try/catch로 읽기 쉬운 오류로 변환 |
| **FE/UI** | HD2Lab 공용 테마 | `HyangDan2.github.io`의 토큰(Soft Iris / Navy & Lavender)·듀얼 스큐 파비콘·`.mark` 로고·`hd2-theme` 슬라이드 토글 재사용. 출처는 [docs/BRAND_PROVENANCE.md](docs/BRAND_PROVENANCE.md) |
| | PC | 좌측 도구/템플릿 · 중앙 아트보드 · 우측 속성/레이어/브랜드/AI. 상단 아이콘 중심 1행 + `aria-label`/툴팁 |
| | Mobile | 좌측 드로어 · 우측 하단 시트 · 터치 선택/드래그/리사이즈 · 상단 1줄·가로 overflow 0 |

## 2. 빠르게 실행하기

요구 환경: Node.js 22+, npm.

```bash
npm install
npm run dev        # http://127.0.0.1:4179/ (Vite dev)
npm run build      # tsc --noEmit && vite build → dist/
npm run preview    # dist 정적 미리보기 (http://127.0.0.1:4179/)
npm run typecheck  # tsc --noEmit
npm run test       # Vitest 단위 테스트 (63개)
npm run test:e2e   # Playwright E2E (dist 빌드 후 실행, 헤드리스 Chromium)
```

- E2E는 `npm run build` 후 `npx playwright test`로 실행합니다. 스크린샷·다운로드 증거는 기본으로 프로젝트의 `.qa-evidence/`에 저장되고, `PK27_OUT=<폴더>`로 바꿀 수 있습니다(이 샌드박스에서는 `/workspace/work/pkpilot0027`). 샌드박스에서는 `PLAYWRIGHT_BROWSERS_PATH=/workspace/.pw-browsers`, `LD_LIBRARY_PATH=/workspace/.libs`가 필요했습니다.
- `npm run verify` = typecheck + 단위 테스트 + build.
- OG 카드 재생성: `node tools/make-og.mjs` (HTML/CSS 합성, 생성형 이미지 미사용) → `public/og-image.png`.

## 3. 사용법 (화면 흐름)

### 3.1 프로젝트·편집 (Phase A, 키 없음)
- 상단 아이콘: 새 프로젝트 · 프로젝트 열기/복제 · 크기 변경(복제본) · Undo/Redo · AI · 내보내기 · 테마(라이트/다크).
- 좌측 **추가**: 텍스트 · 사각형 · 원 · 삼각형 · 이미지 슬롯 · 이미지 파일(PNG/JPEG/WebP/GIF, 12MB 이하 → 최대 3200px로 자동 축소).
- 좌측 **템플릿 프리셋**: SNS 1:1(1080²) · 배너 16:9(1600×900) · 표지 4:5(1080×1350) · 스토리 9:16. 새 프로젝트로 시작합니다.
- 캔버스: 클릭 선택, Shift/Ctrl+클릭 또는 마퀴로 다중 선택, 드래그 이동, 모서리 핸들 크기, 회전 핸들, 텍스트는 더블클릭으로 인라인 편집.
- 우측 **속성**: X/Y/너비/높이/회전/투명도, 타입별 속성(텍스트·도형·이미지 crop), 정렬 6종, 복제·그룹/해제·순서(위/아래/맨 앞/맨 뒤)·삭제·잠금.
- 우측 **레이어**: 맨 위(앞) 레이어부터 표시. 눈/자물쇠 토글, Ctrl+클릭 다중 선택. 그룹 멤버는 하나를 클릭하면 함께 선택됩니다.
- 단축키: `Ctrl/Cmd+Z` Undo · `Ctrl/Cmd+Shift+Z`/`Ctrl+Y` Redo · `Ctrl/Cmd+D` 복제 · `Delete/Backspace` 삭제 · `Esc` 선택 해제.
- 자동 저장: 변경 후 350ms 디바운스 → IndexedDB. 상단에 `저장 중… / 저장됨 / 저장 실패` 표시. 실패 시 기존 저장본을 지우지 않습니다.

### 3.2 브랜드 키트 (A)
- 우측 **브랜드** 탭: 키트 선택/새 키트 생성 · 이름 · 색상 추가/삭제(스와치 클릭 시 선택한 텍스트·도형에 적용) · 제목/본문 글꼴 · 로고 업로드.
- `아트보드에 적용`(대표 색 배경 + 키트 연결), `로고 삽입`(로고를 이미지 레이어로 추가).
- 브랜드 키트는 디자인 결과에만 적용되며 앱 UI 테마(Soft Iris / Navy & Lavender)와는 별개입니다.

### 3.3 AI 초안 (Phase B, BYOK)
- 우측 **AI** 탭에서 공급자 선택. **Mock(개발/테스트 전용)**은 네트워크를 쓰지 않으며, **Live**는 아래 공급자를 브라우저에서 직접 호출합니다.
  - OpenAI: `POST https://api.openai.com/v1/chat/completions` (`Authorization: Bearer`)
  - Anthropic: `POST https://api.anthropic.com/v1/messages` (`x-api-key`, `anthropic-version: 2023-06-01`, `anthropic-dangerous-direct-browser-access: true`)
  - Gemini: `POST https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent` (`x-goog-api-key` 헤더 — URL에 키를 넣지 않음)
  - OpenAI-compatible: 사용자가 입력한 `https://…` 엔드포인트의 `/chat/completions` (https 또는 localhost만 허용)
- API 키: 비밀번호 입력칸. 기본은 **메모리에만 보관**(새로고침 시 삭제). `이 탭 세션에만 보관`을 켜면 `sessionStorage`에 저장되고 탭을 닫으면 사라집니다.
- 프롬프트·용도·재디자인 범위(아트보드 전체 / 선택 레이어)를 고르고 `초안 생성`. 선택 레이어 모드는 선택이 없으면 전체로 폴백합니다.
- 생성 결과는 **항상 미리보기 모달**로 먼저 표시됩니다. `적용`을 누르기 전에는 문서가 바뀌지 않고, 적용 후에도 Undo로 되돌릴 수 있습니다.
- 모델로 보내는 정보: 사용자가 입력한 프롬프트, 용도, 아트보드 크기·비율, 브랜드 키트(이름·색상·글꼴), 선택 레이어 요약(타입·위치·텍스트). 프로젝트 이름·로컬 이미지·다른 프로젝트·키는 보내지 않습니다.
- 모델 응답은 `LayoutDraftSchema`를 통과한 데이터만 반영합니다. HTML/CSS/JS/SVG 코드, 원격 이미지 URL, 계약 외 필드는 **거부**되며 기존 디자인이 유지됩니다.
- 오류(401 인증 / 403 권한 / 429 한도 / 네트워크 / JSON·스키마 불일치 / 취소)는 AI 탭에 오류 패널과 토스트로 표시되고 문서는 그대로 유지됩니다.

### 3.4 크기 변경·내보내기 (Phase C)
- `크기 변경(복제본)`: 16:9(1600×900) · 1:1(1080×1080) · 4:5(1080×1350) · 사용자 지정 → **복제본**을 새 프로젝트로 만듭니다. 원본 프로젝트는 그대로 남습니다. 배율은 `min(w/aw, h/ah)` 균등 스케일이고 내용은 가운데 정렬됩니다.
- `내보내기`:
  - **PNG**: 1x/2x/3x/4x. 결과 픽셀 크기를 대화상자에 표시(`round(w×scale) × round(h×scale)`). 총 픽셀 `24,000,000 px`·축당 `8,192 px` 상한을 넘으면 대화상자가 경고와 권장 배율(`권장 배율 Nx 적용`)을 보여주고 내보내기 버튼을 비활성화합니다(상한 초과 시 canvas를 할당하지 않음). 1x도 넘으면 아트보드를 줄인 복제본을 안내합니다.
  - **SVG**: `viewBox="0 0 w h"`. 텍스트·도형은 벡터, 이미지는 data URL + `clipPath` crop. 빈 이미지 슬롯 등은 `IMAGE SLOT` 자리 표시자 + 경고 목록으로 표시.
  - **PDF**: 페이지 크기 `w×0.75 pt × h×0.75 pt`(96dpi 기준), 방향 자동. 글꼴·이미지를 고해상도 래스터로 포함하며 PNG와 같은 픽셀/메모리 상한을 적용합니다.
- 렌더링은 문서를 목표 해상도로 스케일한 뒤 **1:1 변환 없이** 수행해, 텍스트가 항상 목표 픽셀 크기로 래스터화됩니다(헤드리스/소프트웨어 렌더러에서도 글리프가 깨지지 않음).
- 내보내기는 UI·선택 핸들·줌을 포함하지 않으며, 실패해도 원본은 변경되지 않습니다.

### 3.5 패키지(.hd2design.json) 왕복 (A)
- `패키지 내보내기`: `{ format: "hd2lab.design-package", version: 1, project, brandKits, assets }` — 프로젝트가 참조하는 이미지 자산(data URL)과 연결된 브랜드 키트를 포함합니다.
- `패키지 가져오기`: **변경 전 원자적 사전 검증** — ① 스키마(data URL 전체 문자열: 허용 raster MIME `png/jpeg/webp/gif`만, 엄격한 canonical base64·패딩, magic 바이트가 MIME과 일치, 디코드 바이트 20MB 상한) ② 브라우저 실제 raster 디코딩(`createImageBitmap`/`Image`, 선언된 width·height와 실제 비트맵 일치까지) ③ 통과한 경우에만 **한 IndexedDB 트랜잭션**으로 기록. 어느 단계든 실패하면 기존 프로젝트·자산·브랜드 키트를 변경하지 않고 명확한 오류를 표시합니다.
  - 항상 새 프로젝트 ID를 발급해 기존 프로젝트를 덮어쓰지 않습니다. ID가 겹치는 자산·브랜드 키트는 새 ID로 재매핑합니다.
  - 검증 실패·쓰기 실패 시 트랜잭션을 중단하고 기존 데이터를 보존합니다.

## 4. 문서 계약 (schemaVersion 1) 요약

```jsonc
{
  "schemaVersion": 1,
  "id": "proj_…", "name": "…", "createdAt": "ISO", "updatedAt": "ISO",
  "artboard": { "width": 1080, "height": 1080, "background": "#FAFAFD" },
  "layers": [ /* 아래 3종, 배열 순서 = 아래→위(z-order) */ ],
  "brandKitId": "bk_… | null"
}
```

- `text`: `text, fontFamily(allow-list 5종), fontSize, fontWeight(400~900), color(#RRGGBB), textAlign, lineHeight, letterSpacing`
- `shape`: `shape(rect|ellipse|triangle), fill, stroke(색|transparent), strokeWidth, cornerRadius`
- `image`: `assetId(|null=슬롯), crop{x,y,w,h(0~1)}`
- 공통: `id, name, x, y, width, height, rotation, opacity, locked, visible, groupId`
- 스키마는 전부 `.strict()`이며 알 수 없는 필드를 거부합니다(`src/domain/schema.ts`).
- LLM이 반환하는 계약(`LayoutDraftSchema`)은 문서보다 좁은 별도 스키마이고, `src/ai/parse.ts`가 좌표 클램프·글꼴 allow-list·색상 검증·제어문자 제거 후 레이어로 변환합니다.

### 저장소(IndexedDB `hd2-design-studio`, v1)
- `projects`(id → ProjectRecord) · `assets`(id → AssetRecord, data URL) · `brandKits` · `kv`(`lastProjectId`)
- 자동 저장은 `projects`에 대한 단일 `put`이며, 실패해도 이전 레코드는 그대로 남습니다.

## 5. 보안·프라이버시 원칙 (구현 그대로)

- **코드 실행 없음**: 모델 응답·가져온 패키지·저장된 문서 어디에도 HTML/JS/CSS를 삽입·평가하지 않습니다. Fabric 객체는 허용된 속성 값으로만 생성됩니다.
- **키 격리**: 키는 앱 메모리(`ai.apiKey`) 또는 사용자가 켠 경우에만 `sessionStorage['hd2-design-ai-session']`에 있습니다. IndexedDB/`localStorage`/패키지/PNG·SVG·PDF/로그/화면 텍스트에 넣지 않습니다. 오류 메시지에서는 키 문자열을 `***`로 마스킹합니다.
- **명시적 요청만 외부 통신**: 초기 로드 후 수동 편집·저장·내보내기·패키지 작업은 외부 요청이 0입니다. 외부 요청은 사용자가 `초안 생성`을 누른 Live 생성 때만 해당 공급자로 1회 발생합니다(테스트 `U07`로 강제 검증).
- **최소 전송**: 프롬프트·용도·아트보드·브랜드 정보·선택 레이어 요약만 전송합니다.
- **로컬 이미지**: PNG/JPEG/WebP/GIF 래스터만 허용(SVG 제외), 12MB 이하, 최대 3200px로 축소 후 저장. 가져오기 자산은 data URL 구조·base64·magic·실제 디코딩·크기 일치까지 검증합니다.
- **SVG 출력 안전(REV01)**: 모든 동적 값(속성·텍스트·id)을 XML serializer로 이스케이프하고 XML 1.0 금지 제어문자를 제거합니다. `href`는 엄격 검증을 통과한 허용 raster data URL만 출력하며, 그 외 자산은 자리 표시자 + 경고로 강하합니다. `clipPath` id는 `[A-Za-z0-9_-]`로 정규화하고 문서 내 유일함을 보장합니다.

## 6. 알려진 한계 · `NOT RUN`

| 항목 | 상태 | 비고 |
| --- | --- | --- |
| 실모델 Live UAT (실제 API 키로 OpenAI/Anthropic/Gemini 호출) | **NOT RUN** | 공급자별 요청/응답 계약은 단위 테스트와 Playwright 라우트 모킹으로 검증. 실제 키 입력은 PO 범위 |
| 물리 iOS/Android 기기 실기(터치·한글 입력기) | **NOT RUN** | Playwright Chromium 모바일 에뮬레이션(iPhone 13 지표, CDP 터치)으로 세로·가로 검증 |
| GitHub Pages 실배포 | **NOT RUN** | `.github/workflows/` 미등록(권한 경계). 등록용 예시는 `docs/ci.yml.example` |
| SVG 뷰어별 글꼴 대체 | 한계 | `<text>`는 시스템 글꼴 스택을 참조하므로 뷰어 글꼴에 따라 줄바꿈·자형이 달라질 수 있음(문서 `<desc>`·UI에 명시) |
| PDF 벡터 | 한계 | PDF는 고해상도 래스터 포함(한글 글꼴 임베드 회피). 벡터 결과물은 SVG |
| 3번째 이상 폰트(Noto Serif KR·Pretendard) 번들 | 한계 | 번들 글꼴은 `Noto Sans KR Variable`(OFL) 1종. 나머지는 시스템 글꼴 스택으로 폴백 |
| 텍스트 회전 시 정렬 기준 | 한계 | 모든 레이어 회전 기준은 좌상단(문서 모델과 SVG가 동일) |
| 오프라인 재접속(서비스 워커) | 미구현 | "초기 정적 로드 이후 오프라인" 요구만 충족. 새로고침까지 오프라인으로 하려면 서비스 워커가 별도 필요 |

## 7. Rollback · 저장소 운용

- 모든 변경은 `feat/r10-mvp-ai-design-studio` 브랜치에만 있습니다. `main`은 초기 빈 커밋(`chore: initialize repository`) 상태입니다.
- **Rollback 방법**
  - 배포 전(현재): 아무것도 반영된 것이 없으므로 PR을 닫거나 브랜치를 삭제하면 원상복구됩니다.
  - 배포 후: `git revert <merge-sha>` 후 재배포, 또는 이전 배포 SHA를 체크아웃해 Pages 아티팩트를 다시 올리면 됩니다. 사용자 데이터는 각 브라우저 IndexedDB에만 있어 앱 롤백으로 삭제되지 않습니다.
- **Pages 배포(별도 승인 필요)**: `docs/ci.yml.example`을 Human Officer가 `.github/workflows/pages.yml`로 등록 → Settings → Pages → Source `GitHub Actions` → 기본 브랜치로 머지 후 Actions 실행. 예시는 fresh runner를 위해 `npm ci` → `npm run verify`(typecheck·unit·build) → `npx playwright install --with-deps chromium`(lockfile 고정 버전) → `npm run test:e2e` → `dist` Pages 아티팩트 순서를 포함합니다. 정적 빌드는 상대 경로(`base: './'`)라 `/PKPilot0027/` 하위 경로에서 그대로 동작합니다.
- **정식 Release**: 계약은 R1.0 MVP 후보 인계까지이며, Release·태그는 PO 승인 사항입니다.

## 8. 테스트·증거

- 단위 테스트: `tests/unit/*.test.ts` (Vitest, 63개) — 스키마, 자산 무결성(data URL/base64/magic/디코딩 계약), 문서 연산, AI 초안 파싱·변환, 공급자 요청/응답 계약, SVG 직렬화·음성 시험, 출력 상한, 패키지, IndexedDB.
- E2E: `tests/e2e/u01…u08*.spec.ts` (Playwright) — U01~U07 기준 + REV01 P1/P2(`u08-rev01-p1-p2.spec.ts`).
- 상세 결과·파일 크기·스크린샷 경로·REV01 교정 전/후 증거는 [docs/QA_EVIDENCE.md](docs/QA_EVIDENCE.md)에 정리했습니다.

## 9. 라이선스·고지

- 서드파티 라이브러리와 폰트 고지는 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md), 폰트 라이선스 전문은 `docs/licenses/OFL-1.1-NotoSansKR.txt`에 있습니다.
- HD2Lab 공용 테마 자산의 출처는 [docs/BRAND_PROVENANCE.md](docs/BRAND_PROVENANCE.md)에 있습니다.
