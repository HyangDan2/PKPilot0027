# PKPilot0027 #5 — R1.0 → R1.1 → R2.0 → R3.0 실행 계획 · 설계 계약

> 기준선: `feat/r10-ai-first-redesign` @ `3f37caf` (R1.0 REV02, 24 템플릿)
> 작업 브랜치: `feat/r11-r30-creative-studio` (Draft PR → `feat/r10-ai-first-redesign`, 병합 안 함)
> 원칙: **Simple, but Strong** — 로컬 우선(Fabric + IndexedDB + BYOK Gemini), 백엔드·시스템 키 없음, 편집 가능한 레이어 문서 하나.

## 1. R1.0 현재 인벤토리 (3f37caf)

| 영역 | 현재 구현 | 파일 |
|---|---|---|
| 문서 계약 | `schemaVersion: 1`, 단일 `artboard + layers[]`(text/shape/image), strict zod, 자산 data URL 무결성 | `src/domain/schema.ts` |
| 편집 연산 | 레이어 추가/삭제/복제/정렬/그룹/순서, `resizeCopy`(복제본), 브랜드 로고 | `src/domain/documentOps.ts` |
| 저장 | IndexedDB `projects / assets / brandKits / kv`, 자동저장(320ms), `.hd2design.json` 패키지 | `src/db/idb.ts`, `src/domain/package.ts` |
| 렌더 | Fabric 7 `Canvas`/`StaticCanvas`, 폰트 로드 후 측정, 1~4x 예산 상한(24M px) | `src/editor/fabricSync.ts`, `src/editor/exporters.ts` |
| 내보내기 | PNG(blob/dataURL), PDF(jsPDF 래스터 1장), SVG(벡터) | `src/editor/exporters.ts`, `src/domain/svgExport.ts` |
| AI | BYOK Gemini 텍스트 → strict plan JSON → (선택) 이미지 생성 → 문서 레이어. 채팅 부분 수정/전체 재생성 | `src/ai/engine.ts`, `plan.ts`, `planSchema.ts`, `gemini.ts`, `prompt.ts` |
| 템플릿 | 6개 선반 × 4 = 24종, `src/examples/templates/*.ts` 정적 문서, 썸네일 WebP | `src/examples/` |
| UI | 홈(한 줄 요청 + 최근 작업 + 갤러리), 스튜디오(대화 패널·캔버스·편집 드로어 3탭·내보내기 메뉴·크기 변경 다이얼로그) | `src/components/` |
| 폰트 | 번들 OFL 9개 패밀리(Pretendard Variable 포함), CSS 스택 | `src/styles/fonts.css`, `src/domain/schema.ts` |
| 검증 | Vitest 78, Playwright E2E 9 스펙(PC + 모바일 1) | `tests/` |

## 2. 목표 아키텍처 (단일 엔진 · 공통 스키마 확장)

```
[Template Registry]  meta(검색/필터, 메인 번들) ──lazy──▶ doc builder(열 때 생성)
        │
        ▼
[Document v2]  pages[] + activePageIndex + artboard/layers(활성 페이지 미러) + brandKitId
        │           ▲ schemaVersion 1 문서/패키지는 parseDocument에서 자동 마이그레이션
        ▼
[Domain Ops]  documentOps · pages · reflow(비율 재구성) · tokens(팔레트/폰트/조판) · brand(키트 적용) · zip · campaign
        │
        ▼
[Store]  단일 updateDoc() 초크포인트 → 활성 페이지 동기화 + Undo/Redo(60) + 자동저장
        │
        ├── Fabric 캔버스(스냅 가이드)      ├── Export Pipeline(PNG/PDF/SVG/ZIP)
        └── AI Agent(BYOK Gemini)           └── IndexedDB(projects/assets/brandKits/kv)
```

### 2.1 문서 스키마 v2 (뒤 호환 확장)
- `SCHEMA_VERSION = 2`.
- 새 `PageSchema`: `{ id, name, artboard, layers }`.
- `DesignDocument`: 기존 필드 유지 + `pages: Page[] (1..24)`, `activePageIndex`, `schemaVersion: 2`.
  - **불변식**: `doc.artboard / doc.layers`는 `doc.pages[doc.activePageIndex]`의 미러다. 파생 연산(캔버스·내보내기·AI)은 기존처럼 `doc.artboard/layers`만 읽고, 쓰기는 `updateDoc()` 초크포인트에서 `syncActivePage()`가 페이지로 되돌려 쓴다.
  - 이 설계로 기존 4,000여 줄의 편집·렌더·AI 경로를 다시 쓰지 않고 다중 페이지를 얻는다.
- **마이그레이션**: `parseDocument(raw)`가 `schemaVersion: 1`을 만나면 v1 strict 스키마로 검증한 뒤 `pages: [ { page 1 } ]`로 승격한다. IndexedDB 프로젝트, 패키지 가져오기, 구형 템플릿 문서 모두 같은 경로.
- 패키지: `PACKAGE_VERSION = 2`, v1/v2 모두 읽고 항상 v2로 정규화. `assets / brandKits` 포함은 동일.

### 2.2 BrandKit 확장 (뒤 호환)
- 기존 `colors[]`, `fonts{heading,body}`, `logoAssetId` 유지 + 선택 필드 `roles{primary,secondary,accent}` · `toneNotes`.
- 적용 규칙 `applyBrandKit(doc, kit, assets, opts)`:
  - 팔레트 토큰 재매핑(배경→배경 역할, 텍스트/도형 색을 명도·채도 역할로 매핑),
  - 타이포그래피(글자 크기 상위 헤딩 레이어 → heading, 나머지 → body),
  - 선택 시 로고 슬롯 삽입,
  - **잠긴 레이어는 절대 건드리지 않음**. 전부 `updateDoc()` 1스텝 → Undo 1회로 복원.

### 2.3 템플릿 레지스트리 분리
- `src/templates/types.ts` — 카테고리(11종)·메타 타입.
- `src/templates/catalog.ts` — 메타만(제목·카테고리·비율·스타일·검색어·대표 여부). 메인 번들에 작게 유지.
- `src/templates/entries/<category>.ts` — 메타 + 문서 빌더(열 때만 레이어 생성).
- `src/templates/registry.ts` — `TEMPLATES`(메타 배열)·`searchTemplates`·`loadTemplateDoc(id)`(동적 import) 공개 API. UI 컴포넌트는 카탈로그 데이터를 직접 알지 못한다.
- R1.0의 24종(`src/examples/`)은 그대로 유지하고 레지스트리에 합류시킨다(기존 `tpl_` id·문서 무손상).

### 2.4 내보내기 파이프라인
- `exportPng(doc, assets, scale, { transparent })` → 투명 배경 옵션(아트보드 배경 생략).
- `exportPdf(pages, assets, { scale, bleedMm, cropMarks })` → 1페이지 = 1PDF 페이지(페이지별 규격), 인쇄 여백(블리드)과 재단 표시.
- `exportPdfMulti` / `exportBatchZip(pages, assets, scale)` → 모든 페이지 PNG + `manifest.json`을 담은 표준 ZIP(순수 JS, CRC32, store).
- UI: `ExportDialog` — 형식(PNG/PDF/SVG) · 배율(1×/2×/3×) · 페이지 범위(현재/전체) · 투명 배경 · 블리드/재단 표시 · ZIP 일괄.

### 2.5 단계별 산출물

| 단계 | 핵심 결과물 |
|---|---|
| **R1.1** | 템플릿 120종(6개 기존 선반 12종씩 + 신규 5개 선반), 레지스트리 분리, 썸네일 WebP/지연 로딩, 검색·카테고리·비율·즐겨찾기·미리보기, 디자인 토큰(팔레트/폰트페어링/조판), 스냅 가이드+빠른 정렬, 레이어 패널(순서/잠금/숨김/복제/삭제), 이미지 자르기/교체 |
| **R2.0** | 브랜드 키트(역할 색·로고·폰트페어링·톤 메모) + 원클릭 적용(Undo), AI 디자인 에이전트(브리프→3방향, BYOK/로컬 명시 구분, 참조 이미지 동의), 비율 재구성(1:1/4:5/16:9/9:16, 레이어 보존·Undo), 부분 수정 vs 전체 재생성, 참고 이미지(로컬 팔레트 추출 + BYOK 레이아웃 제안, 한계 명시), 캠페인 세트(멀티 페이지) |
| **R3.0** | 다중 페이지 엔진(v2), 페이지 스트립(추가/템플릿/복제/순서/이름/삭제), 템플릿 120종(정직 집계), 상업용 내보내기(배율·투명·블리드·재단·다중 PDF·ZIP 배치), 프로젝트 매니저(이름/복제/삭제/검색/정렬), 로컬 에셋 라이브러리, JSON 패키지 v2 |

### 2.6 정직성 · 경계
- **Live Gemini**: 실제 사용자 키 없이는 `NOT RUN`. E2E는 기존 `geminiMock` 경로로 **계약 검증(Mock)**만 수행하고 실모델 성공으로 표기하지 않는다.
- **물리 모바일**: Playwright 모바일 뷰포트(390×844)만 검증, 실기기 `NOT RUN`.
- **Mock/로컬 흐름**: 키 없이 동작하는 로컬 레이아웃 제안·캠페인 빌더·팔레트 추출은 화면에서 "로컬 · AI 미사용"으로 명시한다. 키워드 매칭으로 AI 생성인 척하지 않는다.
- **예시 데이터 규칙**: 모든 템플릿·픽스처 위치는 `서울시 강남구` / `GANGNAM`, 인명은 일본식 가상 이름만. 실거주 생활권 지명·실사용자 인명 0건(유닛 가드 + grep 감사; 검사 목록은 문서에 원문 표기하지 않음).
- **금지 범위**: main/Pages/`.github` 수정, 병합·배포·릴리스, 외부 서버/계정/과금/마켓/클라우드, 동영상 편집.

## 3. 검증 계획
1. `npm run typecheck` · `npm run test`(유닛: 스키마 마이그레이션, 브랜드 적용, 비율 재구성, 다중 페이지, ZIP/내보내기 헬퍼, 토큰, 템플릿 유일성, PII 가드) · `npm run build`.
2. `npx playwright test` — 기존 9개 스펙 회귀 + R1.1/R2.0/R3.0 신규 스펙(PC 1440×900, 모바일 390×844).
3. 증거: `/workspace/work/pk27-r11-r30-evidence/` — 로그, 스크린샷(라이트/다크·PC/모바일), 콘택트 시트, 실제 산출물(다중 PDF 페이지 수, 투명 PNG 알파, ZIP 엔트리 수), PII grep.
