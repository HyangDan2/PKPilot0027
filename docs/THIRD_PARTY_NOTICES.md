# 제3자 고지 · 라이선스 (THIRD_PARTY_NOTICES)

이 문서는 `HyangDan2/PKPilot0027` (HD2Lab AI Design Studio)에 번들된 제3자 구성요소와 자체 제작 자산의 라이선스를 기록합니다. **REV07 (2026-12-27)** 기준입니다.

## 1. 번들 글꼴 — SIL Open Font License 1.1 (120 패밀리 · 139 woff2 · 27.07 MB)

- **패밀리**: 120개 번들(한글 지원 39 + 라틴 전용 81) + 시스템 대체 `Georgia`·`Arial`(번들 아님). 전부 **SIL Open Font License 1.1**로 배포됩니다.
- **라이선스 전문**: 패밀리별 원문 `docs/licenses/OFL-1.1-<Id>.txt` **120개**를 저장소에 보존했습니다(각 원본 `OFL.txt`에 `SIL OPEN FONT LICENSE Version 1.1` 문구가 실제로 존재하는지 검증 후 수록).
- **출처**: [google/fonts](https://github.com/google/fonts) `ofl/<slug>/` 공식 배포본에서 받은 TTF를 `fontTools.pyftsubset`으로 아웃라인 변형 없이 서브셋 후 woff2로 변환했습니다(기존 Pretendard 1종 포함). 패밀리별 원본 URL·woff2 SHA-256·바이트 수는 `src/fonts/catalog.json`과 `docs/FONT_CATALOG.md`에 전수 기록되어 있습니다.
- **REV06 추가 60 패밀리(한글 12 + 라틴 48)**: `Noto Sans KR`(가변, 가중 100–900) · `Asta Sans` · `Cute Font` · `Diphylleia` · `Dokdo` · `Gamja Flower` · `Gasoek One` · `Grandiflora One` · `Moirai One` · `Orbit` · `Single Day` · `Stylish` / 라틴 48종(sans 16, serif 9, display 10, hand 9, mono 4 — `docs/FONT_CATALOG.md`의 라틴 표 참조).
- **의무 사항**: OFL 1.1에 따라 글꼴은 수정·재배포가 허용되며, 저작권 고지와 라이선스 전문을 동봉했습니다(위 `docs/licenses/`). 서브셋 파일은 이름 변경 없이 원 패밀리 키를 사용합니다(`OFL-1.1`의 Reserved Font Name 조항은 원문에 별도 RFN이 선언된 경우에만 적용되며, 본 카탈로그는 google/fonts `ofl/` 원문을 그대로 보존합니다).
- **앱/문서 본문 라이선스**: 사용자가 생성한 문서 내 글꼴 사용은 OFL 1.1을 따릅니다. 글꼴 파일 자체를 판매하거나 단독 재배포하지 않습니다.

## 2. HD2Lab 자체 제작 자산 — CC0 1.0 Universal

- **재사용 에셋 라이브러리 364종**: 기존 사진·그래픽 플레이트 74종(R1.0–REV05, HD2Lab 원본) + REV06 신규 240종(Canvas 2D 절차 생성, `tools/assets/gen-rev06-library.mjs`) + REV07 신규 50종(산업 사진 30종 + 차트 12종 + 아이콘 8종, `tools/assets/build_rev07_library.py`·`gen-rev07-charts.mjs`). 전부 **CC0-1.0** public domain dedication — `docs/licenses/CC0-1.0-HD2Lab-REV06.txt`·`docs/licenses/CC0-1.0-HD2Lab-REV07.txt` 참조.
- **제3자 사진·스톡·아이콘 라이브러리·생성형 이미지 0개**. 배지·프레임·아이콘·데코 이미지에 글자·로고·인물·워터마크 없음. 파일별 SHA-256·출처·라이선스는 `src/library/generated.json`·`src/library/existing.json`과 `docs/EXAMPLE_ASSETS.md` §9에 전수 기록.
- **템플릿 145종**(R1.0 24 + R1.1–R3.0 100 + REV06 21)과 썸네일 145장도 HD2Lab 자체 제작입니다. REV07에서 템플릿 수는 그대로이며 멀티페이지 덱 4장(비교표·플로우차트·에디토리얼·이미지 쇼케이스)이 추가되어 38슬라이드가 되었고, 아트 77종(기존 74 + REV07 사진 3종: 사운드바·스피어 스피커·거실)만 사용합니다. 레이아웃·카피·색상·활자 페어링은 자체 제작입니다.

## 3. 오픈소스 소프트웨어 (직접 의존성)

| 패키지 | 버전 | 라이선스 | 용도 |
| --- | --- | --- | --- |
| fabric | 7.4.0 | MIT | Canvas 2D 캔버스 편집 엔진 |
| idb | 8.0.4 | ISC | IndexedDB 래퍼(프로젝트·에셋·KV 로컬 저장) |
| jspdf | 4.2.1 | MIT | 멀티페이지 PDF 내보내기 |
| react / react-dom | 19.3.1 | MIT | UI 렌더링 |
| zod | 4.6.7 | MIT | AI 계획·문서·에셋 스키마 검증 |
| vite | 8.4.5 | MIT | 빌드·개발 서버 (dev) |
| typescript | 5.9.3 | Apache-2.0 | 타입 검사 (dev) |
| vitest | 5.1.2 | MIT | 단위 테스트 (dev) |
| jsdom | 31.3.0 | MIT | 단위 테스트 DOM 환경 (dev) |
| fake-indexeddb | 6.2.9 | Apache-2.0 | 단위 테스트 IndexedDB (dev) |
| @playwright/test | 1.65.1 | Apache-2.0 | E2E 테스트 (dev) |

간접 의존성의 라이선스는 각 패키지의 `node_modules/*/LICENSE`와 `package-lock.json`을 따릅니다. 빌드 결과(`dist/`)에는 위 런타임 의존성 코드와 번들 글꼴·에셋이 포함됩니다.

## 4. 라이브 AI · 사용자 데이터

- **Live BYOK Gemini**: 실 API 키·실 모델 호출은 본 검증에서 **NOT RUN**입니다. 테스트는 계약 형태의 로컬 목 전송(`tests/e2e/geminiMock.ts`)과 단위 테스트 목으로만 수행했습니다.
- 사용자가 업로드하거나 생성한 프로젝트·에셋은 브라우저 IndexedDB에만 저장되며, 이 저장소·문서에는 포함되지 않습니다.

