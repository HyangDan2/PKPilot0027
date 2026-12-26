import raw from './catalog.json';

export type FontCategory = 'serif' | 'sans' | 'display' | 'hand' | 'mono';

export interface FontFileRecord {
  file: string;
  path: string;
  /** Static weight (400/700). `null` for a variable face. */
  weight: number | null;
  variable: boolean;
  bytes: number;
  sha256: string;
  sourceFile?: string;
}

export interface FontCatalogEntry {
  id: string;
  /** The family key stored on text layers / brand kits (e.g. "Noto Serif KR"). */
  family: string;
  /** The CSS @font-face family name (the first family in `stack`). */
  fontFace: string;
  category: FontCategory;
  languages: string[];
  /** Static weights, or a `[min, max]` range for a variable face. */
  weights: Array<number | [number, number]>;
  variable: boolean;
  files: FontFileRecord[];
  source: string;
  license: string;
  licenseFile: string;
  subset: string;
  bundled: boolean;
  legacy: boolean;
  system?: boolean;
  aliasOf?: string;
  /** Full CSS font stack with safe bundled Korean fallbacks. */
  stack: string;
}

export const FONT_CATALOG = raw as unknown as FontCatalogEntry[];
export const BUNDLED_FONTS = FONT_CATALOG.filter((f) => f.bundled);
export const KOREAN_FONTS = BUNDLED_FONTS.filter((f) => f.languages.includes('ko'));
export const LATIN_FONTS = BUNDLED_FONTS.filter((f) => !f.languages.includes('ko'));
/** Korean search words for the font picker (category terms + localized family names). */
export const FONT_CATEGORY_KO: Record<FontCategory, string> = {
  serif: '명조 세리프 바탕체',
  sans: '고딕 산세리프',
  display: '디스플레이 제목 임팩트',
  hand: '손글씨 필기 브러시',
  mono: '모노 코드 고정폭',
};

export const FONT_SEARCH_ALIASES: Record<string, string[]> = {
  nanumgothic: ['나눔고딕'],
  nanummyeongjo: ['나눔명조'],
  nanumbrushscript: ['나눔손글씨 붓', '나눔붓'],
  dohyeon: ['도현', '배민 도현'],
  jua: ['주아', '배민 주아'],
  gaegu: ['개구', '배민 개구'],
  himelody: ['하이멜로디'],
  gowundodum: ['고운돋움'],
  songmyung: ['송명', '명조'],
  yeonsung: ['연성', '붓글씨'],
  poorstory: ['푸어스토리'],
  dongle: ['동글'],
  hahmlet: ['함렛'],
  ibmplexsanskr: ['아이비엠 플렉스', 'ibm 플렉스'],
  gothica1: ['고딕 a1', '고딕에이원'],
  gugi: ['구기'],
  bagelfatone: ['베이글 팻 원', '베이글'],
  sunflower: ['해바라기'],
  nanumgothiccoding: ['나눔고딕코딩', '코딩'],
  eastseadokdo: ['동해 독도', '독도'],
  kiranghaerang: ['기랑해랑'],
  blackandwhitepicture: ['흑백사진'],
  'noto-serif-kr': ['노토 명조'],
  pretendard: ['프리텐다드'],
  gowunbatang: ['고운바탕', '바탕'],
  'black-han-sans': ['블랙 한 산스', '검은고딕'],
  'nanum-pen-script': ['나눔펜', '나눔손글씨 펜'],
  inter: ['인터'],
  dmserifdisplay: ['디엠 세리프'],
  cormorantgaramond: ['코모란트'],
  librebaskerville: ['바스커빌'],
  poppins: ['포핀스'],
  montserrat: ['몽세라'],
  lora: ['로라'],
  oswald: ['오스왈드'],
  anton: ['안톤'],
  abrilfatface: ['아브릴'],
  alfaslabone: ['알파 슬랩'],
  righteous: ['라이터스'],
  pacifico: ['퍼시피코'],
  caveat: ['캐비앗'],
  instrumentserif: ['인스트루먼트'],
  teko: ['테코'],
  syne: ['사인'],
  unbounded: ['언바운디드'],
  fraunces: ['프론시스'],
  bodonimoda: ['보도니'],
  cinzel: ['진젤'],
  jetbrainsmono: ['젯브레인즈', '코딩'],
  // REV06 — 60 new OFL families (12 Korean-capable + 48 Latin)
  notosanskr: ['노토 산스', '본고딕'],
  astasans: ['아스타 산스'],
  cutefont: ['큐트 폰트'],
  diphylleia: ['디필레아'],
  dokdo: ['독도'],
  gamjaflower: ['감자 꽃', '감자꽃'],
  gasoekone: ['가소크 원', '가소크'],
  grandifloraone: ['그랜디플로라 원', '그랜디플로라'],
  moiraione: ['모이라이 원', '모이라이'],
  orbit: ['오르빗'],
  singleday: ['싱글 데이'],
  stylish: ['스타일리시'],
  roboto: ['로보토'],
  opensans: ['오픈 산스'],
  lato: ['라토'],
  nunito: ['누니토'],
  rubik: ['루빅'],
  worksans: ['워크 산스'],
  barlow: ['발로'],
  quicksand: ['퀵샌드'],
  figtree: ['피그트리'],
  outfit: ['아웃핏'],
  plusjakartasans: ['플러스 자카르타'],
  lexend: ['렉센드'],
  urbanist: ['어바니스트'],
  geist: ['가이스트'],
  schibstedgrotesk: ['스킵스테드'],
  instrumentsans: ['인스트루먼트 산스'],
  robotoserif: ['로보토 세리프'],
  librebodoni: ['리브레 보도니'],
  crimsonpro: ['크림슨 프로'],
  ebgaramond: ['가라몽'],
  spectral: ['스펙트럴'],
  newsreader: ['뉴스리더'],
  sourceserif4: ['소스 세리프'],
  marcellus: ['마르셀루스'],
  notoserifdisplay: ['노토 세리프 디스플레이'],
  barlowcondensed: ['발로 컨덴스드'],
  monoton: ['모노톤'],
  bungee: ['번지'],
  kronaone: ['크로나 원'],
  chonburi: ['촌부리'],
  italiana: ['이탈리아나'],
  gildadisplay: ['길다'],
  bigshouldersdisplay: ['빅 숄더'],
  leaguegothic: ['리그 고딕'],
  silkscreen: ['실크스크린'],
  tangerine: ['탠저린'],
  dancingscript: ['댄싱 스크립트'],
  greatvibes: ['그레이트 바이브'],
  sacramento: ['새크라멘토'],
  parisienne: ['파리지앵'],
  amaticsc: ['아마틱'],
  caveatbrush: ['캐비앗 브러시'],
  shadowsintolight: ['섀도우'],
  indieflower: ['인디 플라워'],
  dmmono: ['디엠 모노'],
  spacemono: ['스페이스 모노'],
  ibmplexmono: ['아이비엠 플렉스 모노'],
  courierprime: ['쿠리어 프라임'],
};

/** Every valid `fontFamily` key (bundled families + legacy alias/system keys). */
export const FONT_FAMILIES = FONT_CATALOG.map((f) => f.family);

const BY_FAMILY = new Map(FONT_CATALOG.map((f) => [f.family, f]));

export function fontEntry(family: string): FontCatalogEntry | undefined {
  return BY_FAMILY.get(family);
}

export function isKnownFontFamily(value: string): boolean {
  return BY_FAMILY.has(value);
}

export function fontStackFor(family: string): string {
  return BY_FAMILY.get(family)?.stack ?? BY_FAMILY.get('Noto Sans KR')!.stack;
}

/** Human-readable weight description for the font picker (가변/굵기). */
export function weightLabel(entry: FontCatalogEntry): string {
  if (entry.variable) {
    const range = entry.weights[0];
    if (Array.isArray(range)) return `가변 ${range[0]}–${range[1]}`;
  }
  return entry.weights.map((w) => String(w)).join('·');
}

export function languageLabel(entry: FontCatalogEntry): string {
  const ko = entry.languages.includes('ko');
  const lat = entry.languages.includes('latin');
  if (ko && lat) return '한글·라틴';
  if (ko) return '한글';
  return lat ? '라틴' : '';
}

export function glyphLabel(entry: FontCatalogEntry): string {
  if (entry.subset === 'hangul+latin') return '한글 11,172자 + 라틴 + 문장부호';
  if (entry.subset === 'latin') return '라틴 + 문장부호 (한글은 번들 대체 서체)';
  return entry.aliasOf ? `별칭 → ${entry.aliasOf}` : '시스템 글꼴 (대체 스택)';
}
