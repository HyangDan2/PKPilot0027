#!/usr/bin/env node
/**
 * HD2Lab REV04 original editorial assets (self-made, no third-party artwork,
 * no text, no faces). Draws 40 crisp geometric / pattern / texture / badge /
 * frame backgrounds with the Canvas 2D API in headless Chromium and writes
 * 1400×1400 JPEGs into public/templates/art/gen-*.jpg.
 *
 *   node tools/assets/gen-rev04-assets.mjs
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
  'gen-sunburst-sand': `
    ctx.fillStyle = '#F6EBD8'; ctx.fillRect(0, 0, S, S);
    const cx = S*0.18, cy = S*0.16;
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * Math.PI * 2;
      ctx.fillStyle = i % 2 ? 'rgba(214,150,94,0.16)' : 'rgba(240,201,146,0.22)';
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, S*1.5, a, a + Math.PI/36); ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = '#D6965E'; ctx.beginPath(); ctx.arc(cx, cy, S*0.16, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = '#F6EBD8'; ctx.beginPath(); ctx.arc(cx, cy, S*0.1, 0, Math.PI*2); ctx.fill();
  `,
  'gen-arcs-forest': `
    ctx.fillStyle = '#1F2E22'; ctx.fillRect(0, 0, S, S);
    const cols = ['#A9BFA0', '#E9D98C', '#5B6A4E', '#E9D98C', '#7D9B5A'];
    for (let i = 0; i < 9; i++) {
      ctx.strokeStyle = cols[i % cols.length]; ctx.globalAlpha = 0.85; ctx.lineWidth = 26 - i*2;
      ctx.beginPath(); ctx.arc(S*0.92, S*0.95, S*(0.5 + i*0.1), Math.PI, Math.PI*1.5); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#E9D98C'; ctx.fillRect(S*0.08, S*0.08, S*0.08, S*0.08);
  `,
  'gen-dots-navy': `
    ctx.fillStyle = '#0E1A33'; ctx.fillRect(0, 0, S, S);
    const g = ctx.createRadialGradient(S*0.75, S*0.3, 10, S*0.75, S*0.3, S*0.9);
    g.addColorStop(0, 'rgba(242,179,61,0.22)'); g.addColorStop(1, 'rgba(14,26,51,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, S, S);
    ctx.fillStyle = '#F2B33D';
    for (let r = 0; r < 22; r++) for (let c = 0; c < 22; c++) {
      const d = Math.hypot(c - 16, r - 6) / 22;
      if (d > 1.05) continue;
      ctx.globalAlpha = Math.max(0.12, 0.85 - d*0.75);
      ctx.beginPath(); ctx.arc(60 + c*62, 60 + r*62, 7 - d*3, 0, Math.PI*2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  `,
  'gen-waves-cobalt': `
    ctx.fillStyle = '#1E46D6'; ctx.fillRect(0, 0, S, S);
    const layers = [['#16359E', 0.55, 90], ['#4F79FF', 0.68, 64], ['#C4D2FF', 0.8, 34], ['#FFE14D', 0.9, 18]];
    layers.forEach(([c, y0, w], i) => {
      ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath();
      for (let x = -20; x <= S + 20; x += 16) {
        const y = S*y0 + Math.sin(x/S*Math.PI*2.4 + i*0.9) * S*0.08 + Math.sin(x/S*Math.PI*5.2 + i) * S*0.025;
        if (x === -20) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
    });
  `,
  'gen-diagonal-ink': `
    ctx.fillStyle = '#F3EFE6'; ctx.fillRect(0, 0, S, S);
    ctx.save(); ctx.translate(S/2, S/2); ctx.rotate(-Math.PI/7);
    ctx.fillStyle = '#151515'; ctx.fillRect(-S, -S*0.34, S*2, S*0.24);
    ctx.fillStyle = '#C8553D'; ctx.fillRect(-S, -S*0.02, S*2, S*0.06);
    ctx.fillStyle = '#151515'; ctx.fillRect(-S, S*0.14, S*2, S*0.1);
    ctx.fillStyle = '#D9CFBC'; ctx.fillRect(-S, S*0.3, S*2, S*0.05);
    ctx.restore();
  `,
  'gen-terrazzo-cream': `
    ctx.fillStyle = '#F4EEE4'; ctx.fillRect(0, 0, S, S);
    const colors = ['#C8553D', '#7D9B5A', '#E9D6BC', '#2B1D14', '#E2B04A', '#8FB7C4'];
    let seed = 7;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    for (let i = 0; i < 240; i++) {
      const x = rnd()*S, y = rnd()*S, r = 14 + rnd()*48, n = 4 + Math.floor(rnd()*4);
      ctx.fillStyle = colors[Math.floor(rnd()*colors.length)]; ctx.globalAlpha = 0.85;
      ctx.beginPath();
      for (let k = 0; k < n; k++) {
        const a = (k/n)*Math.PI*2 + rnd()*0.5, rr = r*(0.55 + rnd()*0.6);
        const px = x + Math.cos(a)*rr, py = y + Math.sin(a)*rr*0.8;
        if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath(); ctx.fill();
    }
    ctx.globalAlpha = 1;
  `,
  'gen-paper-warm': `
    const g = ctx.createLinearGradient(0, 0, S, S);
    g.addColorStop(0, '#F2E8D5'); g.addColorStop(1, '#E7D8BE');
    ctx.fillStyle = g; ctx.fillRect(0, 0, S, S);
    let seed = 11; const rnd = () => { seed = (seed*16807) % 2147483647; return seed/2147483647; };
    for (let i = 0; i < 18000; i++) {
      ctx.fillStyle = rnd() > 0.5 ? 'rgba(120,90,52,0.05)' : 'rgba(255,255,255,0.08)';
      ctx.fillRect(rnd()*S, rnd()*S, 2 + rnd()*3, 2 + rnd()*3);
    }
    const vg = ctx.createLinearGradient(S*0.5, 0, S*0.8, S);
    vg.addColorStop(0, 'rgba(90,60,25,0)'); vg.addColorStop(0.5, 'rgba(90,60,25,0.07)'); vg.addColorStop(1, 'rgba(90,60,25,0)');
    ctx.fillStyle = vg; ctx.fillRect(S*0.52, 0, S*0.06, S);
  `,
  'gen-paper-cool': `
    const g = ctx.createLinearGradient(0, 0, 0, S);
    g.addColorStop(0, '#EEF1F4'); g.addColorStop(1, '#DDE3EA');
    ctx.fillStyle = g; ctx.fillRect(0, 0, S, S);
    let seed = 23; const rnd = () => { seed = (seed*16807) % 2147483647; return seed/2147483647; };
    for (let i = 0; i < 16000; i++) {
      ctx.fillStyle = rnd() > 0.5 ? 'rgba(60,80,105,0.05)' : 'rgba(255,255,255,0.1)';
      ctx.fillRect(rnd()*S, rnd()*S, 2 + rnd()*3, 2 + rnd()*3);
    }
  `,
  'gen-linen-ivory': `
    ctx.fillStyle = '#F5F1E6'; ctx.fillRect(0, 0, S, S);
    for (let i = 0; i < S; i += 10) {
      ctx.fillStyle = i % 20 === 0 ? 'rgba(90,80,55,0.055)' : 'rgba(255,255,255,0.25)'; ctx.fillRect(i, 0, 4, S);
      ctx.fillStyle = i % 20 === 0 ? 'rgba(90,80,55,0.05)' : 'rgba(255,255,255,0.2)'; ctx.fillRect(0, i, S, 4);
    }
    const v = ctx.createRadialGradient(S*0.5, S*0.45, S*0.2, S*0.5, S*0.5, S*0.85);
    v.addColorStop(0, 'rgba(255,255,255,0.16)'); v.addColorStop(1, 'rgba(80,70,45,0.16)');
    ctx.fillStyle = v; ctx.fillRect(0, 0, S, S);
  `,
  'gen-riso-circles': `
    ctx.fillStyle = '#F2EEE4'; ctx.fillRect(0, 0, S, S);
    ctx.globalCompositeOperation = 'multiply';
    ctx.fillStyle = '#F04E37'; ctx.beginPath(); ctx.arc(S*0.42, S*0.46, S*0.3, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = '#2B5FE3'; ctx.beginPath(); ctx.arc(S*0.62, S*0.56, S*0.28, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = '#FFD34D'; ctx.beginPath(); ctx.arc(S*0.34, S*0.66, S*0.16, 0, Math.PI*2); ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
    for (let i = 0; i < 600; i++) { ctx.fillStyle = 'rgba(255,255,255,0.12)'; const x = (i*97)%S, y=(i*61)%S; ctx.fillRect(x, y, 3, 3); }
  `,
  'gen-halftone-rose': `
    ctx.fillStyle = '#FBEAE6'; ctx.fillRect(0, 0, S, S);
    ctx.fillStyle = '#B8375C';
    for (let r = 0; r < 44; r++) for (let c = 0; c < 44; c++) {
      const d = Math.hypot(c - 30, r - 12) / 34;
      if (d > 1) continue;
      ctx.globalAlpha = 0.25 + (1 - d)*0.7;
      ctx.beginPath(); ctx.arc(16 + c*32, 16 + r*32, Math.max(1.5, (1 - d)*11), 0, Math.PI*2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  `,
  'gen-frame-brass': `
    ctx.fillStyle = '#132F28'; ctx.fillRect(0, 0, S, S);
    ctx.strokeStyle = '#D8B36A'; ctx.lineWidth = 10; ctx.strokeRect(S*0.07, S*0.07, S*0.86, S*0.86);
    ctx.lineWidth = 3; ctx.strokeRect(S*0.1, S*0.1, S*0.8, S*0.8);
    const corner = (x, y, sx, sy) => {
      ctx.save(); ctx.translate(x, y); ctx.scale(sx, sy);
      ctx.lineWidth = 8; ctx.beginPath(); ctx.arc(S*0.09, S*0.09, S*0.09, 0, Math.PI/2); ctx.stroke();
      ctx.beginPath(); ctx.arc(S*0.09, S*0.09, S*0.045, 0, Math.PI/2); ctx.stroke();
      ctx.restore();
    };
    ctx.strokeStyle = '#D8B36A';
    corner(0, 0, 1, 1); corner(S, 0, -1, 1); corner(0, S, 1, -1); corner(S, S, -1, -1);
    ctx.fillStyle = 'rgba(216,179,106,0.08)'; ctx.fillRect(S*0.1, S*0.1, S*0.8, S*0.8);
  `,
  'gen-arch-rose': `
    ctx.fillStyle = '#F7E3DC'; ctx.fillRect(0, 0, S, S);
    ctx.fillStyle = '#E9B9AE'; ctx.beginPath(); ctx.moveTo(S*0.24, S*0.86); ctx.lineTo(S*0.24, S*0.44); ctx.arc(S*0.5, S*0.44, S*0.26, Math.PI, 0); ctx.lineTo(S*0.76, S*0.86); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#9C4433'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(S*0.18, S*0.86); ctx.lineTo(S*0.18, S*0.44); ctx.arc(S*0.5, S*0.44, S*0.32, Math.PI, 0); ctx.lineTo(S*0.82, S*0.86); ctx.stroke();
    ctx.fillStyle = '#C45B44'; ctx.beginPath(); ctx.arc(S*0.5, S*0.52, S*0.07, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = '#9C4433'; ctx.fillRect(S*0.16, S*0.86, S*0.68, 8);
  `,
  'gen-grid-mono': `
    ctx.fillStyle = '#ECECE8'; ctx.fillRect(0, 0, S, S);
    ctx.strokeStyle = 'rgba(20,20,20,0.16)'; ctx.lineWidth = 2;
    for (let i = 0; i <= 14; i++) { ctx.beginPath(); ctx.moveTo(i*S/14, 0); ctx.lineTo(i*S/14, S); ctx.stroke(); ctx.beginPath(); ctx.moveTo(0, i*S/14); ctx.lineTo(S, i*S/14); ctx.stroke(); }
    ctx.fillStyle = '#E2452F'; ctx.fillRect(S*0.5, S*0.2857, S*2/14, S*3/14);
    ctx.fillStyle = '#151515'; ctx.fillRect(S*0.2857, S*0.6428, S*3/14, S*2/14);
    ctx.strokeStyle = '#151515'; ctx.lineWidth = 8; ctx.beginPath(); ctx.arc(S*0.6428, S*0.7142, S*0.09, 0, Math.PI*2); ctx.stroke();
  `,
  'gen-tartan-forest': `
    ctx.fillStyle = '#1F3A2C'; ctx.fillRect(0, 0, S, S);
    for (let i = 0; i < 7; i++) { const x = (i + 0.5) * S/7; ctx.fillStyle = 'rgba(233,217,140,0.22)'; ctx.fillRect(x - 36, 0, 72, S); ctx.fillStyle = 'rgba(20,26,50,0.5)'; ctx.fillRect(x - 14, 0, 28, S); }
    for (let i = 0; i < 7; i++) { const y = (i + 0.5) * S/7; ctx.fillStyle = 'rgba(233,217,140,0.2)'; ctx.fillRect(0, y - 36, S, 72); ctx.fillStyle = 'rgba(20,26,50,0.48)'; ctx.fillRect(0, y - 14, S, 28); }
    ctx.fillStyle = 'rgba(255,255,255,0.05)'; ctx.fillRect(0, 0, S, S);
  `,
  'gen-stripe-retro': `
    ctx.fillStyle = '#F6E7C8'; ctx.fillRect(0, 0, S, S);
    const cols = ['#E8783B', '#F2C14E', '#2E8C8A', '#C8553D', '#E8783B', '#F2C14E'];
    cols.forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(0, S*(0.42 + i*0.1), S, S*0.05); });
    ctx.fillStyle = '#1F3A5A'; ctx.beginPath(); ctx.arc(S*0.5, S*0.42, S*0.24, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#F6E7C8'; ctx.beginPath(); ctx.arc(S*0.5, S*0.42, S*0.13, Math.PI, 0); ctx.fill();
  `,
  'gen-orbit-tech': `
    const g = ctx.createRadialGradient(S*0.5, S*0.5, 40, S*0.5, S*0.5, S*0.75);
    g.addColorStop(0, '#12284A'); g.addColorStop(1, '#050A16');
    ctx.fillStyle = g; ctx.fillRect(0, 0, S, S);
    ctx.strokeStyle = 'rgba(110,200,255,0.55)';
    for (let i = 1; i <= 6; i++) { ctx.lineWidth = i % 2 ? 3 : 1.5; ctx.beginPath(); ctx.ellipse(S*0.5, S*0.5, S*0.12*i, S*0.07*i, i*0.4, 0, Math.PI*2); ctx.stroke(); }
    ctx.fillStyle = '#6FE3FF'; for (const [x,y,r] of [[0.5,0.5,18],[0.34,0.4,10],[0.66,0.58,12],[0.56,0.33,7],[0.4,0.64,8]]) { ctx.beginPath(); ctx.arc(S*x, S*y, r, 0, Math.PI*2); ctx.fill(); }
    ctx.fillStyle = '#FFB24D'; ctx.beginPath(); ctx.arc(S*0.72, S*0.28, 9, 0, Math.PI*2); ctx.fill();
  `,
  'gen-fold-cream': `
    ctx.fillStyle = '#EFE7D6'; ctx.fillRect(0, 0, S, S);
    const tri = (pts, c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(S*pts[0], S*pts[1]); for (let i=2;i<pts.length;i+=2) ctx.lineTo(S*pts[i], S*pts[i+1]); ctx.closePath(); ctx.fill(); };
    tri([0,0, 0.55,0, 0,0.62], '#E2D5BC'); tri([0.55,0, 0.55,0.62, 0,0.62], '#D6C6A8');
    tri([0.55,0, 1,0, 1,0.62, 0.55,0.62], '#E9DDC6'); tri([0,0.62, 0.55,0.62, 0.28,1, 0,1], '#DCCDAF');
    tri([0.55,0.62, 1,0.62, 1,1, 0.55,1], '#E4D7BE'); tri([0.55,0.62, 0.55,1, 0.28,1], '#CFBE9E');
    ctx.strokeStyle = 'rgba(120,100,70,0.28)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(S*0.55, 0); ctx.lineTo(S*0.55, S*0.62); ctx.lineTo(0, S*0.62); ctx.moveTo(S*0.55, S*0.62); ctx.lineTo(S*0.28, S); ctx.stroke();
  `,
  'gen-blob-pastel': `
    const g = ctx.createLinearGradient(0, 0, S, S); g.addColorStop(0, '#FFE9DC'); g.addColorStop(1, '#E9E2FF');
    ctx.fillStyle = g; ctx.fillRect(0, 0, S, S);
    ctx.filter = 'blur(90px)';
    for (const [c,x,y,r] of [['#FFB8A8',0.28,0.3,380],['#C9B8FF',0.74,0.36,420],['#FFD9A0',0.62,0.78,400],['#A8E1D8',0.2,0.82,340]]) { ctx.fillStyle = c; ctx.globalAlpha = 0.85; ctx.beginPath(); ctx.arc(S*x, S*y, r, 0, Math.PI*2); ctx.fill(); }
    ctx.filter = 'none'; ctx.globalAlpha = 1;
  `,
  'gen-botanical-line': `
    ctx.fillStyle = '#F4F1E4'; ctx.fillRect(0, 0, S, S);
    ctx.strokeStyle = '#2E4A34'; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const leaf = (x, y, len, ang, w) => {
      ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
      ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(len*0.5, -w, len, 0); ctx.quadraticCurveTo(len*0.5, w, 0, 0); ctx.stroke();
      ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(len*0.85, 0); ctx.stroke();
      for (let i = 1; i < 6; i++) { const px = len*0.85*(i/6); ctx.beginPath(); ctx.moveTo(px, 0); ctx.lineTo(px + len*0.08, -w*0.45); ctx.moveTo(px, 0); ctx.lineTo(px + len*0.08, w*0.45); ctx.stroke(); }
      ctx.restore();
    };
    ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(S*0.2, S*0.95); ctx.quadraticCurveTo(S*0.42, S*0.55, S*0.72, S*0.16); ctx.stroke();
    leaf(S*0.3, 0.78*S, S*0.28, -0.7, S*0.06); leaf(S*0.4, 0.62*S, S*0.26, 0.5, S*0.055);
    leaf(S*0.5, 0.47*S, S*0.24, -0.85, S*0.05); leaf(S*0.6, 0.34*S, S*0.2, 0.42, S*0.045); leaf(S*0.7, 0.2*S, S*0.17, -1.1, S*0.04);
  `,
  'gen-cafe-tile': `
    ctx.fillStyle = '#E9DDC6'; ctx.fillRect(0, 0, S, S);
    const n = 8, t = S/n;
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
      if ((r + c) % 2 === 0) { ctx.fillStyle = r < 2 || c < 2 ? '#5B3B28' : '#6E4A32'; ctx.fillRect(c*t, r*t, t, t); }
    }
    const v = ctx.createRadialGradient(S*0.5, S*0.5, S*0.3, S*0.5, S*0.5, S*0.75);
    v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(30,16,8,0.35)'); ctx.fillStyle = v; ctx.fillRect(0, 0, S, S);
  `,
  'gen-kraft-menu': `
    ctx.fillStyle = '#C9A36E'; ctx.fillRect(0, 0, S, S);
    let seed = 31; const rnd = () => { seed = (seed*16807) % 2147483647; return seed/2147483647; };
    for (let i = 0; i < 14000; i++) { ctx.fillStyle = rnd() > 0.5 ? 'rgba(90,60,25,0.07)' : 'rgba(255,235,200,0.07)'; ctx.fillRect(rnd()*S, rnd()*S, 2 + rnd()*4, 2 + rnd()*4); }
    ctx.strokeStyle = '#3A2716'; ctx.lineWidth = 8; ctx.strokeRect(S*0.06, S*0.06, S*0.88, S*0.88);
    ctx.lineWidth = 2; ctx.strokeRect(S*0.085, S*0.085, S*0.83, S*0.83);
    ctx.fillStyle = '#3A2716'; ctx.fillRect(S*0.06, S*0.06, S*0.88, S*0.09);
  `,
  'gen-dunes-warm': `
    const g = ctx.createLinearGradient(0, 0, 0, S); g.addColorStop(0, '#F6D5B0'); g.addColorStop(1, '#E8A87C');
    ctx.fillStyle = g; ctx.fillRect(0, 0, S, S);
    const dune = (y0, amp, col) => { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, S); ctx.lineTo(0, S*y0); for (let x = 0; x <= S; x += 20) ctx.lineTo(x, S*y0 + Math.sin(x/S*Math.PI*1.6 + y0*10)*S*amp); ctx.lineTo(S, S); ctx.closePath(); ctx.fill(); };
    dune(0.55, 0.06, '#D98E5F'); dune(0.68, 0.05, '#C2714A'); dune(0.82, 0.035, '#8E4A35');
    ctx.fillStyle = '#FFF3DC'; ctx.beginPath(); ctx.arc(S*0.72, S*0.24, S*0.09, 0, Math.PI*2); ctx.fill();
  `,
  'gen-tide-deep': `
    const g = ctx.createLinearGradient(0, 0, 0, S); g.addColorStop(0, '#062838'); g.addColorStop(1, '#0B4F5C');
    ctx.fillStyle = g; ctx.fillRect(0, 0, S, S);
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = ['rgba(23,184,201,0.22)','rgba(127,240,210,0.16)','rgba(20,70,120,0.4)','rgba(127,240,210,0.1)','rgba(8,30,60,0.5)'][i];
      ctx.beginPath(); ctx.moveTo(0, S); ctx.lineTo(0, S*(0.35 + i*0.13));
      for (let x = 0; x <= S; x += 24) ctx.lineTo(x, S*(0.35 + i*0.13) + Math.sin(x/S*Math.PI*2 + i)*S*0.045);
      ctx.lineTo(S, S); ctx.closePath(); ctx.fill();
    }
  `,
  'gen-aurora-soft': `
    ctx.fillStyle = '#0B1026'; ctx.fillRect(0, 0, S, S);
    ctx.filter = 'blur(70px)';
    ctx.fillStyle = 'rgba(80,220,190,0.55)'; ctx.beginPath(); ctx.ellipse(S*0.3, S*0.36, S*0.46, S*0.14, -0.5, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = 'rgba(150,110,255,0.5)'; ctx.beginPath(); ctx.ellipse(S*0.7, S*0.5, S*0.4, S*0.13, 0.4, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = 'rgba(255,120,180,0.34)'; ctx.beginPath(); ctx.ellipse(S*0.45, S*0.72, S*0.5, S*0.12, -0.2, 0, Math.PI*2); ctx.fill();
    ctx.filter = 'none';
  `,
  'gen-noir-glass': `
    ctx.fillStyle = '#0A0A0C'; ctx.fillRect(0, 0, S, S);
    ctx.save(); ctx.translate(S*0.5, S*0.5); ctx.rotate(-Math.PI/6);
    for (let i = 0; i < 5; i++) {
      const g = ctx.createLinearGradient(-S, -S*0.2 + i*S*0.12, S, -S*0.1 + i*S*0.12);
      g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,255,255,' + (0.05 + i*0.012) + ')'); g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g; ctx.fillRect(-S, -S*0.22 + i*S*0.12, S*2, S*0.08);
    }
    ctx.restore();
    const g2 = ctx.createRadialGradient(S*0.7, S*0.2, 10, S*0.7, S*0.2, S*0.7);
    g2.addColorStop(0, 'rgba(150,170,255,0.16)'); g2.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g2; ctx.fillRect(0, 0, S, S);
  `,
  'gen-bamboo-ink': `
    ctx.fillStyle = '#F1EEE2'; ctx.fillRect(0, 0, S, S);
    ctx.lineCap = 'round';
    const stalk = (x, w, col) => { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x, S); ctx.quadraticCurveTo(x + S*0.04, S*0.5, x - S*0.03, 0); ctx.stroke(); for (let i = 1; i < 6; i++) { ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x - w/2, S*(i/6)); ctx.lineTo(x + w/2, S*(i/6)); ctx.stroke(); } };
    stalk(S*0.3, 26, '#23402C'); stalk(S*0.72, 20, '#2E5A3C');
    const leaf = (x, y, len, ang, col) => { ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(len*0.55, -len*0.22, len, 0); ctx.quadraticCurveTo(len*0.55, len*0.16, 0, 0); ctx.fill(); ctx.restore(); };
    for (const [x,y,a,c] of [[0.3,0.5,-0.6,'#1E3A26'],[0.3,0.4,0.5,'#2B5A3A'],[0.3,0.25,-0.5,'#1E3A26'],[0.72,0.45,-0.7,'#2E5A3C'],[0.72,0.3,0.45,'#244C32'],[0.72,0.18,-0.4,'#2E5A3C']]) leaf(S*x, S*y, S*0.26, a, c);
  `,
  'gen-citrus-pop': `
    ctx.fillStyle = '#FFE14D'; ctx.fillRect(0, 0, S, S);
    const slice = (x, y, r) => {
      ctx.fillStyle = '#FF8A3C'; ctx.beginPath(); ctx.arc(S*x, S*y, r, 0, Math.PI*2); ctx.fill();
      ctx.fillStyle = '#FFF3D0'; ctx.beginPath(); ctx.arc(S*x, S*y, r*0.86, 0, Math.PI*2); ctx.fill();
      ctx.fillStyle = '#FFB347'; for (let i = 0; i < 8; i++) { const a0 = i*Math.PI/4 + 0.08; ctx.beginPath(); ctx.moveTo(S*x, S*y); ctx.arc(S*x, S*y, r*0.78, a0, a0 + Math.PI/4 - 0.16); ctx.closePath(); ctx.fill(); }
    };
    slice(0.3, 0.32, S*0.22); slice(0.74, 0.66, S*0.26); slice(0.2, 0.82, S*0.14);
    ctx.fillStyle = '#1F6F4A'; ctx.beginPath(); ctx.ellipse(S*0.54, S*0.18, S*0.1, S*0.045, 0.5, 0, Math.PI*2); ctx.fill();
  `,
  'gen-petals-blush': `
    ctx.fillStyle = '#F8ECE9'; ctx.fillRect(0, 0, S, S);
    const petal = (x, y, r, ang, col) => { ctx.save(); ctx.translate(S*x, S*y); ctx.rotate(ang); ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(0, 0, r, r*0.55, 0, 0, Math.PI*2); ctx.fill(); ctx.restore(); };
    petal(0.3, 0.3, S*0.22, 0.4, '#E9A6A6'); petal(0.5, 0.26, S*0.2, -0.3, '#D98B9B'); petal(0.72, 0.34, S*0.22, 0.7, '#F2C5BE');
    petal(0.24, 0.62, S*0.21, -0.6, '#F1D3C4'); petal(0.46, 0.68, S*0.24, 0.2, '#E7B5AE'); petal(0.7, 0.7, S*0.19, -0.2, '#CF7F8E');
    ctx.fillStyle = '#B95C6E'; ctx.globalAlpha = 0.5; for (const [x,y] of [[0.38,0.46],[0.6,0.52],[0.48,0.84]]) { ctx.beginPath(); ctx.arc(S*x, S*y, 10, 0, Math.PI*2); ctx.fill(); }
    ctx.globalAlpha = 1;
  `,
  'gen-stars-night': `
    const g = ctx.createLinearGradient(0, 0, 0, S); g.addColorStop(0, '#070D22'); g.addColorStop(1, '#16244A');
    ctx.fillStyle = g; ctx.fillRect(0, 0, S, S);
    let seed = 41; const rnd = () => { seed = (seed*16807) % 2147483647; return seed/2147483647; };
    for (let i = 0; i < 220; i++) { const x = rnd()*S, y = rnd()*S*0.8, r = rnd()*2.2 + 0.4; ctx.fillStyle = 'rgba(255,' + (220 + Math.floor(rnd()*35)) + ',' + (180 + Math.floor(rnd()*60)) + ',' + (0.4 + rnd()*0.6) + ')'; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI*2); ctx.fill(); }
    const gl = ctx.createRadialGradient(S*0.72, S*0.24, 8, S*0.72, S*0.24, S*0.3); gl.addColorStop(0, 'rgba(255,230,180,0.55)'); gl.addColorStop(1, 'rgba(255,230,180,0)');
    ctx.fillStyle = gl; ctx.fillRect(0, 0, S, S);
    ctx.fillStyle = '#FFE6B4'; ctx.beginPath(); ctx.arc(S*0.72, S*0.24, S*0.055, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = '#0B1330'; ctx.beginPath(); ctx.arc(S*0.755, S*0.225, S*0.05, 0, Math.PI*2); ctx.fill();
  `,
  'gen-badge-sun': `
    ctx.fillStyle = '#C8553D'; ctx.fillRect(0, 0, S, S);
    const cx = S/2, cy = S/2;
    for (let i = 0; i < 24; i++) { const a = i*Math.PI/12; ctx.fillStyle = i % 2 ? '#E9D6BC' : '#F2C14E'; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, S*0.44, a, a + Math.PI/12); ctx.closePath(); ctx.fill(); }
    ctx.fillStyle = '#C8553D'; ctx.beginPath(); ctx.arc(cx, cy, S*0.3, 0, Math.PI*2); ctx.fill();
    ctx.strokeStyle = '#F6EBD8'; ctx.lineWidth = 10; ctx.beginPath(); ctx.arc(cx, cy, S*0.26, 0, Math.PI*2); ctx.stroke();
    ctx.fillStyle = '#F6EBD8'; ctx.beginPath(); ctx.arc(cx, cy, S*0.08, 0, Math.PI*2); ctx.fill();
  `,
  'gen-postmark-ink': `
    ctx.fillStyle = '#EFE7D8'; ctx.fillRect(0, 0, S, S);
    ctx.strokeStyle = '#2B2B2B'; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.arc(S*0.36, S*0.42, S*0.2, 0, Math.PI*2); ctx.stroke();
    ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(S*0.36, S*0.42, S*0.14, 0, Math.PI*2); ctx.stroke();
    ctx.lineWidth = 6;
    for (let i = 0; i < 4; i++) { ctx.beginPath(); for (let x = S*0.56; x <= S*0.94; x += 12) { const y = S*(0.3 + i*0.085) + Math.sin(x/S*Math.PI*5)*12; if (x === S*0.56) ctx.moveTo(x, y); else ctx.lineTo(x, y); } ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(S*0.12, S*0.8); ctx.lineTo(S*0.88, S*0.8); ctx.lineWidth = 3; ctx.stroke();
  `,
  'gen-velvet-plum': `
    const g = ctx.createLinearGradient(0, 0, S, S); g.addColorStop(0, '#3E1B31'); g.addColorStop(0.5, '#6B2A4E'); g.addColorStop(1, '#2A1020');
    ctx.fillStyle = g; ctx.fillRect(0, 0, S, S);
    ctx.filter = 'blur(30px)';
    for (let i = 0; i < 5; i++) { ctx.fillStyle = i % 2 ? 'rgba(255,170,210,0.16)' : 'rgba(20,0,15,0.4)'; ctx.beginPath(); ctx.ellipse(S*(0.15 + i*0.2), S*0.5, S*0.07, S*0.8, 0.25 - i*0.05, 0, Math.PI*2); ctx.fill(); }
    ctx.filter = 'none';
  `,
  'gen-marble-ivory': `
    ctx.fillStyle = '#F3EFE7'; ctx.fillRect(0, 0, S, S);
    ctx.filter = 'blur(2px)';
    for (let i = 0; i < 12; i++) {
      ctx.strokeStyle = 'rgba(' + (90 + i*4) + ',' + (80 + i*3) + ',' + (70 + i*2) + ',' + (0.09 + (i % 3)*0.04) + ')'; ctx.lineWidth = 3 + (i % 4)*3;
      ctx.beginPath(); let x = -50, y = S*(0.05 + i*0.085);
      ctx.moveTo(x, y);
      for (let k = 0; k < 16; k++) { x += S*0.075; y += Math.sin(k*1.3 + i)*S*0.045 + (i%2?1:-1)*S*0.015; ctx.lineTo(x, y); }
      ctx.stroke();
    }
    ctx.filter = 'none';
  `,
  'gen-emerald-leaf': `
    ctx.fillStyle = '#0E3B2E'; ctx.fillRect(0, 0, S, S);
    const leaf = (x, y, len, w, ang, col) => { ctx.save(); ctx.translate(S*x, S*y); ctx.rotate(ang); ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, 0); ctx.bezierCurveTo(len*0.3, -w, len*0.75, -w*0.6, len, 0); ctx.bezierCurveTo(len*0.75, w*0.6, len*0.3, w, 0, 0); ctx.fill(); ctx.strokeStyle = 'rgba(220,245,225,0.28)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(0,0); ctx.lineTo(len*0.9, 0); ctx.stroke(); ctx.restore(); };
    leaf(0.1, 0.7, S*0.7, S*0.26, -0.6, '#17725A'); leaf(0.4, 0.9, S*0.7, S*0.24, -0.9, '#1E8A6C'); leaf(0.5, 0.35, S*0.62, S*0.22, 0.3, '#125E49'); leaf(0.15, 0.2, S*0.5, S*0.18, -0.2, '#0F4F3D');
  `,
  'gen-rust-bauhaus': `
    ctx.fillStyle = '#F2E7D5'; ctx.fillRect(0, 0, S, S);
    ctx.fillStyle = '#C8553D'; ctx.beginPath(); ctx.arc(S*0.32, S*0.36, S*0.2, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#1C1C1C'; ctx.beginPath(); ctx.arc(S*0.7, S*0.36, S*0.16, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = '#E2B04A'; ctx.beginPath(); ctx.arc(S*0.7, S*0.36, S*0.07, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = '#1C1C1C'; ctx.fillRect(S*0.1, S*0.6, S*0.8, S*0.03);
    ctx.fillStyle = '#C8553D'; ctx.fillRect(S*0.1, S*0.68, S*0.26, S*0.22);
    ctx.fillStyle = '#2E4A34'; ctx.beginPath(); ctx.moveTo(S*0.42, S*0.9); ctx.arc(S*0.42, S*0.9, S*0.22, -Math.PI/2, 0); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#1C1C1C'; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(S*0.66, S*0.9); ctx.lineTo(S*0.9, S*0.68); ctx.stroke();
  `,
  'gen-pastel-grad': `
    const g = ctx.createLinearGradient(0, 0, S, S); g.addColorStop(0, '#FFE3D3'); g.addColorStop(0.5, '#F3D8EE'); g.addColorStop(1, '#CFE0FF');
    ctx.fillStyle = g; ctx.fillRect(0, 0, S, S);
    const g2 = ctx.createRadialGradient(S*0.78, S*0.22, 10, S*0.78, S*0.22, S*0.55);
    g2.addColorStop(0, 'rgba(255,255,255,0.55)'); g2.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = g2; ctx.fillRect(0, 0, S, S);
  `,
  'gen-ink-ribbon': `
    ctx.fillStyle = '#F3EFE7'; ctx.fillRect(0, 0, S, S);
    for (let i = 0; i < 4; i++) {
      ctx.strokeStyle = i === 1 ? '#C8553D' : '#131313'; ctx.lineWidth = i === 1 ? 22 : 70 - i*10; ctx.lineCap = 'round';
      ctx.beginPath();
      for (let x = 0; x <= S; x += 20) { const y = S*(0.32 + i*0.13) + Math.sin(x/S*Math.PI*2 + i*0.8)*S*0.13; if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); }
      ctx.stroke();
    }
  `,
  'gen-window-light': `
    ctx.fillStyle = '#EDE5D6'; ctx.fillRect(0, 0, S, S);
    ctx.save(); ctx.translate(S*0.5, S*0.5); ctx.rotate(-0.5);
    ctx.fillStyle = 'rgba(255,246,225,0.85)'; ctx.fillRect(-S*0.12, -S*0.2, S*0.5, S*0.62); ctx.fillRect(S*0.4, -S*0.2, S*0.5, S*0.62);
    ctx.fillRect(-S*0.12, S*0.46, S*0.5, S*0.5); ctx.fillRect(S*0.4, S*0.46, S*0.5, S*0.5);
    ctx.fillStyle = 'rgba(60,45,30,0.22)'; ctx.fillRect(S*0.385, -S*0.2, S*0.015, S*1.2); ctx.fillRect(-S*0.12, S*0.445, S*1.02, S*0.015);
    ctx.restore();
    ctx.filter = 'blur(26px)'; ctx.fillStyle = 'rgba(255,250,235,0.35)'; ctx.fillRect(S*0.1, S*0.1, S*0.8, S*0.8); ctx.filter = 'none';
  `,
  'gen-coin-gold': `
    const g = ctx.createLinearGradient(0, 0, S, S); g.addColorStop(0, '#3A2410'); g.addColorStop(1, '#7A4A17');
    ctx.fillStyle = g; ctx.fillRect(0, 0, S, S);
    let seed = 53; const rnd = () => { seed = (seed*16807) % 2147483647; return seed/2147483647; };
    for (let i = 0; i < 46; i++) { const x = rnd()*S, y = rnd()*S, r = 12 + rnd()*70; const gl = ctx.createRadialGradient(x, y, 0, x, y, r); gl.addColorStop(0, 'rgba(255,215,120,' + (0.35 + rnd()*0.4) + ')'); gl.addColorStop(0.7, 'rgba(255,190,70,0.18)'); gl.addColorStop(1, 'rgba(255,190,70,0)'); ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI*2); ctx.fill(); }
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
    console.log(`${name}.jpg  ${(fs.statSync(file).size / 1024).toFixed(1)}KB`);
  }
} finally {
  await browser.close();
}
