// Renders the HD2Lab Diary-style OG card (1200×630) from tools/og-template.html
// with Chromium (HTML/CSS composition, no generative imagery).
import { chromium } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const template = fs.readFileSync(path.join(root, 'tools/og-template.html'), 'utf8');
const fontCss = fs.readFileSync(
  path.join(root, 'node_modules/@fontsource-variable/noto-sans-kr/index.css'),
  'utf8',
);
const fontDir = path.join(root, 'node_modules/@fontsource-variable/noto-sans-kr/');
const inlineCss = fontCss.replaceAll('./files/', `file://${fontDir}files/`);
const tmpPath = path.join(root, 'tools/.og-tmp.html');
fs.writeFileSync(tmpPath, template.replace('</head>', `<style>${inlineCss}</style></head>`));

const browser = await chromium.launch({ args: ['--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage'] });
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
await page.goto(`file://${tmpPath}`, { waitUntil: 'load' });
await page.evaluate(async () => {
  await document.fonts.load('900 56px "Noto Sans KR Variable"', 'AI가 초안을 만들고 편집·저장·출력은 로컬에서');
  await document.fonts.load('700 16px "Noto Sans KR Variable"', '편집 가능한 AI 초안 BYOK');
  await document.fonts.ready;
});
await page.waitForTimeout(300);
await page.screenshot({ path: path.join(root, 'public/og-image.png'), type: 'png' });
await browser.close();
fs.rmSync(tmpPath, { force: true });
console.log('public/og-image.png written');
