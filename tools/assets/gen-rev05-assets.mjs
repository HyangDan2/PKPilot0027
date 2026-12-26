#!/usr/bin/env node
/**
 * HD2Lab REV05 original editorial asset (self-made, no third-party artwork,
 * no text, no faces). Draws a blueprint elevation plate for the architecture
 * proposal cover with the Canvas 2D API in headless Chromium and writes a
 * 1400×1400 JPEG into public/templates/art/gen-arch-blueprint.jpg.
 *
 *   node tools/assets/gen-rev05-assets.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, '../..');
const OUT = path.join(REPO, 'public/templates/art');
const CHROME = process.env.PW_CHROMIUM || '/workspace/.pw-browsers/chromium-1259/chrome-linux64/chrome';
const S = 1400;

const DRAWINGS = {
  'gen-arch-blueprint': `
    // deep blueprint field
    ctx.fillStyle = '#0E2B4D'; ctx.fillRect(0, 0, S, S);
    const g = ctx.createRadialGradient(S*0.62, S*0.42, 80, S*0.62, S*0.42, S*0.95);
    g.addColorStop(0, 'rgba(74,140,210,0.28)'); g.addColorStop(1, 'rgba(14,43,77,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, S, S);
    // drafting grid: minor + major
    for (let i = 0; i <= S; i += 35) {
      ctx.strokeStyle = i % 175 === 0 ? 'rgba(210,232,255,0.14)' : 'rgba(210,232,255,0.055)';
      ctx.lineWidth = i % 175 === 0 ? 1.4 : 1;
      ctx.beginPath(); ctx.moveTo(i + 0.5, 0); ctx.lineTo(i + 0.5, S); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i + 0.5); ctx.lineTo(S, i + 0.5); ctx.stroke();
    }
    // modernist elevation: stepped volume with fins + ribbon windows
    const ink = 'rgba(236,244,255,0.92)';
    const dim = 'rgba(190,214,244,0.62)';
    ctx.lineJoin = 'miter'; ctx.lineCap = 'square';
    // outer silhouette (stepped): x 300..1100, y 360..1080
    ctx.strokeStyle = ink; ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(300, 1080); ctx.lineTo(300, 610); ctx.lineTo(470, 610); ctx.lineTo(470, 470);
    ctx.lineTo(760, 470); ctx.lineTo(760, 360); ctx.lineTo(1100, 360); ctx.lineTo(1100, 1080);
    ctx.closePath(); ctx.stroke();
    // ground line (wider)
    ctx.beginPath(); ctx.moveTo(200, 1080); ctx.lineTo(1200, 1080); ctx.stroke();
    // floor slabs
    ctx.lineWidth = 4; ctx.strokeStyle = ink;
    for (const y of [610, 760, 910]) {
      ctx.beginPath(); ctx.moveTo(300, y); ctx.lineTo(1100, y); ctx.stroke();
    }
    // vertical fins on the tall right bay
    ctx.lineWidth = 2.5; ctx.strokeStyle = dim;
    for (let x = 790; x <= 1090; x += 30) {
      ctx.beginPath(); ctx.moveTo(x, 372); ctx.lineTo(x, 1070); ctx.stroke();
    }
    // ribbon windows on the left bays
    for (const [x0, x1, y0, y1] of [[330, 445, 650, 720], [330, 445, 800, 870], [500, 735, 510, 570], [500, 735, 645, 720], [500, 735, 795, 870], [500, 735, 950, 1030]]) {
      ctx.strokeStyle = dim; ctx.lineWidth = 3; ctx.strokeRect(x0, y0, x1 - x0, y1 - y0);
      ctx.lineWidth = 1.5;
      const mid = (x0 + x1) / 2;
      ctx.beginPath(); ctx.moveTo(mid, y0); ctx.lineTo(mid, y1); ctx.moveTo(x0, (y0 + y1) / 2); ctx.lineTo(x1, (y0 + y1) / 2); ctx.stroke();
    }
    // entrance opening + canopy line
    ctx.strokeStyle = ink; ctx.lineWidth = 4;
    ctx.strokeRect(850, 960, 150, 120);
    ctx.beginPath(); ctx.moveTo(830, 960); ctx.lineTo(1130, 960); ctx.stroke();
    // dimension lines with ticks
    ctx.strokeStyle = dim; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(250, 360); ctx.lineTo(250, 1080); ctx.stroke();
    for (const y of [360, 470, 610, 760, 910, 1080]) {
      ctx.beginPath(); ctx.moveTo(236, y); ctx.lineTo(264, y); ctx.stroke();
      ctx.setLineDash([4, 10]); ctx.beginPath(); ctx.moveTo(264, y); ctx.lineTo(300, y); ctx.stroke(); ctx.setLineDash([]);
    }
    ctx.beginPath(); ctx.moveTo(300, 1130); ctx.lineTo(1100, 1130); ctx.stroke();
    for (const x of [300, 470, 760, 1100]) {
      ctx.beginPath(); ctx.moveTo(x, 1116); ctx.lineTo(x, 1144); ctx.stroke();
    }
    // section marker circle + safety-yellow corner ticks
    ctx.strokeStyle = 'rgba(236,244,255,0.85)'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(1180, 200, 46, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(1180, 140); ctx.lineTo(1180, 260); ctx.moveTo(1120, 200); ctx.lineTo(1240, 200); ctx.stroke();
    ctx.fillStyle = '#FFE14D';
    ctx.fillRect(70, 70, 54, 8); ctx.fillRect(70, 70, 8, 54);
    ctx.fillRect(S - 78, S - 78, 8, 54); ctx.fillRect(S - 70, S - 70, 54, 8);
    // faint drafting marks in the corner field (pure geometry, no type)
    ctx.strokeStyle = 'rgba(190,214,244,0.28)'; ctx.lineWidth = 2;
    for (let i = 0; i < 5; i++) {
      ctx.beginPath(); ctx.moveTo(120 + i * 22, 1180); ctx.lineTo(120 + i * 22, 1260 - i * 14); ctx.stroke();
    }
  `,
};

const browser = await chromium.launch({
  executablePath: fs.existsSync(CHROME) ? CHROME : undefined,
  args: ['--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage'],
});
try {
  const page = await browser.newPage();
  for (const [name, code] of Object.entries(DRAWINGS)) {
    const dataUrl = await page.evaluate(
      ({ code, S }) => {
        const canvas = document.createElement('canvas');
        canvas.width = S;
        canvas.height = S;
        const ctx = canvas.getContext('2d');
        // eslint-disable-next-line no-new-func
        new Function('ctx', 'S', code)(ctx, S);
        return canvas.toDataURL('image/jpeg', 0.9);
      },
      { code, S },
    );
    const file = path.join(OUT, `${name}.jpg`);
    fs.writeFileSync(file, Buffer.from(dataUrl.slice(dataUrl.indexOf(',') + 1), 'base64'));
    console.log(`${name}.jpg  ${(fs.statSync(file).size / 1024).toFixed(1)}KB  ${fs.statSync(file).size}B`);
  }
} finally {
  await browser.close();
}
