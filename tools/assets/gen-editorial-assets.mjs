#!/usr/bin/env node
/**
 * HD2Lab self-made editorial graphic assets (R1.1–R3.0 template library).
 *
 *   node tools/assets/gen-editorial-assets.mjs
 *
 * Draws 12 clean abstract/geometric/gradient backgrounds with the Canvas 2D
 * API in headless Chromium and writes them as 1400×1400 JPEGs into
 * public/templates/art/gen-*.jpg. Every asset is our own work (see
 * docs/EXAMPLE_ASSETS.md) — no third-party artwork, no text, no faces.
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
  'gen-mesh-warm': `
    const g = ctx.createLinearGradient(0, 0, S, S);
    g.addColorStop(0, '#FFB38A'); g.addColorStop(0.5, '#FF8F6B'); g.addColorStop(1, '#FFD9A0');
    ctx.fillStyle = g; ctx.fillRect(0, 0, S, S);
    ctx.filter = 'blur(150px)';
    const blobs = [['#FF5A36', 0.22, 0.25, 520], ['#FFD34D', 0.82, 0.72, 460], ['#FF9BB8', 0.68, 0.16, 360], ['#8A2E4A', 0.12, 0.86, 420]];
    for (const [c, x, y, r] of blobs) { ctx.fillStyle = c; ctx.globalAlpha = 0.75; ctx.beginPath(); ctx.arc(S*x, S*y, r, 0, Math.PI*2); ctx.fill(); }
    ctx.filter = 'none'; ctx.globalAlpha = 1;
  `,
  'gen-mesh-ocean': `
    const g = ctx.createLinearGradient(0, 0, 0, S);
    g.addColorStop(0, '#062338'); g.addColorStop(1, '#0B4A57');
    ctx.fillStyle = g; ctx.fillRect(0, 0, S, S);
    ctx.filter = 'blur(140px)';
    const blobs = [['#17B8C9', 0.72, 0.28, 480], ['#1F3FBE', 0.18, 0.65, 460], ['#7FF0D2', 0.55, 0.86, 360], ['#0A1A44', 0.86, 0.82, 420]];
    for (const [c, x, y, r] of blobs) { ctx.fillStyle = c; ctx.globalAlpha = 0.72; ctx.beginPath(); ctx.arc(S*x, S*y, r, 0, Math.PI*2); ctx.fill(); }
    ctx.filter = 'none'; ctx.globalAlpha = 1;
  `,
  'gen-mesh-iris': `
    const g = ctx.createLinearGradient(0, 0, S, S);
    g.addColorStop(0, '#F1EDFF'); g.addColorStop(1, '#E4DCFF');
    ctx.fillStyle = g; ctx.fillRect(0, 0, S, S);
    ctx.filter = 'blur(140px)';
    const blobs = [['#8F9BFF', 0.28, 0.3, 440], ['#FFB8D9', 0.78, 0.62, 400], ['#C9A7FF', 0.6, 0.16, 320], ['#4B2E9E', 0.18, 0.84, 300]];
    for (const [c, x, y, r] of blobs) { ctx.fillStyle = c; ctx.globalAlpha = 0.68; ctx.beginPath(); ctx.arc(S*x, S*y, r, 0, Math.PI*2); ctx.fill(); }
    ctx.filter = 'none'; ctx.globalAlpha = 1;
  `,
  'gen-mesh-sage': `
    const g = ctx.createLinearGradient(0, 0, S, S);
    g.addColorStop(0, '#F6F2E2'); g.addColorStop(1, '#DDE5CF');
    ctx.fillStyle = g; ctx.fillRect(0, 0, S, S);
    ctx.filter = 'blur(140px)';
    const blobs = [['#9FB892', 0.24, 0.34, 440], ['#E9D98C', 0.8, 0.24, 360], ['#5E7C52', 0.7, 0.82, 420], ['#33422B', 0.12, 0.9, 300]];
    for (const [c, x, y, r] of blobs) { ctx.fillStyle = c; ctx.globalAlpha = 0.7; ctx.beginPath(); ctx.arc(S*x, S*y, r, 0, Math.PI*2); ctx.fill(); }
    ctx.filter = 'none'; ctx.globalAlpha = 1;
  `,
  'gen-bauhaus': `
    ctx.fillStyle = '#F2EADB'; ctx.fillRect(0, 0, S, S);
    ctx.fillStyle = '#16264F'; ctx.beginPath(); ctx.arc(S*0.3, S*0.32, S*0.26, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = '#E2573A'; ctx.beginPath(); ctx.arc(S*0.84, S*0.84, S*0.3, Math.PI, Math.PI*2); ctx.fill(); ctx.fillRect(S*0.54, S*0.84, S*0.6, S*0.02);
    ctx.fillStyle = '#F2B33D'; ctx.beginPath(); ctx.moveTo(S*0.74, S*0.2); ctx.arc(S*0.74, S*0.2, S*0.2, Math.PI, Math.PI*1.5); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#16264F'; ctx.fillRect(S*0.08, S*0.66, S*0.06, S*0.3);
    ctx.fillRect(S*0.2, S*0.7, S*0.06, S*0.22);
    ctx.strokeStyle = '#16264F'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(0, S*0.56); ctx.lineTo(S, S*0.56); ctx.stroke();
    ctx.fillStyle = '#3D6BD6'; ctx.fillRect(S*0.82, S*0.08, S*0.1, S*0.1);
    ctx.beginPath(); ctx.arc(S*0.14, S*0.16, S*0.045, 0, Math.PI*2); ctx.fill();
  `,
  'gen-sunrise': `
    const g = ctx.createLinearGradient(0, 0, 0, S);
    g.addColorStop(0, '#0F1838'); g.addColorStop(0.45, '#5A2D6B'); g.addColorStop(0.75, '#F2663D'); g.addColorStop(1, '#FFC15E');
    ctx.fillStyle = g; ctx.fillRect(0, 0, S, S);
    ctx.fillStyle = '#FFE08A'; ctx.beginPath(); ctx.arc(S*0.5, S*0.66, S*0.22, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = '#2A1E3F';
    for (let i = 0; i < 9; i++) { const y = S*0.66 + i*S*0.024 + 4; ctx.fillRect(0, y, S, 6 + i*2); }
    ctx.fillStyle = '#FFE9B8';
    for (let i = 0; i < 40; i++) { const x = (i*373) % S, y = (i*197) % Math.round(S*0.42); ctx.globalAlpha = 0.5 + ((i*7)%5)/10; ctx.beginPath(); ctx.arc(x, y, 2 + (i%3), 0, Math.PI*2); ctx.fill(); }
    ctx.globalAlpha = 1;
  `,
  'gen-halftone': `
    ctx.fillStyle = '#F4F0E6'; ctx.fillRect(0, 0, S, S);
    ctx.fillStyle = '#141414';
    const step = 38;
    for (let y = step/2; y < S; y += step) {
      for (let x = step/2; x < S; x += step) {
        const u = x / S, v = y / S;
        const wave = (Math.sin(u*6.2 + v*3.4) + Math.cos(v*5.4 - u*2.1)) / 2;
        const r = Math.max(0, (wave * 0.5 + 0.5) ** 1.6) * step * 0.46;
        if (r > 0.6) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI*2); ctx.fill(); }
      }
    }
  `,
  'gen-riso': `
    ctx.fillStyle = '#F3EADB'; ctx.fillRect(0, 0, S, S);
    ctx.globalCompositeOperation = 'multiply';
    ctx.fillStyle = '#37B5A8'; ctx.beginPath(); ctx.ellipse(S*0.36, S*0.4, S*0.3, S*0.36, -0.4, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = '#F05A4A'; ctx.beginPath(); ctx.roundRect(S*0.44, S*0.3, S*0.42, S*0.44, 60); ctx.fill();
    ctx.fillStyle = '#F5C84C'; ctx.beginPath(); ctx.arc(S*0.62, S*0.68, S*0.24, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = '#243B8F'; ctx.beginPath(); ctx.roundRect(S*0.12, S*0.66, S*0.3, S*0.18, 90); ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
    ctx.strokeStyle = '#1B1B1B'; ctx.lineWidth = 10; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(S*0.1, S*0.16); ctx.bezierCurveTo(S*0.3, S*0.06, S*0.5, S*0.24, S*0.9, S*0.1); ctx.stroke();
  `,
  'gen-grid-paper': `
    ctx.fillStyle = '#FAF5E9'; ctx.fillRect(0, 0, S, S);
    ctx.strokeStyle = '#D9D1BC'; ctx.lineWidth = 2;
    for (let i = 0; i <= 20; i++) { const p = (S/20)*i; ctx.beginPath(); ctx.moveTo(p, 0); ctx.lineTo(p, S); ctx.stroke(); ctx.beginPath(); ctx.moveTo(0, p); ctx.lineTo(S, p); ctx.stroke(); }
    ctx.fillStyle = '#1E3AA8'; ctx.fillRect(S*0.55, 0, S*0.45, S*0.38);
    ctx.fillStyle = '#F26A3D'; ctx.fillRect(S*0.6, S*0.44, S*0.26, S*0.26);
    ctx.strokeStyle = '#1B1B1B'; ctx.lineWidth = 12; ctx.beginPath(); ctx.moveTo(0, S*0.86); ctx.lineTo(S*0.5, S*0.86); ctx.stroke();
    ctx.fillStyle = '#1B1B1B'; ctx.beginPath(); ctx.arc(S*0.2, S*0.2, S*0.075, 0, Math.PI*2); ctx.fill();
  `,
  'gen-aurora-ribbon': `
    ctx.fillStyle = '#060B18'; ctx.fillRect(0, 0, S, S);
    const colors = [['#3CFFB0', 0.0], ['#3C8CFF', 0.24], ['#9B5BFF', 0.5], ['#3CFFB0', 0.76]];
    ctx.filter = 'blur(26px)';
    for (const [color, phase] of colors) {
      const g = ctx.createLinearGradient(0, 0, S, 0);
      g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.3, color); g.addColorStop(0.75, color); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.strokeStyle = g; ctx.lineWidth = 90; ctx.lineCap = 'round';
      ctx.beginPath();
      for (let x = 0; x <= S; x += 20) {
        const y = S*0.5 + Math.sin(x/S*Math.PI*2.2 + phase*Math.PI*2)*S*0.2 + Math.sin(x/S*Math.PI*5 + phase*4)*S*0.05;
        if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    ctx.filter = 'none';
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    for (let i = 0; i < 50; i++) { const x = (i*419) % S, y = (i*271) % S; ctx.globalAlpha = 0.25 + ((i*5)%6)/10; ctx.beginPath(); ctx.arc(x, y, 1.5 + (i%2), 0, Math.PI*2); ctx.fill(); }
    ctx.globalAlpha = 1;
  `,
  'gen-ink-brush': `
    ctx.fillStyle = '#F2EFE7'; ctx.fillRect(0, 0, S, S);
    ctx.strokeStyle = '#111111'; ctx.fillStyle = '#111111'; ctx.lineCap = 'round';
    const strokes = [
      [0.1, 0.34, 0.36, 0.05, 0.66, 0.5, 0.9, 0.26, 140],
      [0.1, 0.56, 0.32, 0.34, 0.62, 0.7, 0.9, 0.56, 90],
      [0.16, 0.8, 0.4, 0.9, 0.6, 0.86, 0.78, 0.74, 38],
    ];
    for (const [x1,y1,x2,y2,x3,y3,x4,y4,w] of strokes) {
      ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(S*x1, S*y1); ctx.bezierCurveTo(S*x2, S*y2, S*x3, S*y3, S*x4, S*y4); ctx.stroke();
    }
    ctx.fillStyle = '#E2452F'; ctx.fillRect(S*0.78, S*0.76, S*0.1, S*0.1);
  `,
  'gen-checker-pop': `
    ctx.fillStyle = '#2146D8'; ctx.fillRect(0, 0, S, S);
    const cell = S / 10;
    ctx.fillStyle = '#FFE14D';
    for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) if ((r + c) % 2 === 0) ctx.fillRect(c*cell, r*cell, cell, cell);
    ctx.fillStyle = '#FFB38A'; ctx.beginPath(); ctx.arc(S*0.72, S*0.72, S*0.24, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = '#141414'; ctx.beginPath(); ctx.arc(S*0.72, S*0.72, S*0.12, 0, Math.PI*2); ctx.fill();
    ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 14; ctx.beginPath(); ctx.arc(S*0.26, S*0.74, S*0.16, Math.PI, Math.PI*2); ctx.stroke();
    ctx.fillStyle = '#FFFFFF'; for (let i = 0; i < 3; i++) ctx.fillRect(S*0.76 + i*S*0.05, S*0.08, S*0.028, S*0.028);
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
        return canvas.toDataURL('image/jpeg', 0.88);
      },
      { code, S },
    );
    const file = path.join(OUT, `${name}.jpg`);
    fs.writeFileSync(file, Buffer.from(dataUrl.slice(dataUrl.indexOf(',') + 1), 'base64'));
    console.log(`${name}.jpg  ${(fs.statSync(file).size / 1024).toFixed(1)}KB`);
  }
} finally {
  await browser.close();
}
