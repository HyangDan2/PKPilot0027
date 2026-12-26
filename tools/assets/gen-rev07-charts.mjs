#!/usr/bin/env node
/**
 * HD2Lab REV07 — reusable vector-style chart components + business icons.
 *
 * Every item is an HD2Lab original drawn procedurally with the Canvas 2D API in
 * headless Chromium (no third-party art, no text baked into images):
 *   public/assets/library/chart-*.webp / ic-*.png  (800×800 transparent PNG)
 *   public/assets/library/thumbs/<key>.webp        (320px thumbnail)
 *   src/library/rev07-charts.json                  (metadata, bytes, sha256, CC0-1.0)
 *
 * Usage: node tools/assets/gen-rev07-charts.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, '../..');
const OUT = path.join(REPO, 'public/assets/library');
const THUMBS = path.join(OUT, 'thumbs');
const MANIFEST = path.join(REPO, 'src/library/rev07-charts.json');
const CHROME = process.env.PW_CHROMIUM || '/workspace/.pw-browsers/chromium-1259/chrome-linux64/chrome';
const SIZE = 800;

const P = {
  ink: '#1F2A44',
  blue: '#3B6FE0',
  teal: '#24B5A6',
  amber: '#F2B33D',
  coral: '#E2674A',
  soft: '#C9D3E6',
  sage: '#7D9B5A',
  violet: '#7C5CFC',
  rose: '#E58AA3',
  mist: '#E8EDF5',
};

const CATS = { chart: '차트', icon: '아이콘' };

const specs = [
  /* ---------------- charts (12) ---------------- */
  { key: 'chart-bar-vertical', name: '세로 막대 차트', category: 'chart', family: 'chart', tags: ['차트', '막대', '세로', '데이터', '지표', '그래프'], kind: 'barV' },
  { key: 'chart-bar-horizontal', name: '가로 막대 차트', category: 'chart', family: 'chart', tags: ['차트', '막대', '가로', '순위', '데이터', '그래프'], kind: 'barH' },
  { key: 'chart-line-up', name: '상승 라인 차트', category: 'chart', family: 'chart', tags: ['차트', '라인', '꺾은선', '추세', '성장', '그래프'], kind: 'line' },
  { key: 'chart-area-stack', name: '영역 차트', category: 'chart', family: 'chart', tags: ['차트', '영역', '면적', '누적', '데이터', '그래프'], kind: 'area' },
  { key: 'chart-donut', name: '도넛 차트', category: 'chart', family: 'chart', tags: ['차트', '도넛', '비율', '구성', '점유율', '그래프'], kind: 'donut' },
  { key: 'chart-pie', name: '파이 차트', category: 'chart', family: 'chart', tags: ['차트', '파이', '비율', '구성', '점유율', '그래프'], kind: 'pie' },
  { key: 'chart-stacked-bar', name: '누적 막대 차트', category: 'chart', family: 'chart', tags: ['차트', '누적', '막대', '구성', '비교', '그래프'], kind: 'stacked' },
  { key: 'chart-funnel', name: '깔때기 차트', category: 'chart', family: 'chart', tags: ['차트', '깔때기', '전환', '퍼널', '프로세스', '그래프'], kind: 'funnel' },
  { key: 'chart-radar', name: '레이더 차트', category: 'chart', family: 'chart', tags: ['차트', '레이더', '역량', '평가', '육각형', '그래프'], kind: 'radar' },
  { key: 'chart-progress-rings', name: '진행률 링', category: 'chart', family: 'chart', tags: ['차트', '진행률', '링', '원형', '목표', '그래프'], kind: 'rings' },
  { key: 'chart-bubble', name: '버블 차트', category: 'chart', family: 'chart', tags: ['차트', '버블', '산점도', '분포', '데이터', '그래프'], kind: 'bubble' },
  { key: 'chart-heatmap', name: '히트맵 그리드', category: 'chart', family: 'chart', tags: ['차트', '히트맵', '표', '밀도', '그리드', '그래프'], kind: 'heatmap' },

  /* ---------------- business icons (8) ---------------- */
  { key: 'ic-truck', name: '배송 트럭', category: 'icon', family: 'icon-rev07', tags: ['배송', '트럭', '물류', '택배', '운송', '아이콘'], kind: 'truck' },
  { key: 'ic-credit-card', name: '결제 카드', category: 'icon', family: 'icon-rev07', tags: ['결제', '카드', '금융', '체크아웃', '아이콘'], kind: 'card' },
  { key: 'ic-megaphone', name: '확성기', category: 'icon', family: 'icon-rev07', tags: ['홍보', '마케팅', '확성기', '공지', '아이콘'], kind: 'megaphone' },
  { key: 'ic-target', name: '타깃', category: 'icon', family: 'icon-rev07', tags: ['타깃', '목표', '전략', '집중', '아이콘'], kind: 'target' },
  { key: 'ic-lightbulb', name: '아이디어 전구', category: 'icon', family: 'icon-rev07', tags: ['아이디어', '전구', '창의', '팁', '아이콘'], kind: 'bulb' },
  { key: 'ic-chart-up', name: '성장 그래프', category: 'icon', family: 'icon-rev07', tags: ['성장', '그래프', '상승', '지표', '아이콘'], kind: 'chartUp' },
  { key: 'ic-box', name: '택배 상자', category: 'icon', family: 'icon-rev07', tags: ['상자', '패키지', '택배', '포장', '아이콘'], kind: 'box' },
  { key: 'ic-percent', name: '할인 배지', category: 'icon', family: 'icon-rev07', tags: ['할인', '세일', '퍼센트', '프로모션', '아이콘'], kind: 'percent' },
];

const browser = await chromium.launch({
  executablePath: fs.existsSync(CHROME) ? CHROME : undefined,
  args: ['--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage'],
});
const manifest = {};
try {
  const page = await browser.newPage();
  for (const spec of specs) {
    const res = await page.evaluate(
      ({ specIn, palette }) => {
        const S = 800;
        const c = document.createElement('canvas');
        c.width = S;
        c.height = S;
        const ctx = c.getContext('2d');
        const P = palette;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        const grid = () => {
          ctx.strokeStyle = 'rgba(31,42,68,0.10)';
          ctx.lineWidth = 3;
          for (let i = 1; i < 5; i += 1) {
            ctx.beginPath();
            ctx.moveTo(90, 110 + (i * 520) / 5);
            ctx.lineTo(710, 110 + (i * 520) / 5);
            ctx.stroke();
          }
          ctx.strokeStyle = 'rgba(31,42,68,0.28)';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(90, 660);
          ctx.lineTo(710, 660);
          ctx.stroke();
        };
        const rr = (x, y, w, h, r) => {
          const rad = Math.min(r, w / 2, h / 2);
          ctx.beginPath();
          ctx.moveTo(x + rad, y);
          ctx.arcTo(x + w, y, x + w, y + h, rad);
          ctx.arcTo(x + w, y + h, x, y + h, rad);
          ctx.arcTo(x, y + h, x, y, rad);
          ctx.arcTo(x, y, x + w, y, rad);
          ctx.closePath();
        };

        const k = specIn.kind;
        if (k === 'barV') {
          grid();
          const vals = [0.36, 0.5, 0.44, 0.68, 0.82, 0.95];
          const cols = [P.soft, P.soft, P.blue, P.blue, P.teal, P.amber];
          vals.forEach((v, i) => {
            const h = v * 520;
            const x = 112 + i * 98;
            rr(x, 660 - h, 62, h, 16);
            ctx.fillStyle = cols[i];
            ctx.fill();
          });
        } else if (k === 'barH') {
          const rows = [0.92, 0.78, 0.62, 0.48, 0.34, 0.22];
          const cols = [P.amber, P.teal, P.blue, P.violet, P.soft, P.soft];
          rows.forEach((v, i) => {
            const y = 130 + i * 90;
            rr(90, y, 620, 54, 27);
            ctx.fillStyle = P.mist;
            ctx.fill();
            rr(90, y, 620 * v, 54, 27);
            ctx.fillStyle = cols[i];
            ctx.fill();
          });
        } else if (k === 'line') {
          grid();
          const pts = [
            [110, 560], [220, 500], [330, 535], [440, 400], [550, 330], [690, 190],
          ];
          ctx.beginPath();
          ctx.moveTo(pts[0][0], 660);
          pts.forEach(([x, y]) => ctx.lineTo(x, y));
          ctx.lineTo(pts[pts.length - 1][0], 660);
          ctx.closePath();
          const g = ctx.createLinearGradient(0, 190, 0, 660);
          g.addColorStop(0, 'rgba(59,111,224,0.28)');
          g.addColorStop(1, 'rgba(59,111,224,0.02)');
          ctx.fillStyle = g;
          ctx.fill();
          ctx.beginPath();
          pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
          ctx.strokeStyle = P.blue;
          ctx.lineWidth = 14;
          ctx.stroke();
          pts.forEach(([x, y], i) => {
            ctx.beginPath();
            ctx.arc(x, y, i === pts.length - 1 ? 24 : 16, 0, Math.PI * 2);
            ctx.fillStyle = i === pts.length - 1 ? P.amber : '#FFFFFF';
            ctx.fill();
            ctx.strokeStyle = i === pts.length - 1 ? P.amber : P.blue;
            ctx.lineWidth = 8;
            ctx.stroke();
          });
        } else if (k === 'area') {
          grid();
          const a = [0.28, 0.4, 0.34, 0.52, 0.6, 0.74];
          const b = [0.12, 0.2, 0.26, 0.24, 0.36, 0.46];
          const draw = (vals, color, fill) => {
            ctx.beginPath();
            vals.forEach((v, i) => {
              const x = 110 + i * 112;
              const y = 660 - v * 520;
              if (i === 0) ctx.moveTo(x, y);
              else {
                const px = 110 + (i - 1) * 112;
                const py = 660 - vals[i - 1] * 520;
                ctx.bezierCurveTo(px + 56, py, x - 56, y, x, y);
              }
            });
            ctx.lineTo(110 + 5 * 112, 660);
            ctx.lineTo(110, 660);
            ctx.closePath();
            ctx.fillStyle = fill;
            ctx.fill();
            ctx.strokeStyle = color;
            ctx.lineWidth = 10;
            ctx.beginPath();
            vals.forEach((v, i) => {
              const x = 110 + i * 112;
              const y = 660 - v * 520;
              if (i === 0) ctx.moveTo(x, y);
              else {
                const px = 110 + (i - 1) * 112;
                const py = 660 - vals[i - 1] * 520;
                ctx.bezierCurveTo(px + 56, py, x - 56, y, x, y);
              }
            });
            ctx.stroke();
          };
          draw(a, P.teal, 'rgba(36,181,166,0.30)');
          draw(b, P.blue, 'rgba(59,111,224,0.34)');
        } else if (k === 'donut') {
          const segs = [
            [0.42, P.blue], [0.26, P.teal], [0.18, P.amber], [0.14, P.coral],
          ];
          let start = -Math.PI / 2;
          segs.forEach(([v, col]) => {
            ctx.beginPath();
            ctx.arc(400, 400, 250, start + 0.03, start + v * Math.PI * 2 - 0.03);
            ctx.strokeStyle = col;
            ctx.lineWidth = 112;
            ctx.stroke();
            start += v * Math.PI * 2;
          });
          ctx.beginPath();
          ctx.arc(400, 400, 120, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(31,42,68,0.08)';
          ctx.fill();
        } else if (k === 'pie') {
          const segs = [[0.38, P.blue], [0.27, P.teal], [0.21, P.amber], [0.14, P.coral]];
          let start = -Math.PI / 2;
          segs.forEach(([v, col]) => {
            ctx.beginPath();
            ctx.moveTo(400, 400);
            ctx.arc(400, 400, 280, start + 0.025, start + v * Math.PI * 2 - 0.025);
            ctx.closePath();
            ctx.fillStyle = col;
            ctx.fill();
            start += v * Math.PI * 2;
          });
          ctx.beginPath();
          ctx.arc(400, 400, 70, 0, Math.PI * 2);
          ctx.fillStyle = '#FFFFFF';
          ctx.fill();
        } else if (k === 'stacked') {
          grid();
          const cols = [
            [0.3, 0.2, 0.12], [0.34, 0.24, 0.16], [0.42, 0.2, 0.2], [0.48, 0.26, 0.18],
          ];
          const fills = [P.blue, P.teal, P.amber];
          cols.forEach((parts, i) => {
            let y = 660;
            parts.forEach((v, j) => {
              const h = v * 520;
              rr(120 + i * 148, y - h, 104, h - 4, 10);
              ctx.fillStyle = fills[j];
              ctx.fill();
              y -= h;
            });
          });
        } else if (k === 'funnel') {
          const stages = [
            [120, 600, P.blue], [170, 520, '#5E8EF0'], [230, 440, P.teal], [310, 340, P.amber],
          ];
          stages.forEach(([inset, w, col], i) => {
            const top = 90 + i * 162;
            const bottom = top + 132;
            const nInset = stages[i + 1] ? stages[i + 1][0] : inset + 40;
            const nw = stages[i + 1] ? stages[i + 1][1] : w - 80;
            ctx.beginPath();
            ctx.moveTo(inset, top);
            ctx.lineTo(inset + w, top);
            ctx.lineTo(nInset + nw, bottom);
            ctx.lineTo(nInset, bottom);
            ctx.closePath();
            ctx.fillStyle = col;
            ctx.fill();
          });
        } else if (k === 'radar') {
          const cx = 400, cy = 410, R = 250, axes = 6;
          for (let ring = 1; ring <= 4; ring += 1) {
            ctx.beginPath();
            for (let i = 0; i < axes; i += 1) {
              const a = -Math.PI / 2 + (i * Math.PI * 2) / axes;
              const x = cx + Math.cos(a) * R * (ring / 4);
              const y = cy + Math.sin(a) * R * (ring / 4);
              if (i === 0) ctx.moveTo(x, y);
              else ctx.lineTo(x, y);
            }
            ctx.closePath();
            ctx.strokeStyle = 'rgba(31,42,68,0.16)';
            ctx.lineWidth = 3;
            ctx.stroke();
          }
          for (let i = 0; i < axes; i += 1) {
            const a = -Math.PI / 2 + (i * Math.PI * 2) / axes;
            ctx.beginPath();
            ctx.moveTo(cx, cy);
            ctx.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R);
            ctx.strokeStyle = 'rgba(31,42,68,0.16)';
            ctx.stroke();
          }
          const vals = [0.85, 0.62, 0.9, 0.55, 0.78, 0.7];
          ctx.beginPath();
          vals.forEach((v, i) => {
            const a = -Math.PI / 2 + (i * Math.PI * 2) / axes;
            const x = cx + Math.cos(a) * R * v;
            const y = cy + Math.sin(a) * R * v;
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          });
          ctx.closePath();
          ctx.fillStyle = 'rgba(59,111,224,0.28)';
          ctx.fill();
          ctx.strokeStyle = P.blue;
          ctx.lineWidth = 10;
          ctx.stroke();
          vals.forEach((v, i) => {
            const a = -Math.PI / 2 + (i * Math.PI * 2) / axes;
            ctx.beginPath();
            ctx.arc(cx + Math.cos(a) * R * v, cy + Math.sin(a) * R * v, 16, 0, Math.PI * 2);
            ctx.fillStyle = P.amber;
            ctx.fill();
          });
        } else if (k === 'rings') {
          const ring = (r, v, col) => {
            ctx.beginPath();
            ctx.arc(400, 400, r, 0, Math.PI * 2);
            ctx.strokeStyle = P.mist;
            ctx.lineWidth = 58;
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(400, 400, r, -Math.PI / 2, -Math.PI / 2 + v * Math.PI * 2);
            ctx.strokeStyle = col;
            ctx.lineWidth = 58;
            ctx.stroke();
          };
          ring(290, 0.82, P.blue);
          ring(200, 0.64, P.teal);
          ring(110, 0.46, P.amber);
        } else if (k === 'bubble') {
          grid();
          const pts = [
            [170, 520, 46, P.blue], [290, 400, 70, P.teal], [410, 470, 34, P.amber],
            [500, 310, 84, P.violet], [620, 250, 52, P.coral], [330, 230, 28, P.rose],
            [620, 500, 40, P.sage],
          ];
          pts.forEach(([x, y, r, col]) => {
            ctx.beginPath();
            ctx.arc(x, y, r, 0, Math.PI * 2);
            ctx.fillStyle = col;
            ctx.globalAlpha = 0.78;
            ctx.fill();
            ctx.globalAlpha = 1;
          });
        } else if (k === 'heatmap') {
          const rows = 5, cols = 7;
          const vals = [
            [0.2, 0.35, 0.5, 0.65, 0.8, 0.6, 0.4],
            [0.3, 0.55, 0.7, 0.9, 0.95, 0.7, 0.5],
            [0.25, 0.4, 0.6, 0.75, 0.8, 0.55, 0.3],
            [0.15, 0.3, 0.45, 0.55, 0.6, 0.4, 0.25],
            [0.1, 0.2, 0.3, 0.35, 0.4, 0.3, 0.15],
          ];
          const cols2 = ['#DCE8F8', '#A9C4F4', P.blue, P.teal, P.amber];
          vals.forEach((row, r) => {
            row.forEach((v, ci) => {
              const idx = v < 0.25 ? 0 : v < 0.5 ? 1 : v < 0.7 ? 2 : v < 0.85 ? 3 : 4;
              rr(92 + ci * 90, 110 + r * 106, 76, 90, 14);
              ctx.fillStyle = cols2[idx];
              ctx.fill();
            });
          });
        } else {
          // ---- icons ----
          ctx.strokeStyle = P.ink;
          ctx.fillStyle = P.ink;
          ctx.lineWidth = 34;
          if (k === 'truck') {
            rr(110, 250, 380, 250, 30);
            ctx.fillStyle = P.blue;
            ctx.fill();
            ctx.beginPath();
            ctx.moveTo(490, 320);
            ctx.lineTo(600, 320);
            ctx.lineTo(680, 400);
            ctx.lineTo(680, 500);
            ctx.lineTo(490, 500);
            ctx.closePath();
            ctx.fillStyle = P.teal;
            ctx.fill();
            [210, 590].forEach((x) => {
              ctx.beginPath();
              ctx.arc(x, 520, 54, 0, Math.PI * 2);
              ctx.fillStyle = P.ink;
              ctx.fill();
              ctx.beginPath();
              ctx.arc(x, 520, 22, 0, Math.PI * 2);
              ctx.fillStyle = '#FFFFFF';
              ctx.fill();
            });
          } else if (k === 'card') {
            rr(110, 230, 580, 360, 44);
            ctx.fillStyle = P.blue;
            ctx.fill();
            rr(110, 300, 580, 74, 0);
            ctx.fillStyle = 'rgba(31,42,68,0.55)';
            ctx.fill();
            rr(160, 480, 150, 40, 20);
            ctx.fillStyle = P.amber;
            ctx.fill();
            rr(530, 470, 100, 60, 16);
            ctx.fillStyle = 'rgba(255,255,255,0.85)';
            ctx.fill();
          } else if (k === 'megaphone') {
            ctx.beginPath();
            ctx.moveTo(150, 340);
            ctx.lineTo(470, 210);
            ctx.lineTo(470, 590);
            ctx.lineTo(150, 460);
            ctx.closePath();
            ctx.fillStyle = P.coral;
            ctx.fill();
            rr(110, 360, 80, 80, 18);
            ctx.fillStyle = P.ink;
            ctx.fill();
            rr(260, 470, 70, 170, 24);
            ctx.fillStyle = P.ink;
            ctx.fill();
            ctx.beginPath();
            ctx.arc(500, 400, 50, -0.9, 0.9);
            ctx.strokeStyle = P.amber;
            ctx.lineWidth = 30;
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(500, 400, 110, -0.8, 0.8);
            ctx.strokeStyle = P.teal;
            ctx.lineWidth = 24;
            ctx.stroke();
          } else if (k === 'target') {
            [[280, P.blue], [190, '#FFFFFF'], [110, P.coral], [42, P.amber]].forEach(([r, col]) => {
              ctx.beginPath();
              ctx.arc(400, 400, r, 0, Math.PI * 2);
              ctx.fillStyle = col;
              ctx.fill();
            });
            rr(390, 80, 20, 140, 10);
            ctx.fillStyle = P.ink;
            ctx.fill();
            rr(390, 580, 20, 140, 10);
            ctx.fillStyle = P.ink;
            ctx.fill();
            rr(80, 390, 140, 20, 10);
            ctx.fillStyle = P.ink;
            ctx.fill();
            rr(580, 390, 140, 20, 10);
            ctx.fillStyle = P.ink;
            ctx.fill();
          } else if (k === 'bulb') {
            ctx.beginPath();
            ctx.arc(400, 330, 190, Math.PI * 0.85, Math.PI * 2.15);
            ctx.lineTo(470, 540);
            ctx.lineTo(330, 540);
            ctx.closePath();
            ctx.fillStyle = P.amber;
            ctx.fill();
            rr(330, 540, 140, 34, 12);
            ctx.fillStyle = P.ink;
            ctx.fill();
            rr(350, 590, 100, 30, 12);
            ctx.fillStyle = P.ink;
            ctx.fill();
            rr(370, 636, 60, 30, 12);
            ctx.fillStyle = P.ink;
            ctx.fill();
            ctx.beginPath();
            ctx.moveTo(360, 430);
            ctx.lineTo(400, 350);
            ctx.lineTo(440, 430);
            ctx.strokeStyle = P.ink;
            ctx.lineWidth = 24;
            ctx.stroke();
          } else if (k === 'chartUp') {
            rr(110, 540, 110, 110, 20);
            ctx.fillStyle = P.soft;
            ctx.fill();
            rr(260, 440, 110, 210, 20);
            ctx.fillStyle = P.teal;
            ctx.fill();
            rr(410, 320, 110, 330, 20);
            ctx.fillStyle = P.blue;
            ctx.fill();
            rr(560, 180, 110, 470, 20);
            ctx.fillStyle = P.amber;
            ctx.fill();
            ctx.beginPath();
            ctx.moveTo(150, 400);
            ctx.lineTo(330, 280);
            ctx.lineTo(470, 320);
            ctx.lineTo(650, 110);
            ctx.strokeStyle = P.coral;
            ctx.lineWidth = 30;
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(650, 110);
            ctx.lineTo(550, 110);
            ctx.moveTo(650, 110);
            ctx.lineTo(650, 210);
            ctx.stroke();
          } else if (k === 'box') {
            ctx.beginPath();
            ctx.moveTo(400, 110);
            ctx.lineTo(680, 250);
            ctx.lineTo(400, 390);
            ctx.lineTo(120, 250);
            ctx.closePath();
            ctx.fillStyle = P.amber;
            ctx.fill();
            ctx.beginPath();
            ctx.moveTo(120, 250);
            ctx.lineTo(400, 390);
            ctx.lineTo(400, 680);
            ctx.lineTo(120, 540);
            ctx.closePath();
            ctx.fillStyle = P.blue;
            ctx.fill();
            ctx.beginPath();
            ctx.moveTo(680, 250);
            ctx.lineTo(400, 390);
            ctx.lineTo(400, 680);
            ctx.lineTo(680, 540);
            ctx.closePath();
            ctx.fillStyle = P.teal;
            ctx.fill();
            rr(370, 180, 60, 140, 8);
            ctx.fillStyle = 'rgba(31,42,68,0.35)';
            ctx.fill();
          } else if (k === 'percent') {
            [[300, P.coral], [200, '#FFFFFF'], [110, P.coral]].forEach(([r, col]) => {
              ctx.beginPath();
              ctx.arc(400, 400, r, 0, Math.PI * 2);
              ctx.fillStyle = col;
              ctx.fill();
            });
            ctx.beginPath();
            ctx.moveTo(270, 530);
            ctx.lineTo(530, 270);
            ctx.strokeStyle = P.ink;
            ctx.lineWidth = 36;
            ctx.stroke();
            [[290, 310], [510, 490]].forEach(([x, y]) => {
              ctx.beginPath();
              ctx.arc(x, y, 50, 0, Math.PI * 2);
              ctx.strokeStyle = P.ink;
              ctx.lineWidth = 28;
              ctx.stroke();
            });
          }
        }

        const full = c.toDataURL('image/png');
        const tc = document.createElement('canvas');
        tc.width = 320;
        tc.height = 320;
        const tctx = tc.getContext('2d');
        tctx.drawImage(c, 0, 0, 320, 320);
        const thumb = tc.toDataURL('image/webp', 0.8);
        return { full, thumb };
      },
      { specIn: spec, palette: P },
    );
    const file = `assets/library/${spec.key}.png`;
    const fullBuf = Buffer.from(res.full.slice(res.full.indexOf(',') + 1), 'base64');
    const thumbBuf = Buffer.from(res.thumb.slice(res.thumb.indexOf(',') + 1), 'base64');
    fs.writeFileSync(path.join(REPO, 'public', file), fullBuf);
    fs.writeFileSync(path.join(THUMBS, `${spec.key}.webp`), thumbBuf);
    manifest[spec.key] = {
      key: spec.key,
      assetId: `lib_${spec.key.replace(/[^a-z0-9]+/gi, '_')}`,
      name: spec.name,
      category: spec.category,
      categoryLabel: CATS[spec.category],
      tags: spec.tags,
      family: spec.family,
      file,
      thumb: `assets/library/thumbs/${spec.key}.webp`,
      width: SIZE,
      height: SIZE,
      bytes: fullBuf.length,
      thumbBytes: thumbBuf.length,
      sha256: crypto.createHash('sha256').update(fullBuf).digest('hex'),
      license: 'CC0-1.0',
      source: 'HD2Lab original — procedural Canvas 2D chart component (tools/assets/gen-rev07-charts.mjs; docs/EXAMPLE_ASSETS.md §11)',
      origin: 'hd2lab-original',
    };
    console.log(`${spec.key.padEnd(24)} ${spec.category.padEnd(6)} ${(fullBuf.length / 1024).toFixed(1).padStart(6)}KB`);
  }
} finally {
  await browser.close();
}
fs.writeFileSync(MANIFEST, JSON.stringify(manifest, null, 2));
console.log(`wrote ${Object.keys(manifest).length} REV07 chart/icon entries → ${MANIFEST}`);
