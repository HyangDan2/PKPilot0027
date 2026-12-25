// Reproducible generator for the bundled example artwork (no generative AI,
// pure hand-authored SVG rasterised with the bundled Chromium).
// Usage: node tools/examples-art.mjs   (requires @playwright/test + Chromium)
import { chromium } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const OUT = path.resolve('src/examples/assets');
fs.mkdirSync(OUT, { recursive: true });

const AURORA = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1080 1350" width="1080" height="1350">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#130B24"/><stop offset="0.52" stop-color="#2A1547"/><stop offset="1" stop-color="#5B2249"/>
    </linearGradient>
    <radialGradient id="glow" cx="66%" cy="56%" r="62%">
      <stop offset="0" stop-color="#FFD29A" stop-opacity="0.92"/><stop offset="0.36" stop-color="#D46A80" stop-opacity="0.62"/>
      <stop offset="0.72" stop-color="#6B2C6E" stop-opacity="0.28"/><stop offset="1" stop-color="#170E2A" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="glass" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#FCE7C8" stop-opacity="0.22"/><stop offset="0.45" stop-color="#FFFFFF" stop-opacity="0.55"/>
      <stop offset="1" stop-color="#F6A96B" stop-opacity="0.32"/>
    </linearGradient>
    <linearGradient id="liquid" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#FFDDA6" stop-opacity="0.92"/><stop offset="0.55" stop-color="#E58C6B" stop-opacity="0.88"/>
      <stop offset="1" stop-color="#A63E68" stop-opacity="0.9"/>
    </linearGradient>
    <linearGradient id="cap" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#FBE2B4"/><stop offset="0.5" stop-color="#D9A45E"/><stop offset="1" stop-color="#8C5A2E"/>
    </linearGradient>
    <filter id="soft" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="36"/></filter>
    <filter id="soft2" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="10"/></filter>
  </defs>
  <rect width="1080" height="1350" fill="url(#bg)"/>
  <rect width="1080" height="1350" fill="url(#glow)"/>
  <circle cx="150" cy="150" r="140" fill="#FFC98B" opacity="0.10" filter="url(#soft)"/>
  <circle cx="940" cy="1150" r="210" fill="#FF9E7A" opacity="0.20" filter="url(#soft)"/>
  <circle cx="880" cy="250" r="12" fill="#FFE7C4" opacity="0.55"/>
  <circle cx="935" cy="330" r="7" fill="#FFE7C4" opacity="0.42"/>
  <circle cx="820" cy="175" r="5" fill="#FFE7C4" opacity="0.5"/>
  <circle cx="400" cy="1130" r="9" fill="#FFD9A0" opacity="0.35"/>
  <circle cx="330" cy="1210" r="5" fill="#FFD9A0" opacity="0.3"/>
  <circle cx="735" cy="790" r="345" fill="none" stroke="#FFE3BC" stroke-opacity="0.26" stroke-width="2"/>
  <circle cx="735" cy="790" r="430" fill="none" stroke="#FFE3BC" stroke-opacity="0.10" stroke-width="1.5"/>
  <g transform="translate(620 500)">
    <ellipse cx="130" cy="560" rx="150" ry="26" fill="#0C0618" opacity="0.55" filter="url(#soft2)"/>
    <rect x="96" y="-104" width="68" height="112" rx="12" fill="url(#cap)"/>
    <rect x="82" y="-22" width="96" height="30" rx="9" fill="#F4D3A1"/>
    <rect x="0" y="0" width="260" height="520" rx="38" fill="url(#glass)" stroke="#FFE3BC" stroke-opacity="0.6" stroke-width="3"/>
    <rect x="20" y="165" width="220" height="334" rx="26" fill="url(#liquid)" opacity="0.82"/>
    <rect x="20" y="165" width="220" height="26" rx="13" fill="#FFF1D6" opacity="0.55"/>
    <rect x="34" y="34" width="26" height="440" rx="13" fill="#FFFFFF" opacity="0.34"/>
    <rect x="204" y="50" width="12" height="420" rx="6" fill="#FFFFFF" opacity="0.16"/>
    <circle cx="182" cy="112" r="16" fill="#FFFFFF" opacity="0.40"/>
    <rect x="70" y="332" width="120" height="5" rx="2.5" fill="#FFFFFF" opacity="0.35"/>
    <rect x="70" y="352" width="74" height="5" rx="2.5" fill="#FFFFFF" opacity="0.22"/>
  </g>
</svg>`;

const BREW = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1080 1080" width="1080" height="1080">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#FBF2E6"/><stop offset="1" stop-color="#F1DFC8"/>
    </linearGradient>
    <radialGradient id="coffee" cx="46%" cy="42%" r="62%">
      <stop offset="0" stop-color="#C88A4E"/><stop offset="0.38" stop-color="#8F5228"/><stop offset="0.8" stop-color="#4B2712"/><stop offset="1" stop-color="#2E1608"/>
    </radialGradient>
    <linearGradient id="cup" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="#EFE1CF"/>
    </linearGradient>
    <linearGradient id="saucer" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#E3AE72"/><stop offset="1" stop-color="#C98544"/>
    </linearGradient>
    <filter id="soft" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="14"/></filter>
  </defs>
  <rect width="1080" height="1080" fill="url(#bg)"/>
  <circle cx="140" cy="960" r="260" fill="#EBD3B3" opacity="0.55" filter="url(#soft)"/>
  <circle cx="980" cy="140" r="170" fill="#F6C48C" opacity="0.35" filter="url(#soft)"/>
  <path d="M70 760 C 240 700, 380 800, 560 742" fill="none" stroke="#D9B48B" stroke-width="3" stroke-linecap="round" opacity="0.7"/>
  <path d="M70 790 C 250 734, 380 834, 600 770" fill="none" stroke="#D9B48B" stroke-width="2" stroke-linecap="round" opacity="0.45"/>
  <circle cx="790" cy="710" r="305" fill="url(#saucer)"/>
  <circle cx="790" cy="710" r="262" fill="#F8EEDF" opacity="0.92"/>
  <circle cx="790" cy="710" r="236" fill="none" stroke="#E3C7A3" stroke-width="2" opacity="0.8"/>
  <circle cx="790" cy="710" r="184" fill="url(#cup)"/>
  <circle cx="790" cy="710" r="152" fill="url(#coffee)"/>
  <path d="M690 650 C 740 610, 840 614, 888 662" fill="none" stroke="#E7B67A" stroke-width="14" stroke-linecap="round" opacity="0.75"/>
  <path d="M716 770 C 770 808, 856 806, 904 756" fill="none" stroke="#D89A5B" stroke-width="10" stroke-linecap="round" opacity="0.6"/>
  <path d="M760 690 C 790 668, 836 674, 852 706" fill="none" stroke="#F4D3A6" stroke-width="7" stroke-linecap="round" opacity="0.7"/>
  <path d="M1000 690 C 1062 692, 1068 766, 1004 778" fill="none" stroke="#F1E2CF" stroke-width="26" stroke-linecap="round"/>
  <g stroke="#A9784A" stroke-width="9" stroke-linecap="round" fill="none" opacity="0.42">
    <path d="M740 512 C 722 470, 762 444, 742 404"/>
    <path d="M800 498 C 784 456, 824 432, 804 390"/>
    <path d="M862 512 C 846 472, 884 450, 866 410"/>
  </g>
  <g fill="#5A3419">
    <ellipse cx="470" cy="930" rx="25" ry="16" transform="rotate(-24 470 930)"/>
    <ellipse cx="530" cy="986" rx="21" ry="13" transform="rotate(18 530 986)"/>
    <ellipse cx="960" cy="990" rx="23" ry="15" transform="rotate(34 960 990)"/>
    <ellipse cx="986" cy="930" rx="17" ry="11" transform="rotate(-18 986 930)"/>
  </g>
  <path d="M470 918 C 484 922, 492 930, 496 942" fill="none" stroke="#C99A69" stroke-width="3" stroke-linecap="round" opacity="0.7"/>
</svg>`;

const BUDS = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900" width="1600" height="900">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#080D1E"/><stop offset="0.55" stop-color="#17123B"/><stop offset="1" stop-color="#3A2174"/>
    </linearGradient>
    <radialGradient id="glow" cx="74%" cy="52%" r="46%">
      <stop offset="0" stop-color="#8B6CE8" stop-opacity="0.75"/><stop offset="0.55" stop-color="#5B3BD1" stop-opacity="0.32"/>
      <stop offset="1" stop-color="#0B1020" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="case" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#F2F5FF"/><stop offset="0.5" stop-color="#B8C4F4"/><stop offset="1" stop-color="#6F7ED0"/>
    </linearGradient>
    <linearGradient id="caseShade" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#FFFFFF" stop-opacity="0.55"/><stop offset="0.35" stop-color="#FFFFFF" stop-opacity="0.08"/><stop offset="1" stop-color="#1B1F4A" stop-opacity="0.42"/>
    </linearGradient>
    <linearGradient id="bud" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#FFFFFF"/><stop offset="0.6" stop-color="#D8DEFF"/><stop offset="1" stop-color="#8892DA"/>
    </linearGradient>
    <linearGradient id="bud2" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#C9D2FF"/><stop offset="1" stop-color="#6B76C8"/>
    </linearGradient>
    <filter id="soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="30"/></filter>
    <filter id="soft2" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="12"/></filter>
  </defs>
  <rect width="1600" height="900" fill="url(#bg)"/>
  <rect width="1600" height="900" fill="url(#glow)"/>
  <g stroke="#8B6CE8" stroke-opacity="0.12" stroke-width="1">
    <path d="M0 150 H1600 M0 300 H1600 M0 450 H1600 M0 600 H1600 M0 750 H1600"/>
    <path d="M200 0 V900 M400 0 V900 M600 0 V900 M800 0 V900 M1000 0 V900 M1200 0 V900 M1400 0 V900"/>
  </g>
  <circle cx="1210" cy="470" r="360" fill="none" stroke="#A78BFA" stroke-opacity="0.35" stroke-width="2"/>
  <circle cx="1210" cy="470" r="300" fill="none" stroke="#A78BFA" stroke-opacity="0.16" stroke-width="1.5"/>
  <circle cx="1460" cy="210" r="10" fill="#C4B5FD" opacity="0.8"/>
  <circle cx="1510" cy="280" r="5" fill="#C4B5FD" opacity="0.6"/>
  <circle cx="980" cy="180" r="6" fill="#C4B5FD" opacity="0.5"/>
  <circle cx="1500" cy="720" r="7" fill="#A78BFA" opacity="0.5"/>
  <ellipse cx="1215" cy="700" rx="250" ry="34" fill="#040714" opacity="0.6" filter="url(#soft2)"/>
  <g transform="translate(1060 300)">
    <rect x="0" y="0" width="312" height="372" rx="76" fill="url(#case)"/>
    <rect x="0" y="0" width="312" height="372" rx="76" fill="url(#caseShade)"/>
    <path d="M0 150 H312" stroke="#3D4A96" stroke-opacity="0.5" stroke-width="3"/>
    <rect x="112" y="128" width="88" height="10" rx="5" fill="#3D4A96" opacity="0.55"/>
    <circle cx="156" cy="308" r="7" fill="#7C5CFF"/>
    <path d="M36 46 C 60 22, 120 18, 170 30" fill="none" stroke="#FFFFFF" stroke-opacity="0.65" stroke-width="10" stroke-linecap="round"/>
  </g>
  <g transform="translate(940 206) rotate(-24)">
    <ellipse cx="64" cy="54" rx="56" ry="62" fill="url(#bud)"/>
    <rect x="44" y="96" width="40" height="150" rx="20" fill="url(#bud2)"/>
    <ellipse cx="46" cy="36" rx="20" ry="26" fill="#FFFFFF" opacity="0.55"/>
    <circle cx="82" cy="20" r="14" fill="#1B1F4A" opacity="0.35"/>
  </g>
  <g transform="translate(1342 190) rotate(22)">
    <ellipse cx="64" cy="54" rx="56" ry="62" fill="url(#bud)"/>
    <rect x="44" y="96" width="40" height="150" rx="20" fill="url(#bud2)"/>
    <ellipse cx="46" cy="36" rx="20" ry="26" fill="#FFFFFF" opacity="0.55"/>
    <circle cx="82" cy="20" r="14" fill="#1B1F4A" opacity="0.35"/>
  </g>
  <circle cx="1210" cy="470" r="210" fill="#7C5CFF" opacity="0.16" filter="url(#soft)"/>
</svg>`;

const items = [
  { name: 'aurora-art.jpg', svg: AURORA, width: 1080, height: 1350 },
  { name: 'brew-art.jpg', svg: BREW, width: 1080, height: 1080 },
  { name: 'buds-art.jpg', svg: BUDS, width: 1600, height: 900 },
];

const browser = await chromium.launch({ args: ['--no-sandbox', '--disable-gpu'] });
try {
  for (const item of items) {
    const page = await browser.newPage({ viewport: { width: item.width, height: item.height }, deviceScaleFactor: 1 });
    await page.setContent(
      `<html><head><style>html,body{margin:0;padding:0;background:#000}svg{display:block}</style></head><body>${item.svg}</body></html>`,
    );
    const buf = await page.screenshot({ type: 'jpeg', quality: 90, clip: { x: 0, y: 0, width: item.width, height: item.height } });
    fs.writeFileSync(path.join(OUT, item.name), buf);
    console.log('wrote', item.name, Math.round(buf.length / 1024) + 'KB');
    await page.close();
  }
} finally {
  await browser.close();
}
