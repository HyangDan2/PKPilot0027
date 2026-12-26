# 글꼴 카탈로그 (REV06) — 데이터 레지스트리 · **120개 번들 패밀리**

`src/fonts/catalog.json`(생성 원본) · `src/fonts/catalog.ts`(타입·검색 헬퍼) · `src/styles/fonts.css`의 `@font-face`(지연 로딩)가 한 벌입니다.
문서의 `fontFamily`는 고정 enum이 아니라 이 카탈로그의 `family` 키를 쓰며, 기존 키(`Noto Sans KR`, `Georgia`, `Arial`, `Pretendard`, `Noto Serif KR`, `Gowun Batang`, `Black Han Sans`, `Nanum Pen Script`, `Playfair Display`, `Bebas Neue`, `Space Grotesk`)는 그대로 유효합니다.

## 정직한 집계 (REV06)

| 항목 | REV05 | **REV06 (현재)** | #5 R1.1 목표 | 비고 |
| --- | --- | --- | --- | --- |
| 번들 글꼴 패밀리 | 60 | **120** (한글 지원 39 + 라틴 전용 81) | 100+ 패밀리 | **달성** — REV06에서 60개 패밀리 추가(한글 12 + 라틴 48), 전부 `google/fonts` `ofl/` 실물 OFL 1.1 |
| woff2 파일 | 69개 · 18.41 MB | **139개 · 27.07 MB** (28,382,472 B) | — | 정적 번들 파일, 초기 로드 0(문서에 쓰인 글꼴만 지연 요청) |
| 한글 지원 패밀리 | 27 | **39** | 20+ | 현대 한글 음절 전체(11,172자) + 자모 + 라틴 + 문장부호 서브셋 |
| 라틴 전용 패밀리 | 33 | **81** | — | 스택 두 번째 자리에 번들 한글 서체가 붙어 한글이 시스템 비트맵으로 떨어지지 않음 |
| 라이선스 | OFL 1.1 60 | **SIL OFL 1.1 120/120** | 실제 라이선스 증빙 | 패밀리별 전문 `docs/licenses/OFL-1.1-*.txt` 120개 · 카탈로그에 원본 URL·파일 SHA-256 기록 |
| 시스템 대체 | Georgia, Arial | Georgia, Arial | — | 번들 아님(`bundled:false`), 레거시 호환 별칭 |

> **REV06 변경점** — `Noto Sans KR`가 REV04의 Pretendard 별칭에서 **실제 번들 가변 패밀리**(100–900, `NotoSansKRVariable.woff2`, OFL 1.1)로 승격되었고, 새 한글 12종(Asta Sans·Cute Font·Diphylleia·Dokdo·Gamja Flower·Gasoek One·Grandiflora One·Moirai One·Orbit·Single Day·Stylish)과 새 라틴 48종(sans 16 · serif 9 · display 10 · hand 9 · mono 4)이 추가되었습니다. 60개 추가 패밀리의 `@font-face`는 `font-display: swap` + 유니코드 서브셋으로 선언만 되어 있고 실제로 문서에 쓰일 때만 내려받습니다. 새 패밀리에는 한글·영문 검색 별칭(`FONT_SEARCH_ALIASES`)이 붙었습니다.

## 한글 지원 글꼴 (39) — 글리프: 한글 11,172음절 + 라틴 + 문장부호

| 패밀리 키 | 분류 | 굵기 | 가변 | 파일 | 크기 | 라이선스·원본 | SHA-256(앞 16) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `Pretendard` | sans | 45~920 | 예 | PretendardVariable.woff2 | 2,057,688 B | OFL-1.1 · `OFL-1.1-Pretendard.txt` · [orioncactus/pretendard](https://github.com/orioncactus/pretendard) | 9599f12fd42fc0bc… |
| `Noto Serif KR` | serif | 200~900 | 예 | NotoSerifKR-Variable.woff2 | 1,809,952 B | OFL-1.1 · `OFL-1.1-NotoSerifKR.txt` · [ofl/notoserifkr](https://github.com/google/fonts/tree/main/ofl/notoserifkr) | cb2243c9cbefec09… |
| `Gowun Batang` | serif | 400,700 | 아니오 | GowunBatang-Regular.woff2, GowunBatang-Bold.woff2 | 910,504 B | OFL-1.1 · `OFL-1.1-GowunBatang.txt` · [ofl/gowunbatang](https://github.com/google/fonts/tree/main/ofl/gowunbatang) | f319e3a4d12008af…, 5c7e06e8eb9b0199… |
| `Black Han Sans` | display | 400 | 아니오 | BlackHanSans-Regular.woff2 | 89,848 B | OFL-1.1 · `OFL-1.1-BlackHanSans.txt` · [ofl/blackhansans](https://github.com/google/fonts/tree/main/ofl/blackhansans) | 2d5e969695db4f3e… |
| `Nanum Pen Script` | hand | 400 | 아니오 | NanumPenScript-Regular.woff2 | 459,704 B | OFL-1.1 · `OFL-1.1-NanumPenScript.txt` · [ofl/nanumpenscript](https://github.com/google/fonts/tree/main/ofl/nanumpenscript) | f12abda8c1972d10… |
| `Nanum Gothic` | sans | 400,700 | 아니오 | NanumGothic400.woff2, NanumGothic700.woff2 | 768,636 B | OFL-1.1 · `OFL-1.1-NanumGothic.txt` · [ofl/nanumgothic](https://github.com/google/fonts/tree/main/ofl/nanumgothic) | d987a11b56086b94…, ea1ec5ad6a1b69dc… |
| `Nanum Myeongjo` | serif | 400,700 | 아니오 | NanumMyeongjo400.woff2, NanumMyeongjo700.woff2 | 1,083,136 B | OFL-1.1 · `OFL-1.1-NanumMyeongjo.txt` · [ofl/nanummyeongjo](https://github.com/google/fonts/tree/main/ofl/nanummyeongjo) | c5d70a51e550df85…, 12337071b5a9c265… |
| `Nanum Brush Script` | hand | 400 | 아니오 | NanumBrushScript400.woff2 | 570,436 B | OFL-1.1 · `OFL-1.1-NanumBrushScript.txt` · [ofl/nanumbrushscript](https://github.com/google/fonts/tree/main/ofl/nanumbrushscript) | 017e052cd967ff40… |
| `Do Hyeon` | display | 400 | 아니오 | DoHyeon400.woff2 | 174,788 B | OFL-1.1 · `OFL-1.1-DoHyeon.txt` · [ofl/dohyeon](https://github.com/google/fonts/tree/main/ofl/dohyeon) | 3871b11c2df76a1c… |
| `Jua` | display | 400 | 아니오 | Jua400.woff2 | 363,604 B | OFL-1.1 · `OFL-1.1-Jua.txt` · [ofl/jua](https://github.com/google/fonts/tree/main/ofl/jua) | b97a89ef61339459… |
| `Gaegu` | hand | 400,700 | 아니오 | Gaegu400.woff2, Gaegu700.woff2 | 774,992 B | OFL-1.1 · `OFL-1.1-Gaegu.txt` · [ofl/gaegu](https://github.com/google/fonts/tree/main/ofl/gaegu) | 747d57f6e9fe0312…, 456316dc0853e09f… |
| `Hi Melody` | hand | 400 | 아니오 | HiMelody400.woff2 | 807,248 B | OFL-1.1 · `OFL-1.1-HiMelody.txt` · [ofl/himelody](https://github.com/google/fonts/tree/main/ofl/himelody) | 428697df2af94243… |
| `Gowun Dodum` | sans | 400 | 아니오 | GowunDodum400.woff2 | 391,044 B | OFL-1.1 · `OFL-1.1-GowunDodum.txt` · [ofl/gowundodum](https://github.com/google/fonts/tree/main/ofl/gowundodum) | 64cd80c5250471a8… |
| `Song Myung` | serif | 400 | 아니오 | SongMyung400.woff2 | 303,892 B | OFL-1.1 · `OFL-1.1-SongMyung.txt` · [ofl/songmyung](https://github.com/google/fonts/tree/main/ofl/songmyung) | 519db6b4ae7b4f06… |
| `Yeon Sung` | hand | 400 | 아니오 | YeonSung400.woff2 | 501,108 B | OFL-1.1 · `OFL-1.1-YeonSung.txt` · [ofl/yeonsung](https://github.com/google/fonts/tree/main/ofl/yeonsung) | 5f4dfa7ec38e0f33… |
| `Poor Story` | display | 400 | 아니오 | PoorStory400.woff2 | 407,916 B | OFL-1.1 · `OFL-1.1-PoorStory.txt` · [ofl/poorstory](https://github.com/google/fonts/tree/main/ofl/poorstory) | 0b8a4629668aae2c… |
| `Dongle` | display | 400,700 | 아니오 | Dongle400.woff2, Dongle700.woff2 | 383,600 B | OFL-1.1 · `OFL-1.1-Dongle.txt` · [ofl/dongle](https://github.com/google/fonts/tree/main/ofl/dongle) | 01d186a4b650f7f8…, 4998b4a9f94d4619… |
| `Hahmlet` | serif | 400 | 예 | HahmletVariable.woff2 | 641,840 B | OFL-1.1 · `OFL-1.1-Hahmlet.txt` · [ofl/hahmlet](https://github.com/google/fonts/tree/main/ofl/hahmlet) | 1f13ee07da3babd3… |
| `IBM Plex Sans KR` | sans | 400,700 | 아니오 | IBMPlexSansKR400.woff2, IBMPlexSansKR700.woff2 | 1,031,380 B | OFL-1.1 · `OFL-1.1-IBMPlexSansKR.txt` · [ofl/ibmplexsanskr](https://github.com/google/fonts/tree/main/ofl/ibmplexsanskr) | b931780fef64da48…, 8f90a98aee659ec7… |
| `Gothic A1` | sans | 400,700 | 아니오 | GothicA1400.woff2, GothicA1700.woff2 | 514,656 B | OFL-1.1 · `OFL-1.1-GothicA1.txt` · [ofl/gothica1](https://github.com/google/fonts/tree/main/ofl/gothica1) | 47a51ddf02c5758e…, b5813947ca08d3b6… |
| `Gugi` | display | 400 | 아니오 | Gugi400.woff2 | 176,304 B | OFL-1.1 · `OFL-1.1-Gugi.txt` · [ofl/gugi](https://github.com/google/fonts/tree/main/ofl/gugi) | ea787968760729f4… |
| `Bagel Fat One` | display | 400 | 아니오 | BagelFatOne400.woff2 | 426,084 B | OFL-1.1 · `OFL-1.1-BagelFatOne.txt` · [ofl/bagelfatone](https://github.com/google/fonts/tree/main/ofl/bagelfatone) | 0e84cd60aa8ea733… |
| `Sunflower` | sans | 400 | 아니오 | Sunflower700.woff2 | 131,876 B | OFL-1.1 · `OFL-1.1-Sunflower.txt` · [ofl/sunflower](https://github.com/google/fonts/tree/main/ofl/sunflower) | eece7bf746b4482e… |
| `Nanum Gothic Coding` | mono | 400,700 | 아니오 | NanumGothicCoding400.woff2, NanumGothicCoding700.woff2 | 1,070,248 B | OFL-1.1 · `OFL-1.1-NanumGothicCoding.txt` · [ofl/nanumgothiccoding](https://github.com/google/fonts/tree/main/ofl/nanumgothiccoding) | 2ecab0bc3c4e0f42…, 8aff1aafa3bfc704… |
| `East Sea Dokdo` | hand | 400 | 아니오 | EastSeaDokdo400.woff2 | 237,348 B | OFL-1.1 · `OFL-1.1-EastSeaDokdo.txt` · [ofl/eastseadokdo](https://github.com/google/fonts/tree/main/ofl/eastseadokdo) | 597875769cb45861… |
| `Kirang Haerang` | display | 400 | 아니오 | KirangHaerang400.woff2 | 775,500 B | OFL-1.1 · `OFL-1.1-KirangHaerang.txt` · [ofl/kiranghaerang](https://github.com/google/fonts/tree/main/ofl/kiranghaerang) | d055f6c082dc7ed5… |
| `Black And White Picture` | display | 400 | 아니오 | BlackAndWhitePicture900.woff2 | 439,472 B | OFL-1.1 · `OFL-1.1-BlackAndWhitePicture.txt` · [ofl/blackandwhitepicture](https://github.com/google/fonts/tree/main/ofl/blackandwhitepicture) | 1ababad010449362… |
| `Noto Sans KR` | sans | 100~900 | 예 | NotoSansKRVariable.woff2 | 1,073,592 B | OFL-1.1 · `OFL-1.1-NotoSansKR.txt` · [ofl/notosanskr](https://github.com/google/fonts/tree/main/ofl/notosanskr) | 2b6647211a411280… |
| `Asta Sans` | sans | 300~800 | 예 | AstaSansVariable.woff2 | 951,096 B | OFL-1.1 · `OFL-1.1-AstaSans.txt` · [ofl/astasans](https://github.com/google/fonts/tree/main/ofl/astasans) | 7efa047bacd26cb8… |
| `Cute Font` | display | 400 | 아니오 | CuteFont400.woff2 | 135,928 B | OFL-1.1 · `OFL-1.1-CuteFont.txt` · [ofl/cutefont](https://github.com/google/fonts/tree/main/ofl/cutefont) | 5d501859da30baf5… |
| `Diphylleia` | serif | 400 | 아니오 | Diphylleia400.woff2 | 384,504 B | OFL-1.1 · `OFL-1.1-Diphylleia.txt` · [ofl/diphylleia](https://github.com/google/fonts/tree/main/ofl/diphylleia) | 954d0c64601dbd39… |
| `Dokdo` | hand | 400 | 아니오 | Dokdo400.woff2 | 406,556 B | OFL-1.1 · `OFL-1.1-Dokdo.txt` · [ofl/dokdo](https://github.com/google/fonts/tree/main/ofl/dokdo) | a9542a12e498f0f0… |
| `Gamja Flower` | hand | 400 | 아니오 | GamjaFlower400.woff2 | 854,268 B | OFL-1.1 · `OFL-1.1-GamjaFlower.txt` · [ofl/gamjaflower](https://github.com/google/fonts/tree/main/ofl/gamjaflower) | 0b7f7bc1710c844c… |
| `Gasoek One` | display | 400 | 아니오 | GasoekOne400.woff2 | 292,132 B | OFL-1.1 · `OFL-1.1-GasoekOne.txt` · [ofl/gasoekone](https://github.com/google/fonts/tree/main/ofl/gasoekone) | 1c2fe14515a8adbf… |
| `Grandiflora One` | serif | 400 | 아니오 | GrandifloraOne400.woff2 | 331,512 B | OFL-1.1 · `OFL-1.1-GrandifloraOne.txt` · [ofl/grandifloraone](https://github.com/google/fonts/tree/main/ofl/grandifloraone) | 8f42433e87c9ac91… |
| `Moirai One` | display | 400 | 아니오 | MoiraiOne400.woff2 | 527,348 B | OFL-1.1 · `OFL-1.1-MoiraiOne.txt` · [ofl/moiraione](https://github.com/google/fonts/tree/main/ofl/moiraione) | adb9d12fdeb93b10… |
| `Orbit` | sans | 400 | 아니오 | Orbit400.woff2 | 203,196 B | OFL-1.1 · `OFL-1.1-Orbit.txt` · [ofl/orbit](https://github.com/google/fonts/tree/main/ofl/orbit) | bac30db4263cf9b3… |
| `Single Day` | display | 400 | 아니오 | SingleDay400.woff2 | 91,208 B | OFL-1.1 · `OFL-1.1-SingleDay.txt` · [ofl/singleday](https://github.com/google/fonts/tree/main/ofl/singleday) | 2cf6f47cad8d4bac… |
| `Stylish` | display | 400 | 아니오 | Stylish400.woff2 | 965,816 B | OFL-1.1 · `OFL-1.1-Stylish.txt` · [ofl/stylish](https://github.com/google/fonts/tree/main/ofl/stylish) | 938083c649e44f3a… |

## 라틴 전용 글꼴 (81) — 글리프: 라틴 + 문장부호 (한글은 스택의 번들 한글 서체로 폴백)

| 패밀리 키 | 분류 | 굵기 | 가변 | 파일 | 크기 | 라이선스·원본 | SHA-256(앞 16) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `Playfair Display` | serif | 400~900 | 예 | PlayfairDisplay-Variable.woff2 | 50,100 B | OFL-1.1 · `OFL-1.1-PlayfairDisplay.txt` · [ofl/playfairdisplay](https://github.com/google/fonts/tree/main/ofl/playfairdisplay) | 8e3aed7710a60ae0… |
| `Bebas Neue` | display | 400 | 아니오 | BebasNeue-Regular.woff2 | 7,852 B | OFL-1.1 · `OFL-1.1-BebasNeue.txt` · [ofl/bebasneue](https://github.com/google/fonts/tree/main/ofl/bebasneue) | bdd20c3adefc1a02… |
| `Space Grotesk` | sans | 300~700 | 예 | SpaceGrotesk-Variable.woff2 | 26,436 B | OFL-1.1 · `OFL-1.1-SpaceGrotesk.txt` · [ofl/spacegrotesk](https://github.com/google/fonts/tree/main/ofl/spacegrotesk) | f9ff1ff5fd55b728… |
| `Inter` | sans | 400 | 예 | InterVariable.woff2 | 102,796 B | OFL-1.1 · `OFL-1.1-Inter.txt` · [ofl/inter](https://github.com/google/fonts/tree/main/ofl/inter) | 240ae16aa25413c2… |
| `DM Serif Display` | serif | 400 | 아니오 | DMSerifDisplay400.woff2 | 24,056 B | OFL-1.1 · `OFL-1.1-DMSerifDisplay.txt` · [ofl/dmserifdisplay](https://github.com/google/fonts/tree/main/ofl/dmserifdisplay) | d5bc1a6c0c215ad2… |
| `Cormorant Garamond` | serif | 400 | 예 | CormorantGaramondVariable.woff2 | 63,144 B | OFL-1.1 · `OFL-1.1-CormorantGaramond.txt` · [ofl/cormorantgaramond](https://github.com/google/fonts/tree/main/ofl/cormorantgaramond) | c8fb57c4e29c540e… |
| `Libre Baskerville` | serif | 400 | 예 | LibreBaskervilleVariable.woff2 | 34,100 B | OFL-1.1 · `OFL-1.1-LibreBaskerville.txt` · [ofl/librebaskerville](https://github.com/google/fonts/tree/main/ofl/librebaskerville) | 984f826113402a8a… |
| `Oswald` | display | 400 | 예 | OswaldVariable.woff2 | 26,344 B | OFL-1.1 · `OFL-1.1-Oswald.txt` · [ofl/oswald](https://github.com/google/fonts/tree/main/ofl/oswald) | bb4f54a4a04fede9… |
| `Raleway` | sans | 400 | 예 | RalewayVariable.woff2 | 60,320 B | OFL-1.1 · `OFL-1.1-Raleway.txt` · [ofl/raleway](https://github.com/google/fonts/tree/main/ofl/raleway) | d9e83749a7860894… |
| `Poppins` | sans | 400,700 | 아니오 | Poppins400.woff2, Poppins700.woff2 | 17,216 B | OFL-1.1 · `OFL-1.1-Poppins.txt` · [ofl/poppins](https://github.com/google/fonts/tree/main/ofl/poppins) | 7b178fcd57167233…, 3478cf4e83a69033… |
| `Montserrat` | sans | 400 | 예 | MontserratVariable.woff2 | 54,520 B | OFL-1.1 · `OFL-1.1-Montserrat.txt` · [ofl/montserrat](https://github.com/google/fonts/tree/main/ofl/montserrat) | af779b7983d9539d… |
| `Lora` | serif | 400 | 예 | LoraVariable.woff2 | 35,044 B | OFL-1.1 · `OFL-1.1-Lora.txt` · [ofl/lora](https://github.com/google/fonts/tree/main/ofl/lora) | cd704e16074fd7da… |
| `Merriweather` | serif | 400 | 예 | MerriweatherVariable.woff2 | 741,488 B | OFL-1.1 · `OFL-1.1-Merriweather.txt` · [ofl/merriweather](https://github.com/google/fonts/tree/main/ofl/merriweather) | d2290ce6137e66f9… |
| `Archivo Black` | display | 400 | 아니오 | ArchivoBlack900.woff2 | 18,540 B | OFL-1.1 · `OFL-1.1-ArchivoBlack.txt` · [ofl/archivoblack](https://github.com/google/fonts/tree/main/ofl/archivoblack) | f119b5ebc9af855f… |
| `Anton` | display | 400 | 아니오 | Anton400.woff2 | 20,416 B | OFL-1.1 · `OFL-1.1-Anton.txt` · [ofl/anton](https://github.com/google/fonts/tree/main/ofl/anton) | 49738434fda04709… |
| `Fraunces` | serif | 400 | 예 | FrauncesVariable.woff2 | 119,992 B | OFL-1.1 · `OFL-1.1-Fraunces.txt` · [ofl/fraunces](https://github.com/google/fonts/tree/main/ofl/fraunces) | 0b12825f8cb667b3… |
| `Bodoni Moda` | serif | 400 | 예 | BodoniModaVariable.woff2 | 55,400 B | OFL-1.1 · `OFL-1.1-BodoniModa.txt` · [ofl/bodonimoda](https://github.com/google/fonts/tree/main/ofl/bodonimoda) | 450814ad405c446c… |
| `Syne` | display | 400 | 예 | SyneVariable.woff2 | 37,604 B | OFL-1.1 · `OFL-1.1-Syne.txt` · [ofl/syne](https://github.com/google/fonts/tree/main/ofl/syne) | 7b4d0e7d38510e26… |
| `Unbounded` | display | 400 | 예 | UnboundedVariable.woff2 | 61,756 B | OFL-1.1 · `OFL-1.1-Unbounded.txt` · [ofl/unbounded](https://github.com/google/fonts/tree/main/ofl/unbounded) | f53396b533a9e5c0… |
| `Manrope` | sans | 400 | 예 | ManropeVariable.woff2 | 23,916 B | OFL-1.1 · `OFL-1.1-Manrope.txt` · [ofl/manrope](https://github.com/google/fonts/tree/main/ofl/manrope) | f9db46a45ee56e03… |
| `Sora` | sans | 400 | 예 | SoraVariable.woff2 | 35,268 B | OFL-1.1 · `OFL-1.1-Sora.txt` · [ofl/sora](https://github.com/google/fonts/tree/main/ofl/sora) | f39c4bc259a78af2… |
| `JetBrains Mono` | mono | 400 | 예 | JetBrainsMonoVariable.woff2 | 39,872 B | OFL-1.1 · `OFL-1.1-JetBrainsMono.txt` · [ofl/jetbrainsmono](https://github.com/google/fonts/tree/main/ofl/jetbrainsmono) | 4fee7f5d3457b61a… |
| `Cinzel` | serif | 400 | 예 | CinzelVariable.woff2 | 34,744 B | OFL-1.1 · `OFL-1.1-Cinzel.txt` · [ofl/cinzel](https://github.com/google/fonts/tree/main/ofl/cinzel) | 844358baf5e29e99… |
| `Abril Fatface` | display | 400 | 아니오 | AbrilFatface400.woff2 | 13,200 B | OFL-1.1 · `OFL-1.1-AbrilFatface.txt` · [ofl/abrilfatface](https://github.com/google/fonts/tree/main/ofl/abrilfatface) | 18c020a832558e7c… |
| `Alfa Slab One` | display | 400 | 아니오 | AlfaSlabOne400.woff2 | 17,404 B | OFL-1.1 · `OFL-1.1-AlfaSlabOne.txt` · [ofl/alfaslabone](https://github.com/google/fonts/tree/main/ofl/alfaslabone) | 1aa6b2cbb29ef9ce… |
| `Righteous` | display | 400 | 아니오 | Righteous400.woff2 | 12,248 B | OFL-1.1 · `OFL-1.1-Righteous.txt` · [ofl/righteous](https://github.com/google/fonts/tree/main/ofl/righteous) | 7c743a55a5df11d0… |
| `Pacifico` | hand | 400 | 아니오 | Pacifico400.woff2 | 35,552 B | OFL-1.1 · `OFL-1.1-Pacifico.txt` · [ofl/pacifico](https://github.com/google/fonts/tree/main/ofl/pacifico) | 361f741a244d7325… |
| `Caveat` | hand | 400 | 예 | CaveatVariable.woff2 | 74,536 B | OFL-1.1 · `OFL-1.1-Caveat.txt` · [ofl/caveat](https://github.com/google/fonts/tree/main/ofl/caveat) | 53c240355e9cb24f… |
| `Instrument Serif` | serif | 400 | 아니오 | InstrumentSerif400.woff2 | 20,708 B | OFL-1.1 · `OFL-1.1-InstrumentSerif.txt` · [ofl/instrumentserif](https://github.com/google/fonts/tree/main/ofl/instrumentserif) | 2166b069afb378d8… |
| `Karla` | sans | 400 | 예 | KarlaVariable.woff2 | 32,860 B | OFL-1.1 · `OFL-1.1-Karla.txt` · [ofl/karla](https://github.com/google/fonts/tree/main/ofl/karla) | b6de588bbbaa1fe6… |
| `Libre Franklin` | sans | 400 | 예 | LibreFranklinVariable.woff2 | 27,080 B | OFL-1.1 · `OFL-1.1-LibreFranklin.txt` · [ofl/librefranklin](https://github.com/google/fonts/tree/main/ofl/librefranklin) | 8450e38f762044d6… |
| `DM Sans` | sans | 400 | 예 | DMSansVariable.woff2 | 67,064 B | OFL-1.1 · `OFL-1.1-DMSans.txt` · [ofl/dmsans](https://github.com/google/fonts/tree/main/ofl/dmsans) | 393a677cf0c2050a… |
| `Teko` | display | 400 | 예 | TekoVariable.woff2 | 14,584 B | OFL-1.1 · `OFL-1.1-Teko.txt` · [ofl/teko](https://github.com/google/fonts/tree/main/ofl/teko) | 8385fabca4adf3ad… |
| `Roboto` | sans | 100~900 | 예 | RobotoVariable.woff2 | 81,468 B | OFL-1.1 · `OFL-1.1-Roboto.txt` · [ofl/roboto](https://github.com/google/fonts/tree/main/ofl/roboto) | 868695fca6c09044… |
| `Open Sans` | sans | 300~800 | 예 | OpenSansVariable.woff2 | 88,516 B | OFL-1.1 · `OFL-1.1-OpenSans.txt` · [ofl/opensans](https://github.com/google/fonts/tree/main/ofl/opensans) | e3359b5fb8e6c717… |
| `Lato` | sans | 400,700 | 아니오 | Lato400.woff2, Lato700.woff2 | 82,548 B | OFL-1.1 · `OFL-1.1-Lato.txt` · [ofl/lato](https://github.com/google/fonts/tree/main/ofl/lato) | d159f0b1922eedc4…, d150e60ddacac181… |
| `Nunito` | sans | 200~1000 | 예 | NunitoVariable.woff2 | 37,284 B | OFL-1.1 · `OFL-1.1-Nunito.txt` · [ofl/nunito](https://github.com/google/fonts/tree/main/ofl/nunito) | c5ad12740835b60d… |
| `Rubik` | sans | 300~900 | 예 | RubikVariable.woff2 | 35,468 B | OFL-1.1 · `OFL-1.1-Rubik.txt` · [ofl/rubik](https://github.com/google/fonts/tree/main/ofl/rubik) | 6160142026dfc089… |
| `Work Sans` | sans | 100~900 | 예 | WorkSansVariable.woff2 | 76,796 B | OFL-1.1 · `OFL-1.1-WorkSans.txt` · [ofl/worksans](https://github.com/google/fonts/tree/main/ofl/worksans) | 338733d4d08c94b6… |
| `Barlow` | sans | 400,700 | 아니오 | Barlow400.woff2, Barlow700.woff2 | 45,556 B | OFL-1.1 · `OFL-1.1-Barlow.txt` · [ofl/barlow](https://github.com/google/fonts/tree/main/ofl/barlow) | 5df1a6974f48398f…, 021b2fd2ec838e1e… |
| `Quicksand` | sans | 300~700 | 예 | QuicksandVariable.woff2 | 26,332 B | OFL-1.1 · `OFL-1.1-Quicksand.txt` · [ofl/quicksand](https://github.com/google/fonts/tree/main/ofl/quicksand) | 161ee3b21ef16164… |
| `Figtree` | sans | 300~900 | 예 | FigtreeVariable.woff2 | 19,884 B | OFL-1.1 · `OFL-1.1-Figtree.txt` · [ofl/figtree](https://github.com/google/fonts/tree/main/ofl/figtree) | b8db02276e61e1e2… |
| `Outfit` | sans | 100~900 | 예 | OutfitVariable.woff2 | 33,176 B | OFL-1.1 · `OFL-1.1-Outfit.txt` · [ofl/outfit](https://github.com/google/fonts/tree/main/ofl/outfit) | cb8a532f4ee0d672… |
| `Plus Jakarta Sans` | sans | 200~800 | 예 | PlusJakartaSansVariable.woff2 | 32,996 B | OFL-1.1 · `OFL-1.1-PlusJakartaSans.txt` · [ofl/plusjakartasans](https://github.com/google/fonts/tree/main/ofl/plusjakartasans) | 8c52f4889397cdc2… |
| `Lexend` | sans | 100~900 | 예 | LexendVariable.woff2 | 37,024 B | OFL-1.1 · `OFL-1.1-Lexend.txt` · [ofl/lexend](https://github.com/google/fonts/tree/main/ofl/lexend) | 0fb9a78a2a9c230d… |
| `Urbanist` | sans | 100~900 | 예 | UrbanistVariable.woff2 | 26,960 B | OFL-1.1 · `OFL-1.1-Urbanist.txt` · [ofl/urbanist](https://github.com/google/fonts/tree/main/ofl/urbanist) | c33d916632ba39e3… |
| `Geist` | sans | 100~900 | 예 | GeistVariable.woff2 | 33,628 B | OFL-1.1 · `OFL-1.1-Geist.txt` · [ofl/geist](https://github.com/google/fonts/tree/main/ofl/geist) | 0c4b1feb00e69bc1… |
| `Schibsted Grotesk` | sans | 400~900 | 예 | SchibstedGroteskVariable.woff2 | 47,368 B | OFL-1.1 · `OFL-1.1-SchibstedGrotesk.txt` · [ofl/schibstedgrotesk](https://github.com/google/fonts/tree/main/ofl/schibstedgrotesk) | b60804d50aa17d93… |
| `Instrument Sans` | sans | 400~700 | 예 | InstrumentSansVariable.woff2 | 75,000 B | OFL-1.1 · `OFL-1.1-InstrumentSans.txt` · [ofl/instrumentsans](https://github.com/google/fonts/tree/main/ofl/instrumentsans) | c3e0978540853fc9… |
| `Roboto Serif` | serif | 100~900 | 예 | RobotoSerifVariable.woff2 | 685,736 B | OFL-1.1 · `OFL-1.1-RobotoSerif.txt` · [ofl/robotoserif](https://github.com/google/fonts/tree/main/ofl/robotoserif) | 82dd0e2ec69580b1… |
| `Libre Bodoni` | serif | 400~700 | 예 | LibreBodoniVariable.woff2 | 23,972 B | OFL-1.1 · `OFL-1.1-LibreBodoni.txt` · [ofl/librebodoni](https://github.com/google/fonts/tree/main/ofl/librebodoni) | cb39a9ed81532491… |
| `Crimson Pro` | serif | 200~900 | 예 | CrimsonProVariable.woff2 | 49,124 B | OFL-1.1 · `OFL-1.1-CrimsonPro.txt` · [ofl/crimsonpro](https://github.com/google/fonts/tree/main/ofl/crimsonpro) | 76101ea2128a412b… |
| `EB Garamond` | serif | 400~800 | 예 | EBGaramondVariable.woff2 | 112,456 B | OFL-1.1 · `OFL-1.1-EBGaramond.txt` · [ofl/ebgaramond](https://github.com/google/fonts/tree/main/ofl/ebgaramond) | 989cffb9691ff5ec… |
| `Spectral` | serif | 400,700 | 아니오 | Spectral400.woff2, Spectral700.woff2 | 69,024 B | OFL-1.1 · `OFL-1.1-Spectral.txt` · [ofl/spectral](https://github.com/google/fonts/tree/main/ofl/spectral) | 78d8de76c05ab802…, 488830d9d0260e5f… |
| `Newsreader` | serif | 200~800 | 예 | NewsreaderVariable.woff2 | 133,252 B | OFL-1.1 · `OFL-1.1-Newsreader.txt` · [ofl/newsreader](https://github.com/google/fonts/tree/main/ofl/newsreader) | 523e54b28f66f3ad… |
| `Source Serif 4` | serif | 200~900 | 예 | SourceSerif4Variable.woff2 | 191,424 B | OFL-1.1 · `OFL-1.1-SourceSerif4.txt` · [ofl/sourceserif4](https://github.com/google/fonts/tree/main/ofl/sourceserif4) | f6f7f9ee4929ea2e… |
| `Marcellus` | serif | 400 | 아니오 | Marcellus400.woff2 | 14,092 B | OFL-1.1 · `OFL-1.1-Marcellus.txt` · [ofl/marcellus](https://github.com/google/fonts/tree/main/ofl/marcellus) | 57f8c37e75be50d9… |
| `Noto Serif Display` | serif | 100~900 | 예 | NotoSerifDisplayVariable.woff2 | 107,700 B | OFL-1.1 · `OFL-1.1-NotoSerifDisplay.txt` · [ofl/notoserifdisplay](https://github.com/google/fonts/tree/main/ofl/notoserifdisplay) | abd362296c711bbb… |
| `Barlow Condensed` | display | 400,700 | 아니오 | BarlowCondensed400.woff2, BarlowCondensed700.woff2 | 44,488 B | OFL-1.1 · `OFL-1.1-BarlowCondensed.txt` · [ofl/barlowcondensed](https://github.com/google/fonts/tree/main/ofl/barlowcondensed) | 3b170c04e738e0b9…, c114bf534fdd907a… |
| `Monoton` | display | 400 | 아니오 | Monoton400.woff2 | 15,648 B | OFL-1.1 · `OFL-1.1-Monoton.txt` · [ofl/monoton](https://github.com/google/fonts/tree/main/ofl/monoton) | 3655aaea6a608fd7… |
| `Bungee` | display | 400 | 아니오 | Bungee400.woff2 | 24,648 B | OFL-1.1 · `OFL-1.1-Bungee.txt` · [ofl/bungee](https://github.com/google/fonts/tree/main/ofl/bungee) | 0ac0b86ea1172a26… |
| `Krona One` | display | 400 | 아니오 | KronaOne400.woff2 | 10,288 B | OFL-1.1 · `OFL-1.1-KronaOne.txt` · [ofl/kronaone](https://github.com/google/fonts/tree/main/ofl/kronaone) | 2974c2b197bce905… |
| `Chonburi` | display | 400 | 아니오 | Chonburi400.woff2 | 18,656 B | OFL-1.1 · `OFL-1.1-Chonburi.txt` · [ofl/chonburi](https://github.com/google/fonts/tree/main/ofl/chonburi) | 684460eeb26cbf81… |
| `Italiana` | display | 400 | 아니오 | Italiana400.woff2 | 9,684 B | OFL-1.1 · `OFL-1.1-Italiana.txt` · [ofl/italiana](https://github.com/google/fonts/tree/main/ofl/italiana) | 8e6e7b99c2aa4f7a… |
| `Gilda Display` | display | 400 | 아니오 | GildaDisplay400.woff2 | 19,708 B | OFL-1.1 · `OFL-1.1-GildaDisplay.txt` · [ofl/gildadisplay](https://github.com/google/fonts/tree/main/ofl/gildadisplay) | 2244255d650a038f… |
| `Big Shoulders Display` | display | 100~900 | 예 | BigShouldersDisplayVariable.woff2 | 45,164 B | OFL-1.1 · `OFL-1.1-BigShouldersDisplay.txt` · [ofl/bigshouldersdisplay](https://github.com/google/fonts/tree/main/ofl/bigshouldersdisplay) | 5e9c5e5246542c8c… |
| `League Gothic` | display | 400 | 아니오 | LeagueGothic400.woff2 | 16,400 B | OFL-1.1 · `OFL-1.1-LeagueGothic.txt` · [ofl/leaguegothic](https://github.com/google/fonts/tree/main/ofl/leaguegothic) | a77dd64944ac9995… |
| `Silkscreen` | display | 400,700 | 아니오 | Silkscreen400.woff2, Silkscreen700.woff2 | 15,064 B | OFL-1.1 · `OFL-1.1-Silkscreen.txt` · [ofl/silkscreen](https://github.com/google/fonts/tree/main/ofl/silkscreen) | b2c8b4ed3a33f1de…, a7662d00344ef885… |
| `Tangerine` | hand | 400,700 | 아니오 | Tangerine400.woff2, Tangerine700.woff2 | 46,864 B | OFL-1.1 · `OFL-1.1-Tangerine.txt` · [ofl/tangerine](https://github.com/google/fonts/tree/main/ofl/tangerine) | e4aac8dc99dbcc0e…, 5032030c1da7e221… |
| `Dancing Script` | hand | 400~700 | 예 | DancingScriptVariable.woff2 | 42,964 B | OFL-1.1 · `OFL-1.1-DancingScript.txt` · [ofl/dancingscript](https://github.com/google/fonts/tree/main/ofl/dancingscript) | a1546e0b99f58e69… |
| `Great Vibes` | hand | 400 | 아니오 | GreatVibes400.woff2 | 53,984 B | OFL-1.1 · `OFL-1.1-GreatVibes.txt` · [ofl/greatvibes](https://github.com/google/fonts/tree/main/ofl/greatvibes) | 8a24f9e67efcb9c2… |
| `Sacramento` | hand | 400 | 아니오 | Sacramento400.woff2 | 23,060 B | OFL-1.1 · `OFL-1.1-Sacramento.txt` · [ofl/sacramento](https://github.com/google/fonts/tree/main/ofl/sacramento) | eed0f12ced99fa08… |
| `Parisienne` | hand | 400 | 아니오 | Parisienne400.woff2 | 21,896 B | OFL-1.1 · `OFL-1.1-Parisienne.txt` · [ofl/parisienne](https://github.com/google/fonts/tree/main/ofl/parisienne) | 9a912dd5a164fe0a… |
| `Amatic SC` | hand | 400,700 | 아니오 | AmaticSC400.woff2, AmaticSC700.woff2 | 51,308 B | OFL-1.1 · `OFL-1.1-AmaticSC.txt` · [ofl/amaticsc](https://github.com/google/fonts/tree/main/ofl/amaticsc) | afb60103513291aa…, feffba4dff8b89b5… |
| `Caveat Brush` | hand | 400 | 아니오 | CaveatBrush400.woff2 | 67,288 B | OFL-1.1 · `OFL-1.1-CaveatBrush.txt` · [ofl/caveatbrush](https://github.com/google/fonts/tree/main/ofl/caveatbrush) | dcc669b1a7e6f2d6… |
| `Shadows Into Light` | hand | 300 | 아니오 | ShadowsIntoLight300.woff2 | 17,000 B | OFL-1.1 · `OFL-1.1-ShadowsIntoLight.txt` · [ofl/shadowsintolight](https://github.com/google/fonts/tree/main/ofl/shadowsintolight) | 4d6e0c23f61860c9… |
| `Indie Flower` | hand | 400 | 아니오 | IndieFlower400.woff2 | 24,048 B | OFL-1.1 · `OFL-1.1-IndieFlower.txt` · [ofl/indieflower](https://github.com/google/fonts/tree/main/ofl/indieflower) | f5d2b3191cdc5ffc… |
| `DM Mono` | mono | 400 | 아니오 | DMMono400.woff2 | 14,904 B | OFL-1.1 · `OFL-1.1-DMMono.txt` · [ofl/dmmono](https://github.com/google/fonts/tree/main/ofl/dmmono) | 5acd40105b8a1086… |
| `Space Mono` | mono | 400,700 | 아니오 | SpaceMono400.woff2, SpaceMono700.woff2 | 37,648 B | OFL-1.1 · `OFL-1.1-SpaceMono.txt` · [ofl/spacemono](https://github.com/google/fonts/tree/main/ofl/spacemono) | bb95cde57b7d3b88…, 79255c56d17994cb… |
| `IBM Plex Mono` | mono | 400,700 | 아니오 | IBMPlexMono400.woff2, IBMPlexMono700.woff2 | 31,448 B | OFL-1.1 · `OFL-1.1-IBMPlexMono.txt` · [ofl/ibmplexmono](https://github.com/google/fonts/tree/main/ofl/ibmplexmono) | 03dff5ce08413f2b…, 9099a35c96998391… |
| `Courier Prime` | mono | 400,700 | 아니오 | CourierPrime400.woff2, CourierPrime700.woff2 | 37,408 B | OFL-1.1 · `OFL-1.1-CourierPrime.txt` · [ofl/courierprime](https://github.com/google/fonts/tree/main/ofl/courierprime) | 8ffa7994c9056e8c…, 5d2a883f0ad485d3… |

## 레거시 키 (기존 문서 호환)

| 키 | 처리 | 스택 첫 패밀리 |
| --- | --- | --- |
| `Noto Sans KR` | **REV06: 실제 번들 가변 패밀리** (100–900) | `Noto Sans KR` |
| `Georgia` | 시스템 글꼴(대체 스택) | `Georgia` |
| `Arial` | 시스템 글꼴(대체 스택) | `Arial` |

## 검증 · 출처 · 라이선스 증빙

- **수집 출처**: 60개 추가 패밀리는 모두 [google/fonts](https://github.com/google/fonts) `ofl/<slug>/`의 공식 배포본에서 내려받았습니다(카탈로그 `source` 필드에 패밀리별 디렉터리 URL). 각 디렉터리의 `OFL.txt` 원문을 `docs/licenses/OFL-1.1-<Id>.txt`로 보존하고, `OFL.txt` 안에 `SIL OPEN FONT LICENSE Version 1.1` 문구가 실제로 있는지 검사한 뒤에만 카탈로그에 넣었습니다.
- **서브셋**: `fontTools.pyftsubset`로 아웃라인 변형 없이 서브셋 후 woff2 저장. 한글 글꼴은 현대 한글 음절 전체(U+AC00–D7A3) + 기본 자모(U+3130–318F) + 라틴(U+0020–00FF) + 문장부호·기호를 포함합니다. `Noto Sans KR`는 가변 `wght` 100–900 전체를 포함합니다.
- **해시 검증**: 이 문서를 만들 때 139개 woff2 파일의 `bytes`·SHA-256을 카탈로그 값과 전수 재계산 대조해 일치를 확인했습니다. 빈 파일(<5 KB)은 없습니다.
- **지연 로딩**: `src/styles/fonts.css`에는 120개 패밀리의 `@font-face`가 `font-display: swap`으로 선언되어 있고, 브라우저는 현재 문서에 실제로 쓰인 글꼴만 요청합니다. 홈 진입 시 추가 글꼴 요청은 0건입니다.
- **검색 별칭**: `src/fonts/catalog.ts` `FONT_SEARCH_ALIASES`에 새 한글 패밀리의 한글 별칭과 라틴 패밀리 검색어를 등록했습니다.
- **재생성**: `tools/assets/build_fonts_rev06.py`(수집·서브셋·catalog.json+fonts.css 갱신) → 이 문서는 `src/fonts/catalog.json`에서 생성합니다.

