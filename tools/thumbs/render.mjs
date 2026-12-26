#!/usr/bin/env node
/**
 * Dev-only template renderer driver.
 *
 *   node tools/thumbs/render.mjs --mode thumbs   # public/templates/thumbs/<id>.webp (720px, q80)
 *   node tools/thumbs/render.mjs --mode full     # evidence originals t01-<id>.png (2000px)
 *   node tools/thumbs/render.mjs --mode both
 *   optional: --ids aurora-poster,bloom-class   --out <dir>
 *
 * Starts a throwaway Vite dev server for /tools/thumbs/index.html, renders the
 * real template documents through the app's own Fabric exporter in Chromium.
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import http from 'node:http';
import { chromium } from 'playwright-core';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, '../..');
const ROOT = path.resolve(REPO, '../..');
const DEFAULT_OUT = '/workspace/work/pk27-r10-0002-rev02-evidence';

const args = process.argv.slice(2);
const getArg = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] ? args[i + 1] : fallback;
};
const mode = getArg('mode', 'both');
const ids = (getArg('ids', '') || '').split(',').map((s) => s.trim()).filter(Boolean);
const outDir = getArg('out', DEFAULT_OUT);
const PORT = Number(getArg('port', '4195'));
const CHROME = process.env.PW_CHROMIUM || '/workspace/.pw-browsers/chromium-1259/chrome-linux64/chrome';

const THUMB_DIR = path.join(REPO, 'public/templates/thumbs');
const FULL_DIR = path.join(outDir, 'templates');
fs.mkdirSync(THUMB_DIR, { recursive: true });
fs.mkdirSync(FULL_DIR, { recursive: true });

function writeDataUrl(file, dataUrl) {
  const comma = dataUrl.indexOf(',');
  fs.writeFileSync(file, Buffer.from(dataUrl.slice(comma + 1), 'base64'));
}

function probe(url) {
  return new Promise((resolve) => {
    const req = http.get(url, (res) => {
      res.resume();
      resolve(res.statusCode === 200);
    });
    req.on('error', () => resolve(false));
    req.setTimeout(2000, () => {
      req.destroy();
      resolve(false);
    });
  });
}

async function waitForServer(url, timeoutMs = 60000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    if (await probe(url)) return;
    await new Promise((r) => setTimeout(r, 400));
  }
  throw new Error(`vite dev server did not start: ${url}`);
}

const VITE_BIN = path.join(REPO, 'node_modules/vite/bin/vite.js');
const server = spawn(process.execPath, [VITE_BIN, '--port', String(PORT), '--strictPort'], {
  cwd: REPO,
  stdio: ['ignore', 'pipe', 'pipe'],
});
let serverLog = '';
server.stdout.on('data', (d) => (serverLog += String(d)));
server.stderr.on('data', (d) => (serverLog += String(d)));
const PAGE_URL = `http://127.0.0.1:${PORT}/tools/thumbs/index.html`;
let browser;
try {
  if (!(await waitForServer(PAGE_URL).then(() => true).catch(() => false))) {
    throw new Error(`vite dev server did not start: ${PAGE_URL}\n${serverLog}`);
  }
  browser = await chromium.launch({
    executablePath: fs.existsSync(CHROME) ? CHROME : undefined,
    args: ['--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage'],
  });
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  page.on('console', (m) => {
    if (m.type() === 'error') console.error('[page]', m.text());
  });
  page.on('pageerror', (e) => console.error('[pageerror]', e.message));
  await page.goto(PAGE_URL, { waitUntil: 'load' });
  await page.waitForFunction(() => typeof window.__renderTemplates === 'function', null, { timeout: 30000 });

  const t0 = Date.now();
  if (mode === 'thumbs' || mode === 'both') {
    const results = await page.evaluate(
      (o) => window.__renderTemplates({ maxSide: 720, format: 'webp', quality: 0.8 }, o.ids.length ? o.ids : undefined),
      { ids },
    );
    for (const r of results) {
      const file = path.join(THUMB_DIR, `${r.id}.webp`);
      writeDataUrl(file, r.dataUrl);
      const kb = (fs.statSync(file).size / 1024).toFixed(1);
      console.log(`thumb ${r.id.padEnd(22)} ${r.width}x${r.height} ${kb}KB  layers=${r.layers} fonts=${r.fonts.join('|')}`);
    }
  }
  if (mode === 'full' || mode === 'both') {
    const results = await page.evaluate(
      (o) => window.__renderTemplates({ maxSide: 2000, format: 'png' }, o.ids.length ? o.ids : undefined),
      { ids },
    );
    results.forEach((r, i) => {
      const num = String(i + 1).padStart(2, '0');
      const file = path.join(FULL_DIR, `t${num}-${r.id}.png`);
      writeDataUrl(file, r.dataUrl);
      const mb = (fs.statSync(file).size / 1024 / 1024).toFixed(2);
      console.log(`full  t${num} ${r.id.padEnd(22)} ${r.width}x${r.height} ${mb}MB`);
    });
  }
  console.log(`done in ${((Date.now() - t0) / 1000).toFixed(1)}s`);
} finally {
  if (browser) await browser.close();
  server.kill('SIGTERM');
}
