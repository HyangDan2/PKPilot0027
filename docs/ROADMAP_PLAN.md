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

---

## 4. 실행 결과 (Delivered · 2026-12-26)

### 4.1 정직 집계

| 항목 | 결과 | 비고 |
| --- | --- | --- |
| **큐레이션 템플릿** | **124종** (R1.0 24 + R1.1–R3.0 신규 **100**) | 11개 선반: SNS 12 · 스토리 12 · 포스터 12 · 상품·브랜드 광고 12 · 배너 12 · 메뉴/가격표 10 · 상품 상세 10 · 유튜브 썸네일 10 · 프레젠테이션 표지 12 · 초대·안내 12 · 브랜드 소개 10 |
| **구조적 변형(파라메트릭) 템플릿** | **0종** | 색 반전·미러 복제로 수를 부풀리지 않음. `tests/unit/templateLibrary.test.ts`가 124종 전부의 정규화 레이아웃 시그니처 중복 0, 팔레트+타이포 3중 이상 재사용 0을 강제 |
| **장기 목표(300/1000)** | **미달성 (정직 표기)** | 이번 런은 "중복·저품질 없이 유지 가능한 정본 큐레이션"을 우선해 124종에서 멈춤. 300·1000은 다음 런의 콘텐츠 팩 확장 몫 |
| **아트 에셋** | **33장** (R1.0 실사풍 21 + 신규 편집 그래픽 12) | `public/templates/art/` 4.6MB, 전부 자체 생성·로컬 번들. 템플릿당 평균 사진 1~2장 + 도형·타이포 조합 |
| **썸네일** | **124장 WebP** (`public/templates/thumbs/` 3.4MB) | 앱 자체 Fabric 렌더러(`tools/thumbs/render.mjs`)로 생성, 갤러리에서 `loading="lazy"` |
| **문서 스키마** | `schemaVersion 2` (다중 페이지 `pages[]` + 활성 페이지 미러) | v1 문서는 읽을 때 자동 마이그레이션(단일 페이지). 패키지 `version 2`, v1 패키지 가져오기 호환 |
| **페이지 상한** | 24페이지/문서 | 초과 시 추가 거부(조용한 손실 없음) |
| **단위 테스트** | **12 files / 99 tests PASS** | 기존 78 + 신규 21 (스키마 v1→v2, 다중 페이지 연산, 디자인 토큰, 브랜드 적용, 비율 재구성, ZIP, 팔레트 양자화, 캠페인 빌더, v2 패키지, 템플릿 124 검증, PII 가드) |
| **E2E (Playwright)** | **14 files / 32 tests PASS** (데스크톱 29 + 모바일 3) | 기존 9개 회귀 + 신규 `u10`(R1.1) · `u11`(R2.0) · `u12`(R3.0) · `u13`(모바일 R1.1–R3.0) · `u14`(라이트/다크 시각 증거) |
| **번들** | 메인 `index` 1,311.53 kB(gzip 407.96) · CSS 포함 `dist` 16MB | 100종 레이아웃 빌더는 카테고리별 동적 청크 5.5–12.9 kB로 분리(열 때만 로드) |

### 4.2 마일스톤별 구현 요약

**R1.1 — 디자인 라이브러리 & 편집기**
- 레지스트리 분리: `src/templates/{types,catalog.data,registry,art,layouts/*}.ts` 메타는 메인 번들, 문서 빌더는 카테고리 동적 import.
- 갤러리: 검색(제목·카테고리·키워드) · 11개 카테고리 칩 · 비율 필터(1:1/4:5/16:9/9:16) · 즐겨찾기(localStorage 지속) · 최근 작업 · 빠른 미리보기 시트 · 1클릭 스튜디오 열기.
- 편집기: 디자인 토큰 탭(팔레트 10 · 폰트 페어링 9 · 조판 밀도 3, 잠긴 레이어 제외, Undo 1스텝) · 스냅 가이드(아트보드·다른 레이어의 엣지·중앙에 8px 흡착 + 가이드 라인) · 선택 바 빠른 정렬 6종 · 레이어 패널 순서/복제/표시/잠금/삭제 · 사진 레이어 교체·자르기(기존 경로 유지).

**R2.0 — AI Design Agent & Brand Studio**
- 브랜드 키트(local IndexedDB): 이름 · 역할 색(primary/secondary/accent) · 색상 팔레트 · 제목/본문 글꼴 · 톤 메모 · 로고. 원클릭 적용 = 팔레트 매핑 + 타이포 위계(헤딩/본문) + 선택적 로고 슬롯 삽입, **잠긴 레이어 불변**, Undo 1회.
- AI 디자인 에이전트: 브리프 → 새 방향 3안(BYOK Gemini 구조화 출력, E2E는 `geminiMock` 계약 검증) 또는 부분 수정(현재 문서 패치, 잠긴 레이어 보존). 참고 이미지는 **동의 체크 전에는 외부 전송 금지**(미동의 시 요청 0건 테스트). 키가 없으면 Live 버튼 비활성 + **로컬 카탈로그 3안(AI 미사용)**·**오프라인 팔레트 추출(캔버스 샘플링)** 동작, 화면 배지로 항상 출처 표시.
- 비율 재구성: 1:1·4:5·16:9·9:16 인플레이스 재배치(풀블리드 사진은 새 비율로 크롭 재적합, 밴드/텍스트는 균형 스케일), 레이어 수 보존, Undo 1회. 기존 "복제본 만들기" 유지.
- 캠페인 세트: 한 브리프 + 브랜드 키트 → 비율별 페이지(1:1·4:5·16:9·9:16 선택)를 **한 프로젝트의 다중 페이지**로 생성(로컬 레이아웃 엔진, AI 미사용 / BYOK Gemini 경로 분리·라벨링).

**R3.0 — 크리에이티브 프로덕션 스위트**
- 다중 페이지 엔진: 페이지 스트립(빈 페이지 비율 선택 · 템플릿으로 추가(검색 피커) · 복제 · 순서 이동 · 이름 변경 · 삭제(최소 1장)), PC·모바일 모두.
- 내보내기: 해상도 1×/2×/3×(픽셀 예산 사전 차단) · PNG 투명 배경 · **다중 페이지 PDF(페이지별 규격, 블리드 3/5mm, 재단 표시)** · SVG(벡터, 현재 페이지) · **배치 ZIP**(모든 페이지 PNG + `manifest.json`, 순수 JS STORE ZIP·CRC32·UTF-8 파일명).
- 프로젝트 매니저(검색·정렬·인라인 이름 변경·복제·삭제·열기) · 로컬 에셋 라이브러리(다중 업로드·페이지 추가·선택 이미지 레이어 교체·사용 중 삭제 차단) · v2 프로젝트 JSON 패키지 내보내기/가져오기(전 페이지 자산 포함, 기존 프로젝트 불변).

### 4.3 실제 검증한 산출물 (증거 폴더 `/workspace/work/pk27-r11-r30-evidence/`)

| 산출물 | 검증 결과 |
| --- | --- |
| `exports/u12-campaign-3p-bleed3mm.pdf` | **3페이지** (PyMuPDF) · 페이지별 크기 827×827 / 827×1029.5 / 1217×692 pt = 각 규격 + 3mm 블리드×2 (0.75pt/px 환산 일치) · 재단 표시 포함 |
| `exports/u12-transparent-1080.png` | 1080×1080 **RGBA** · alpha=0 픽셀 681,793개(아트보드 배경 제거 확인) |
| `exports/u12-poster-3x.png` | 3240×3240 (3× 배율) |
| `exports/u12-campaign-batch.zip` | `zipfile.testzip()` 정상 · **4 엔트리**(01/02/03 페이지 PNG + `manifest.json`) · manifest에 페이지 규격 기록 |
| `exports/u12-multipage.hd2design.json` | `version 2`, `schemaVersion 2`, `pages 3` (1080×1080 · 1080×1350 · 1600×900) |
| `logs/pii-audit.txt` | 금지 지명·핸들 **total_matches=0** (repo + evidence, 파일 150개 스캔) |
| `contact-sheet-new-100.jpg` · `contact-sheet-all-124.jpg` | 신규 100종 / 전체 124종 육안 검수 |

### 4.4 NOT RUN · 한계 (정직 표기)

1. **Live BYOK Gemini — NOT RUN**: 사용자 실키가 없어 실제 모델 호출은 미수행. 에이전트/부분수정/캠페인 AI 경로는 `tests/e2e/geminiMock.ts` 전송 계층 목으로 **계약 검증(Mock)** 만 수행. 응답 품질은 실키로 재검증 필요.
2. **물리 iOS/Android 기기 — NOT RUN**: Chromium iPhone 13 지표(390×844·844×390) 터치 탭만 검증.
3. **참고 이미지 완전 복원 불가**: 평면 이미지의 글자를 편집 가능한 텍스트로 되살리지 못함. 팔레트(로컬)·레이아웃 제안(BYOK)까지만.
4. **PDF는 래스터 포함**: 한글 글꼴 임베드 없이 고해상도 래스터. 벡터 출력은 SVG.
5. **ZIP은 무압축(STORE)**: 브라우저 내장 `CompressionStream` 비의존(호환성). PNG가 이미 압축돼 있어 용량 손실 미미.
6. **300/1000 템플릿 목표 미달**: 4.1 참고 — 중복·저품질 없이 124종 정본.
7. **`main` 병합·배포·릴리스 없음**: Draft PR만 생성, `main`·Pages·`.github` 무변경.

---

## 5. REV04 결과 — UI/UX · 아트 디렉션 교정 (2026-12-26)

> 앱 버전: `1.5.0-rev04.rework` (정직한 사전 릴리스 표기 — GA `3.0.0` 아님) · 브랜치 `feat/r11-r30-creative-studio` · **Draft PR #6 (병합 안 함)**
> 근거: `HyangDan2/PKPilot0027#5` 코멘트 `issuecomment-8087975864` (REV04)
> 커밋: `cdb6363`(Step 1 UI) · `c8473e4`(Step 2 아트·글꼴) · Step 3(공유 브리프·캠페인 드래프트·재비율 보존 테스트·버전/문서 동기화)

### 5.1 구현 상태 (Implementation status)

| 영역 | 상태 | 내용 |
| --- | --- | --- |
| 홈 — 아트워크 우선 | **구현** | 한 줄 컴포저(첨부·전송 아이콘만) · 컴팩트 검색 · 카테고리 칩 **한 줄 가로 스크롤** · 비율/즐겨찾기/개수는 필터 아이콘 시트로 분리 · 카드 메타·태그 제거(미리보기 모달에만) · 카드 도구는 호버/포커스/터치에서 노출. 모바일 첫 카드 `y 668 → 240`, 폴드 위 카드 `1 → 6`, 칩 줄 `5 → 1`. PC `y 507 → 211`, 폴드 위 `2 → 4`. |
| 스튜디오 — 단일 상단 바 | **구현** | Home · 프로젝트명/저장 표시 · Undo/Redo · 채팅 토글 · 편집 토글 · `＋` 요소 추가 · 기본 Download · More 메뉴(AI 에이전트·캠페인·비율 변경·프로젝트·설정·테마). |
| AI 채팅 패널 | **구현** | 기본 접힘(`chatCollapsed: true`, 스튜디오 진입 시마다). 아이콘/프롬프트로 열고 닫기. 빈 상태 문구·캔버스 팁 배너 제거(본문 텍스트 240 → 34자). |
| PageStrip | **구현** | 1페이지 = 인덱스+`＋` 뿐인 32px 바(PC 37px, 모바일 39px; 이전 55px/263px). 새 페이지 비율은 `＋` 메뉴 안에서만 선택(활성 비율과 혼동 없음). 다중 페이지는 칩 + `⋯` 페이지 메뉴(이름 변경·복제·순서·삭제). 모바일 캔버스 호스트 높이 354 → 458px(면적 30.4% → 50.9%). |
| 편집 컨트롤 | **구현** | 선택 객체 문맥 툴바(아이콘+`title`/`aria-label`) · 요소 추가는 `＋` 팝오버 · 레이어 행은 아이콘+이름만, 행 액션 6종은 선택 행에만 표시 · 속성 고급 옵션은 `<details>` 접기(수치 입력 보존). |
| Export 다이얼로그 | **구현** | 형식 카드(PNG/PDF/SVG) → 주 버튼. 배율 1×/2×/3×, 투명 PNG는 PNG에만, 블리드·재단 표시·전체 페이지는 PDF에만, ZIP은 다중 페이지일 때만. `인쇄 여백 (블리드)` 한 줄 고정(줄바꿈 버그 수정, 테스트 u15로 고정). |
| 아트 디렉션 | **구현** | 인쇄물 CTA 알약 제거 — 포스터는 각진 테두리 `stamp`, 메뉴·초대·표지·상품광고·브랜드 카드는 구분선+활자 `note`, 상세는 각진 채움 `stamp`(`kit.ts`). R1.0 인쇄 7종(t05·t07·t09·t10·t12·t22·t23)도 같은 관례. 디지털 4개 선반(SNS·스토리·배너·썸네일)은 pill 유지. |
| 템플릿 아트 배치 | **구현** | 42종 템플릿의 아트·설명을 교체(사진 반복 8종 → 분산). REV04 플레이트 40종 전부 템플릿에 배치. |
| AI 에이전트 / 캠페인 / 브리프 | **구현** | 공유 브리프(`state.brief`, localStorage) — 홈 입력·Agent 브리프·Campaign 헤드라인이 한 곳에서 오가며 재입력 없음. 캠페인 입력은 `campaignDraft`로 지속(재열기 시 유지), 브랜드 키트 자동 선택. 로컬 카탈로그 제안 vs BYOK Gemini 경로를 버튼·배너·배지로 분리. |
| 다중 페이지·비율 재구성 | **검증됨** | `reflow.ts`는 레이어 객체·id·순서·사용자 편집 텍스트·글꼴·잠금을 보존, 풀블리드 사진은 크롭 재적합(늘리지 않음), 텍스트 위계(제목 ≥ 부제×2) 유지. 활성 페이지만 재구성되고 다른 페이지는 불변. 신규 단위 테스트 3건. |
| 버전·문서 | **구현** | `package.json`·`APP_VERSION` = `1.5.0-rev04.rework`. `docs/FONT_CATALOG.md`, `docs/EXAMPLE_ASSETS.md` §7, `THIRD_PARTY_NOTICES.md`, 본 문서, `QA_EVIDENCE.md` 갱신. |

### 5.2 콘텐츠·라이브러리 수량 vs 목표 (정직 집계)

| 항목 | REV04 실측 | #5 장기 목표 | 판정 · 비고 |
| --- | --- | --- | --- |
| 큐레이션 템플릿 | **124종** (11개 선반) | 300 / 1000 | **미달** — 정본 124종 유지, 중복·미러 부풀리기 없음 |
| 글꼴 패밀리 | **60** — 한글 지원 **27** + 라틴 전용 **33** | 100+ 패밀리 (한글 20+) | **한글 20+ 달성 / 전체 100+ 미달(60/100)**. 가변·정적 69개 woff2 18.4MB, 전부 OFL 1.1, 지연 로딩 |
| 글꼴 페어링(타입 세트) | **29종** (기존 9 + 20) | — | `src/domain/tokens.ts` |
| 아트 에셋 | **73종** — 사진 21 + R1.1 그래픽 12 + REV04 플레이트 40 | "풀 확장" | 40종 전부 템플릿 배치(테스트 강제), 전부 자체 제작 |
| 갤러리 썸네일 | **124장** WebP | 124 일치 | REV04 전체 재렌더 |
| 인쇄물 CTA 관례 | pill 0 (인쇄 7개 선반) · stamp/note 사용 | 웹 CTA 반복 제거 | 디지털 4개 선반만 pill |
| 단위 테스트 | **13 files / 107 tests PASS** | — | 신규 `fontCatalog.test.ts`(5), 도메인 보존 테스트(3) 포함 |
| E2E | **15 files / 36 tests PASS** (데스크톱 33 + 모바일 3) | 전부 PASS | 신규 `u15-rev04-ui.spec.ts`(4) 포함 |

### 5.3 Live AI / 실기기 상태 (NOT RUN 정직 표기)

| 항목 | 상태 | 근거 · 비고 |
| --- | --- | --- |
| Live BYOK Gemini | **NOT RUN** | 실키 없음. 에이전트·부분 수정·캠페인 AI 경로는 `tests/e2e/geminiMock.ts` 목 전송 계약 테스트만 통과. 화면 배너에 `Live AI NOT RUN` 표기 |
| 물리 iOS/Android 기기 | **NOT RUN** | Playwright Chromium iPhone 13 지표(390×844, 844×390)만 검증 |
| `main` 병합 · Pages · Release | **NOT RUN** | Draft PR #6만 갱신. `main`·`.github/` 무변경 |
| PDF 한글 임베드 | **미구현(한계)** | 고해상도 래스터 PDF, 벡터는 SVG |
| 참고 이미지 완전 복원 | **불가(한계)** | 팔레트(로컬)·레이아웃 제안(BYOK)까지 |

