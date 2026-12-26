# 글꼴 카탈로그 (REV04) — 데이터 레지스트리 · 60개 번들 패밀리

`src/fonts/catalog.json`(생성 원본)과 `src/fonts/catalog.ts`(타입·헬퍼), `src/styles/fonts.css`의 `@font-face`(지연 로딩)가 한 벌입니다.
문서의 `fontFamily`는 고정 enum이 아니라 이 카탈로그의 `family` 키를 쓰며, 기존 키(`Noto Sans KR`, `Georgia`, `Arial`, `Pretendard`, `Noto Serif KR`, `Gowun Batang`, `Black Han Sans`, `Nanum Pen Script`, `Playfair Display`, `Bebas Neue`, `Space Grotesk`)는 그대로 유효합니다.

## 정직한 집계

| 항목 | 현재 (REV04) | #5 장기 목표 | 비고 |
| --- | --- | --- | --- |
| 번들 글꼴 패밀리 | **60** (한글 지원 27 + 라틴 전용 33) | 100+ 패밀리 | 실측 검증된 OFL 패밀리만 집계, 굵기(웨이트)를 패밀리로 세지 않음 |
| woff2 파일 | 69개 · 18.41 MB | — | 정적 번들 파일, 초기 로드 0(사용된 글꼴의 `@font-face`만 브라우저가 지연 요청) |
| 한글 지원 패밀리 | **27** | 20+ | 11,172자 현대 한글 음절 전체 + 라틴 + 문장부호 서브셋 |
| 라이선스 | 전부 SIL OFL 1.1 | — | 전문 `docs/licenses/OFL-1.1-*.txt` (60개) |

> 100+ 패밀리 목표는 아직 미달(60/100)입니다. 카탈로그 구조는 데이터 레지스트리라 항목 추가만으로 확장됩니다. 라틴 전용 패밀리는 스택 두 번째 자리에 번들 한글 서체(Pretendard Variable / Noto Serif KR)가 붙어 한글 글자가 시스템 비트맵으로 떨어지지 않습니다.

## 한글 지원 글꼴 (27) — 글리프: 한글 11,172음절 + 라틴 + 문장부호

| 패밀리 키 | 분류 | 굵기 | 가변 | 파일 | 크기 | 라이선스·원본 | SHA-256(앞 16) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `Pretendard` | sans | [45, 920] | 예 | PretendardVariable.woff2 | 2,057,688 B | OFL-1.1 · `OFL-1.1-Pretendard.txt` · [https://github.com/orioncactus/pretendard](https://github.com/orioncactus/pretendard) | 9599f12fd42fc0bc… |
| `Noto Serif KR` | serif | [200, 900] | 예 | NotoSerifKR-Variable.woff2 | 1,809,952 B | OFL-1.1 · `OFL-1.1-NotoSerifKR.txt` · [ofl/notoserifkr](https://github.com/google/fonts/tree/main/ofl/notoserifkr) | cb2243c9cbefec09… |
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

## 라틴 전용 글꼴 (33) — 글리프: 라틴 + 문장부호 (한글은 번들 대체 서체로 안전 조합)

| 패밀리 키 | 분류 | 굵기 | 가변 | 파일 | 크기 | 라이선스·원본 | SHA-256(앞 16) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `Playfair Display` | serif | [400, 900] | 예 | PlayfairDisplay-Variable.woff2 | 50,100 B | OFL-1.1 · `OFL-1.1-PlayfairDisplay.txt` · [ofl/playfairdisplay](https://github.com/google/fonts/tree/main/ofl/playfairdisplay) | 8e3aed7710a60ae0… |
| `Bebas Neue` | display | 400 | 아니오 | BebasNeue-Regular.woff2 | 7,852 B | OFL-1.1 · `OFL-1.1-BebasNeue.txt` · [ofl/bebasneue](https://github.com/google/fonts/tree/main/ofl/bebasneue) | bdd20c3adefc1a02… |
| `Space Grotesk` | sans | [300, 700] | 예 | SpaceGrotesk-Variable.woff2 | 26,436 B | OFL-1.1 · `OFL-1.1-SpaceGrotesk.txt` · [ofl/spacegrotesk](https://github.com/google/fonts/tree/main/ofl/spacegrotesk) | f9ff1ff5fd55b728… |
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

## 레거시 키 (기존 문서 호환)

| 키 | 처리 | 스택 첫 패밀리 |
| --- | --- | --- |
| `Noto Sans KR` | 별칭 → Pretendard | `Pretendard Variable` |
| `Georgia` | 시스템 글꼴(대체 스택) | `Georgia` |
| `Arial` | 시스템 글꼴(대체 스택) | `Arial` |

## 서브셋·로딩 방식

- 원본: [google/fonts](https://github.com/google/fonts) `ofl/<slug>/`의 공식 TTF(정적 Regular/Bold 또는 가변 `wght` 1개)를 내려받아 `fontTools.pyftsubset`로 서브셋 후 woff2로 저장했습니다. 아웃라인은 변형하지 않았습니다.
- 한글 글꼴: 현대 한글 음절 전체(U+AC00–D7A3) + 기본 자모(U+3130–318F) + 라틴(U+0020–00FF) + 문장부호(U+2000–206F, U+2190–21FF) + 전각 기호(U+3000–303F, U+FF00–FFEF).
- 단일 정적 굵기 글꼴은 실제 굵기 400 기준이지만, CSS `@font-face`는 `font-weight: 100 900`으로 선언해 굵은 제목에도 합성 매칭됩니다(카탈로그 `weights`는 실제 굵기만 기록).
- 로딩: `@font-face`는 `font-display: swap`으로 선언만 해 두고, 템플릿/사용자 문서에 실제로 쓰인 글꼴만 브라우저가 내려받습니다. 캔버스는 `ensureCanvasFonts()`가 레이어의 글꼴·굵기를 `document.fonts.load()`로 기다린 뒤 측정·렌더합니다.
- 검색·미리보기: 편집기 글꼴 선택기(`src/components/FontPicker.tsx`)에서 이름·분류·언어로 검색하며, 각 항목은 실제 글꼴로 렌더한 샘플과 언어·굵기·라이선스·원본 해시를 보여 줍니다. 타입 세트(스타일) 패널의 페어링도 9종 → 29종으로 늘렸습니다.
- 재생성: `scripts/fonts_build.py`(수집·서브셋) → `scripts/gen-font-catalog.py`(catalog.json + fonts.css) → `scripts/gen-font-doc.py`(이 문서).
