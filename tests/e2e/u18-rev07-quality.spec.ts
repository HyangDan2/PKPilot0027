import { expect, test, type Page } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { installGeminiMock } from './geminiMock';
import {
  downloadTo,
  layerNames,
  openEditTab,
  openExample,
  openHome,
  openMoreMenu,
  readIdbAsset,
  readIdbProjects,
  readPngSize,
  saveShot,
  selectLayerByName,
  setApiKey,
  trackPage,
  waitSaved,
} from './helpers';

const FAKE_KEY = ['AIza', 'E2E', 'REV07', 'MOCK', 'KEY'].join('_');

async function activeProject(page: Page, name: string) {
  const rows = await readIdbProjects(page);
  const hits = rows.filter((r) => r.name === name);
  return hits[hits.length - 1]?.doc;
}

const GEN_PLAN = {
  direction: '앰버 캔들 포스터 방향이에요.',
  drafts: [
    {
      label: '앰버 캔들',
      background: '#140D24',
      layers: [
        {
          type: 'image',
          name: '배경 아트',
          x: 0,
          y: 0,
          width: 1080,
          height: 1080,
          source: 'generate',
          prompt: 'amber candle jar on snowy windowsill, no text',
          style: 'photo',
        },
        { type: 'text', name: '제목', text: '고요가 남긴 향', x: 80, y: 100, width: 720, height: 110, fontSize: 76, fontWeight: 700, color: '#FFFFFF' },
        { type: 'shape', shape: 'rect', name: '골드 라인', x: 80, y: 240, width: 64, height: 6, fill: '#E2B04A', cornerRadius: 3 },
      ],
    },
  ],
};

const CRITIQUE_BASE = {
  aesthetics: '색과 여백이 안정적이에요.',
  meaning: '제품 사진과 문구가 일치해요.',
  composition: '제목 위계가 분명해요.',
  purpose: '브리프의 향초 포스터 의도에 맞아요.',
};

test.describe('U18 — REV07 artwork quality · asset UX · AI critique contract', () => {
  test('KŌRI candle line: poster/SNS/detail copy + saved project use 220g · 45시간 · SOY WAX CANDLE (no 50ml perfume mismatch)', async ({ page }) => {
    const tracker = trackPage(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await openExample(page, 'kori-fragrance-poster');
    await waitSaved(page);
    let doc = await activeProject(page, 'KŌRI 고요가 남긴 향 포스터');
    let texts = doc.layers.filter((l: any) => l.type === 'text').map((l: any) => l.text).join('\n');
    expect(texts).toContain('220g · 45시간 연소 · SOY WAX CANDLE');
    expect(texts).toContain('₩58,000');
    expect(texts).not.toMatch(/50ml|EAU DE PARFUM/);
    expect(doc.layers.some((l: any) => l.type === 'image' && l.name.includes('캔들'))).toBe(true);
    await saveShot(page, 'u18-kori-poster-candle-line-1440x900.png');

    await openExample(page, 'kori-fragrance-detail-ad');
    await waitSaved(page);
    doc = await activeProject(page, 'KŌRI 하루의 끝에 남는 고요 광고');
    texts = doc.layers.filter((l: any) => l.type === 'text').map((l: any) => l.text).join('\n');
    expect(texts).toContain('CAMPAIGN 03 · SOY WAX CANDLE');
    expect(texts).toContain('220g / 45시간 연소 · 앰버 유리 용기');
    expect(texts).not.toMatch(/50ml|EAU DE PARFUM/);
    await saveShot(page, 'u18-kori-detail-candle-line-1440x900.png');

    expect(tracker.externalRequests).toEqual([]);
    expect(tracker.consoleErrors).toEqual([]);
  });

  test('REV07 library: 364 assets — new photo & chart shelves, soundbar photo insert as editable image layer', async ({ page }) => {
    const tracker = trackPage(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await openExample(page, 'aurora-poster');
    await openEditTab(page, 'assets');
    await page.getByTestId('assets-tab-library').click();
    await page.waitForSelector('[data-testid="library-card"]', { timeout: 15000 });
    await expect(page.getByTestId('library-count')).toContainText('364');
    await expect(page.getByTestId('library-cat-chart')).toBeVisible();

    // chart shelf: 12 vector-style transparent components
    await page.getByTestId('library-cat-chart').click();
    await expect(page.getByTestId('library-count')).toContainText('12개 에셋');
    await expect(page.locator('[data-testid="library-card"][data-library-key="chart-donut"]')).toBeVisible();
    await saveShot(page, 'u18-library-chart-shelf-1440x900.png');

    // photo shelf now holds 51 photos (21 existing + 30 REV07 industry photos)
    await page.getByTestId('library-cat-photo').click();
    await expect(page.getByTestId('library-count')).toContainText('51개 에셋');
    await page.getByTestId('library-search').fill('사운드바');
    const card = page.locator('[data-testid="library-card"][data-library-key="ph-tech-soundbar"]');
    await expect(card).toBeVisible();
    await page.waitForTimeout(400);
    await saveShot(page, 'u18-library-rev07-photo-search-1440x900.png');

    // thumbnail click inserts a native image layer + stores the webp locally
    await card.getByTestId('library-thumb').click();
    await expect(page.getByTestId('toast')).toContainText('사운드바 라운지');
    await waitSaved(page);
    const doc = await activeProject(page, 'AURORA 퍼퓸 포스터');
    const added = doc.layers.find((l: any) => l.name === '사운드바 라운지');
    expect(added, 'inserted REV07 photo layer').toBeTruthy();
    expect(added.type).toBe('image');
    expect(added.assetId).toBe('lib_ph_tech_soundbar');
    const asset = await readIdbAsset(page, 'lib_ph_tech_soundbar');
    expect(asset?.width).toBe(1422);
    expect(asset?.height).toBe(800);
    expect(asset?.dataUrlPrefix).toMatch(/^data:image\/webp;base64,/);

    expect(tracker.externalRequests).toEqual([]);
    expect(tracker.pageErrors).toEqual([]);
  });

  test('PC asset cards are clean: no repeated resolution/type strings or long button labels; thumbnail click replaces the selected image layer; compact icon adds', async ({ page }) => {
    const tracker = trackPage(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await openExample(page, 'aurora-poster');
    await openEditTab(page, 'assets');
    await page.getByTestId('assets-tab-library').click();
    await page.waitForSelector('[data-testid="library-card"]', { timeout: 15000 });
    await page.waitForTimeout(700);

    const cardMetrics = await page.evaluate(() => {
      const card = document.querySelector('[data-testid="library-card"]') as HTMLElement;
      const r = card.getBoundingClientRect();
      const add = card.querySelector('[data-testid="library-add-canvas"]') as HTMLElement;
      return {
        h: Math.round(r.height),
        hasMeta: Boolean(card.querySelector('.library-meta')),
        addText: (add.textContent || '').trim(),
        addAria: add.getAttribute('aria-label') || '',
        addTitle: add.getAttribute('title') || '',
        thumbTag: card.querySelector('[data-testid="library-thumb"]')?.tagName,
        thumbTitle: card.querySelector('[data-testid="library-thumb"]')?.getAttribute('title') || '',
        nameTitle: card.querySelector('.library-name')?.getAttribute('title') || '',
      };
    });
    expect(cardMetrics.hasMeta, 'resolution/type meta line removed').toBe(false);
    expect(cardMetrics.h).toBeLessThan(135);
    expect(cardMetrics.addText, 'icon button has no long text label').toBe('');
    expect(cardMetrics.addAria).toContain('캔버스에 추가');
    expect(cardMetrics.addTitle.length).toBeGreaterThan(2);
    expect(cardMetrics.thumbTag).toBe('BUTTON');
    expect(cardMetrics.thumbTitle).toContain('캔버스에 추가');
    expect(cardMetrics.nameTitle).toContain('×');
    await saveShot(page, 'u18-pc-asset-cards-clean-1440x900.png');

    // select an image layer → contextual replace affordance + hint
    await selectLayerByName(page, '배경 아트');
    await openEditTab(page, 'assets');
    await page.getByTestId('assets-tab-library').click();
    await page.waitForSelector('[data-testid="library-card"]', { timeout: 15000 });
    await expect(page.getByTestId('library-selection-hint')).toContainText('배경 아트');
    const replaceCount = await page.locator('[data-testid="library-apply-selected"]').count();
    expect(replaceCount).toBeGreaterThanOrEqual(40);
    const replaceLabel = (await page.locator('[data-testid="library-apply-selected"]').first().textContent())?.trim();
    expect(replaceLabel).toBe('교체');
    await page.waitForTimeout(400);
    await saveShot(page, 'u18-pc-asset-replace-context-1440x900.png');

    await page.getByTestId('library-search').fill('라떼');
    await expect(page.locator('[data-testid="library-card"]')).toHaveCount(1);
    const brew = page.locator('[data-testid="library-card"][data-library-key="art-brew"]');
    // clicking the thumbnail in replace context swaps the selected image layer
    await brew.getByTestId('library-thumb').click();
    await expect(page.getByTestId('toast')).toContainText('적용했어요');
    await waitSaved(page);
    let doc = await activeProject(page, 'AURORA 퍼퓸 포스터');
    expect(doc.layers.find((l: any) => l.name === '배경 아트').assetId).toBe('as_t01_brew');
    // compact + icon button still adds a new layer even while an image layer is selected
    const before = doc.layers.length;
    await brew.getByTestId('library-add-canvas').click();
    await expect(page.getByTestId('toast')).toContainText('페이지에 추가했어요');
    await waitSaved(page);
    doc = await activeProject(page, 'AURORA 퍼퓸 포스터');
    expect(doc.layers.length).toBe(before + 1);

    expect(tracker.consoleErrors).toEqual([]);
    expect(tracker.pageErrors).toEqual([]);
  });

  test('mobile compact asset tab (390×844, 228px sheet): single toolbar row, thumbnails immediately visible, 0px overlap, auto-return to canvas after add, expand for richer browsing', async ({ page }) => {
    const tracker = trackPage(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await openExample(page, 'aurora-poster');
    await page.getByTestId('edit-toggle').click();
    await page.getByTestId('edit-drawer').waitFor();
    await page.getByTestId('tab-assets').click();
    await page.getByTestId('assets-tab-library').click();
    await page.waitForSelector('[data-testid="library-card"]', { timeout: 15000 });
    await page.waitForTimeout(900);

    const compact = await page.evaluate(() => {
      const drawer = document.querySelector('[data-testid="edit-drawer"]')!.getBoundingClientRect();
      const canvas = document.querySelector('[data-testid="canvas-host"]')!.getBoundingClientRect();
      const scroll = document.querySelector('.right-content')!.getBoundingClientRect();
      const cards = [...document.querySelectorAll('[data-testid="library-card"]')];
      const visible = cards.filter((c) => {
        const r = c.getBoundingClientRect();
        return Math.min(r.bottom, scroll.bottom) - Math.max(r.top, scroll.top) >= Math.min(r.height * 0.55, 40);
      });
      const select = document.querySelector('[data-testid="library-cat-select"]') as HTMLElement;
      const search = document.querySelector('.library-search') as HTMLElement;
      const cats = document.querySelector('.library-cats') as HTMLElement;
      const tabs = document.querySelector('.assets-tabs')!.getBoundingClientRect();
      return {
        drawerTop: Math.round(drawer.top),
        drawerH: Math.round(drawer.height),
        canvasBottom: Math.round(canvas.bottom),
        overlap: Math.max(0, Math.round(canvas.bottom - drawer.top)),
        visibleCards: visible.length,
        selectVisible: Boolean(select && getComputedStyle(select).display !== 'none'),
        selectOptions: [...(document.querySelector('[data-testid="library-cat-select"]') as HTMLSelectElement).options].map((o) => o.textContent || ''),
        catsHidden: getComputedStyle(cats).display === 'none',
        sameRow:
          Math.abs(
            select.getBoundingClientRect().top + select.getBoundingClientRect().height / 2 -
              (search.getBoundingClientRect().top + search.getBoundingClientRect().height / 2),
          ) < 2,
        tabsBottom: Math.round(tabs.bottom),
        firstCardTop: Math.round(cards[0].getBoundingClientRect().top),
      };
    });
    expect(compact.drawerH).toBeGreaterThanOrEqual(190);
    expect(compact.drawerH).toBeLessThanOrEqual(260);
    expect(compact.overlap, 'no artwork px covered by the compact sheet').toBe(0);
    expect(compact.visibleCards, 'real thumbnails visible inside the 228px compact sheet').toBeGreaterThanOrEqual(4);
    expect(compact.selectVisible).toBe(true);
    expect(compact.sameRow).toBe(true);
    expect(compact.catsHidden).toBe(true);
    expect(compact.selectOptions.join(' ')).toContain('차트');
    expect(compact.firstCardTop - compact.tabsBottom).toBeLessThanOrEqual(70);
    await saveShot(page, 'u18-mobile-compact-assets-390x844.png');

    // tap a thumbnail → asset added, sheet returns to the canvas automatically
    const before = await page.locator('[data-testid="layer-row"]').count().catch(() => 0);
    await page.locator('[data-testid="library-card"] [data-testid="library-thumb"]').first().click();
    await expect(page.getByTestId('toast')).toContainText('추가했어요');
    await expect(page.getByTestId('edit-drawer')).toHaveCount(0, { timeout: 6000 });
    await expect(page.locator('[data-testid="canvas-host"]')).toBeVisible();
    await page.waitForTimeout(500);
    await saveShot(page, 'u18-mobile-after-add-back-on-canvas-390x844.png');

    // reopen → expand the sheet for richer browsing (chips + names + actions)
    await page.getByTestId('edit-toggle').click();
    await page.getByTestId('tab-assets').click();
    await page.getByTestId('assets-tab-library').click();
    await page.waitForSelector('[data-testid="library-card"]', { timeout: 15000 });
    await openEditTab(page, 'layers');
    const afterNames = await layerNames(page);
    expect(afterNames.length).toBeGreaterThan(before);
    await openEditTab(page, 'assets');
    await page.getByTestId('assets-tab-library').click();
    await page.waitForSelector('[data-testid="library-card"]', { timeout: 15000 });
    await page.getByTestId('edit-drawer-handle').click();
    await page.waitForTimeout(800);
    const expanded = await page.evaluate(() => {
      const d = document.querySelector('[data-testid="edit-drawer"]')!.getBoundingClientRect();
      const c = document.querySelector('[data-testid="canvas-host"]')!.getBoundingClientRect();
      return {
        h: Math.round(d.height),
        overlap: Math.max(0, Math.round(c.bottom - d.top)),
        catsVisible: getComputedStyle(document.querySelector('.library-cats') as HTMLElement).display !== 'none',
        namesVisible: [...document.querySelectorAll('.library-name')].some((n) => getComputedStyle(n).display !== 'none'),
      };
    });
    expect(expanded.h).toBeGreaterThanOrEqual(400);
    expect(expanded.overlap, 'expanded sheet never overlaps the re-fitted canvas').toBe(0);
    expect(expanded.catsVisible).toBe(true);
    expect(expanded.namesVisible).toBe(true);
    await saveShot(page, 'u18-mobile-expanded-assets-390x844.png');

    expect(tracker.pageErrors).toEqual([]);
    expect(tracker.consoleErrors).toEqual([]);
  });

  test('upgraded decks: comparison table, flowchart, editorial, image showcase — real edit → save → reload → export round-trip', async ({ page }) => {
    const tracker = trackPage(page);
    await page.setViewportSize({ width: 1440, height: 900 });

    // …pitch deck slide 4 (comparison table)
    await openExample(page, 'deck-startup-pitch');
    await expect(page.locator('.page-chip')).toHaveCount(6);
    await page.getByTestId('page-select-3').click();
    await page.waitForTimeout(600);
    await expect(page.getByTestId('page-chip-3')).toHaveAttribute('aria-current', 'page');
    await openEditTab(page, 'layers');
    const tableNames = await page.locator('[data-testid="layer-row"]').evaluateAll((rows) => rows.map((r) => r.getAttribute('data-layer-name') || ''));
    expect(tableNames).toEqual(expect.arrayContaining(['헤더 루프', '재고 폐기·할인 항목', '재고 폐기·할인 루프', '도입 기간 루프']));
    await saveShot(page, 'u18-deck-pitch-comparison-table-1440x900.png');

    // …annual report slide 4 (editorial letter)
    await openExample(page, 'deck-annual-report');
    await expect(page.locator('.page-chip')).toHaveCount(5);
    await page.getByTestId('page-select-3').click();
    await page.waitForTimeout(600);
    await saveShot(page, 'u18-deck-annual-editorial-1440x900.png');

    // …studio portfolio slide 3 (image-focused showcase)
    await openExample(page, 'deck-studio-portfolio');
    await expect(page.locator('.page-chip')).toHaveCount(5);
    await page.getByTestId('page-select-2').click();
    await page.waitForTimeout(600);
    await saveShot(page, 'u18-deck-moru-showcase-1440x900.png');

    // …launch deck slide 4 (flowchart) — edit a real text layer, save, reload, verify, export
    await openExample(page, 'deck-product-launch');
    await expect(page.locator('.page-chip')).toHaveCount(5);
    await page.getByTestId('page-select-3').click();
    await page.waitForTimeout(600);
    await saveShot(page, 'u18-deck-launch-flowchart-1440x900.png');
    await openEditTab(page, 'layers');
    const flowNames = await page.locator('[data-testid="layer-row"]').evaluateAll((rows) => rows.map((r) => r.getAttribute('data-layer-name') || ''));
    expect(flowNames).toEqual(expect.arrayContaining(['판단 노드', '단계 3 박스', '화살표 예', '요약 문구']));

    // edit the flowchart summary text → save → reload page → reopen project → text persisted
    await selectLayerByName(page, '요약 문구');
    await page.getByTestId('tab-props').click();
    const textField = page.getByTestId('text-content');
    await expect(textField).toBeVisible();
    await textField.fill('예약 전환 7.1% · 예약 단가 ₩159,000 · 노쇼율 2% 이하');
    await page.waitForTimeout(400);
    await waitSaved(page);
    await page.reload({ waitUntil: 'load' });
    await page.waitForSelector('[data-testid="home-screen"]', { timeout: 20000 });
    await page.getByTestId('open-projects').click();
    const projectsDialog = page.getByTestId('projects-dialog');
    await expect(projectsDialog).toBeVisible();
    const targetRow = projectsDialog
      .locator('[data-testid="project-row"]')
      .filter({ has: page.locator('[data-testid="project-name-input"][value="PULSE WAVE 2 런치 플랜 덱"]') })
      .first();
    await expect(targetRow).toBeVisible();
    await targetRow.getByTestId('project-open').click();
    await page.waitForSelector('[data-testid="studio"] [data-testid="canvas-host"] .canvas-container', { timeout: 25000 });
    await page.getByTestId('page-select-3').click();
    await page.waitForTimeout(500);
    const doc = await activeProject(page, 'PULSE WAVE 2 런치 플랜 덱');
    expect(doc.pages).toHaveLength(5);
    const flowTexts = doc.pages[3].layers.filter((l: any) => l.type === 'text').map((l: any) => l.text);
    expect(flowTexts).toEqual(expect.arrayContaining(['예약 전환 7.1% · 예약 단가 ₩159,000 · 노쇼율 2% 이하']));
    expect(flowTexts).toEqual(expect.arrayContaining(['예약 1.2만 달성?', 'YES', 'NO']));

    // export: multi-page PDF (all pages) + current-page PNG of the flowchart
    await page.getByTestId('open-export').click();
    await page.getByTestId('export-format-pdf').click();
    await expect(page.getByTestId('export-pdf-note')).toContainText('래스터');
    await expect(page.getByTestId('export-pdf-note')).toContainText('SVG');
    await page.getByTestId('export-all-pages').check();
    const pdf = await downloadTo(page, () => page.getByTestId('export-pdf').click(), 'u18-rev07-deck-launch-5p.pdf');
    expect(fs.statSync(pdf.path).size).toBeGreaterThan(60_000);
    const pdfBytes = fs.readFileSync(pdf.path);
    // 5-page PDF — count page objects in the (uncompressed xref) jsPDF output
    const pageCount = (pdfBytes.toString('latin1').match(/\/Type \/Page\b/g) || []).length;
    expect(pageCount).toBe(5);

    await page.getByTestId('open-export').click();
    await page.getByTestId('export-format-png').click();
    const png = await downloadTo(page, () => page.getByTestId('export-png').click(), 'u18-rev07-deck-launch-flowchart.png');
    expect(readPngSize(fs.readFileSync(png.path))).toEqual({ width: 3200, height: 1800 });

    expect(tracker.pageErrors).toEqual([]);
    expect(tracker.consoleErrors).toEqual([]);
  });

  test('AI self-review (synthetic transport only — Live BYOK Gemini: NOT RUN): optional toggle → generate → render/observe → refine ops applied without extra image calls; tools round; OFF = 0 extra calls', async ({ page }) => {
    const tracker = trackPage(page);
    await page.setViewportSize({ width: 1440, height: 900 });

    // 1) refine OFF (default) → exactly 1 text + 1 image call, zero critique requests
    const mockOff = await installGeminiMock(page);
    await openHome(page);
    await setApiKey(page, FAKE_KEY);
    mockOff.queuedGenerations.push(GEN_PLAN as any);
    await page.getByTestId('home-input').fill('겨울 향초 포스터 만들어줘');
    await page.getByTestId('home-send').click();
    await expect(page.getByTestId('draft-card').first()).toBeVisible({ timeout: 45000 });
    expect(mockOff.critiqueRequests).toHaveLength(0);
    expect(mockOff.textRequests).toHaveLength(1);
    expect(mockOff.imageRequests).toHaveLength(1);

    // 2) refine ON → refine plan applied (set_background + use_library_asset), no extra image call
    await page.getByTestId('home-reset-session').click().catch(() => {});
    await page.reload({ waitUntil: 'load' });
    await openHome(page);
    const mock = await installGeminiMock(page);
    await setApiKey(page, FAKE_KEY);
    await expect(page.getByTestId('auto-refine-toggle')).toHaveAttribute('aria-checked', 'false');
    await page.getByTestId('auto-refine-toggle').click();
    await expect(page.getByTestId('auto-refine-toggle')).toHaveAttribute('aria-checked', 'true');
    await saveShot(page, 'u18-ai-refine-toggle-on-1440x900.png');

    mock.queuedGenerations.push(GEN_PLAN as any);
    mock.queuedCritiques.push({
      verdict: 'refine',
      critique: CRITIQUE_BASE,
      issues: [{ kind: 'purpose', note: '배경을 더 차분하게, 제품 사진을 라이브러리에서 보강' }],
      operations: [
        { op: 'set_background', background: '#0B1B12' },
        { op: 'use_library_asset', assetKey: 'ph-tech-soundbar', x: 120, y: 900, width: 420, height: 236, name: '사운드바 라운지' },
      ],
    } as any);

    await page.getByTestId('home-input').fill('겨울 향초 포스터 만들어줘');
    await page.getByTestId('home-send').click();
    await expect(page.getByTestId('draft-card').first()).toBeVisible({ timeout: 60000 });
    await expect(page.getByTestId('chat-assistant-text').first()).toContainText('AI 자가 점검:');
    await expect(page.getByTestId('chat-assistant-text').first()).toContainText('2건 다듬음');
    expect(mock.critiqueRequests).toHaveLength(1);
    expect(mock.critiqueRequests[0].followup).toBe(false);
    expect(mock.textRequests).toHaveLength(2); // generation plan + 1 critique call
    expect(mock.imageRequests).toHaveLength(1); // library reuse → no extra image generation
    // the critique request carried the rendered preview bitmap + deterministic measurement report
    const critiqueReq = mock.textRequests.find((r) => /doing ONE optional self-review/.test(r.system))!;
    expect(critiqueReq.body.contents[0].parts.some((p: any) => p.inlineData?.mimeType === 'image/png')).toBe(true);
    expect(critiqueReq.user).toContain('관찰 리포트');
    await saveShot(page, 'u18-ai-critique-refine-result-1440x900.png');

    // open the refined draft → background changed + library photo layer present & saved
    await page.getByTestId('draft-card').first().getByTestId('draft-apply').click();
    await expect(page.getByTestId('studio')).toBeVisible();
    await page.waitForSelector('[data-testid="canvas-host"] .canvas-container', { timeout: 25000 });
    await page.waitForTimeout(800);
    const doc = await activeProject(page, '앰버 캔들');
    expect(doc).toBeTruthy();
    expect(doc.artboard.background).toBe('#0B1B12');
    const libLayer = doc.layers.find((l: any) => l.type === 'image' && l.assetId === 'lib_ph_tech_soundbar');
    expect(libLayer, 'library asset reused by the refinement').toBeTruthy();
    expect(libLayer.name).toBe('사운드바 라운지');
    const storedAsset = await readIdbAsset(page, 'lib_ph_tech_soundbar');
    expect(storedAsset?.width).toBe(1422);
    await saveShot(page, 'u18-ai-refined-studio-1440x900.png');

    // 3) tools round: search_library + search_fonts → follow-up call carries real tool results → keep verdict
    await page.goto('/', { waitUntil: 'load' });
    await openHome(page);
    const mock2 = await installGeminiMock(page);
    await setApiKey(page, FAKE_KEY);
    // the self-review toggle persisted in this browser across the reload
    await expect(page.getByTestId('auto-refine-toggle')).toHaveAttribute('aria-checked', 'true');
    mock2.queuedGenerations.push(GEN_PLAN as any);
    mock2.queuedCritiques.push({
      verdict: 'refine',
      critique: CRITIQUE_BASE,
      toolCalls: [
        { tool: 'search_library', query: '사운드바', category: 'photo' },
        { tool: 'search_fonts', query: '명조' },
      ],
    } as any);
    mock2.queuedCritiqueFollowups.push({ verdict: 'keep', critique: CRITIQUE_BASE } as any);
    await page.getByTestId('home-input').fill('겨울 향초 포스터 만들어줘');
    await page.getByTestId('home-send').click();
    await expect(page.getByTestId('draft-card').first()).toBeVisible({ timeout: 60000 });
    await expect(page.getByTestId('chat-assistant-text').first()).toContainText('AI 자가 점검: 유지');
    expect(mock2.critiqueRequests).toHaveLength(2);
    expect(mock2.critiqueRequests[1].followup).toBe(true);
    expect(mock2.critiqueRequests[1].user).toContain('ph-tech-soundbar');
    expect(mock2.critiqueRequests[1].user).toContain('Noto Serif KR');
    expect(mock2.textRequests).toHaveLength(3); // generation + critique + follow-up
    expect(mock2.imageRequests).toHaveLength(1);
    await saveShot(page, 'u18-ai-critique-tools-round-1440x900.png');

    expect(tracker.externalRequests.filter((u) => !u.includes('generativelanguage.googleapis.com'))).toEqual([]);
    expect(tracker.pageErrors).toEqual([]);
    expect(tracker.consoleErrors).toEqual([]);
  });

  test('mobile/PC layout review dialog + PDF honesty note stay reachable in the studio', async ({ page }) => {
    const tracker = trackPage(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await openExample(page, 'kori-fragrance-poster');
    await openMoreMenu(page);
    await page.getByTestId('open-layout-review').click();
    const dialog = page.getByTestId('layout-review-dialog');
    await expect(dialog).toBeVisible();
    await expect(page.getByTestId('layout-review-summary')).toContainText('검사했어요');
    await page.waitForTimeout(300);
    await saveShot(page, 'u18-layout-review-kori-1440x900.png');
    await page.getByTestId('layout-review-close').click();

    await page.getByTestId('open-export').click();
    await page.getByTestId('export-format-pdf').click();
    await expect(page.getByTestId('export-pdf-note')).toContainText('고해상도 래스터');
    await expect(page.getByTestId('export-pdf-note')).toContainText('향후 로드맵');
    await saveShot(page, 'u18-export-pdf-honesty-note-1440x900.png');
    await page.keyboard.press('Escape').catch(() => {});

    expect(tracker.pageErrors).toEqual([]);
    expect(tracker.consoleErrors).toEqual([]);
  });
});
