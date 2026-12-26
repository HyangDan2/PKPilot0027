import { expect, test, type Page } from '@playwright/test';
import { installGeminiMock } from './geminiMock';
import {
  openEditTab,
  openExample,
  openHeaderDialog,
  openHome,
  openMoreMenu,
  readIdbAsset,
  readIdbProjects,
  saveShot,
  selectLayerByName,
  setApiKey,
  trackPage,
  waitSaved,
} from './helpers';

const FAKE_KEY = ['AIza', 'E2E', 'MOCK', 'TRANSPORT', 'KEY'].join('_');

function luminance(rgb: number[]): number {
  const [r, g, b] = rgb.map((v) => v / 255);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

async function activeProject(page: Page, name: string) {
  const rows = await readIdbProjects(page);
  const hits = rows.filter((r) => r.name === name);
  return hits[hits.length - 1]?.doc;
}

test.describe('U17 — REV06 product advancement (content library · AI engine · UX polish)', () => {
  test('PC home: 145 templates in 12 shelves + 2 campaign series, presentation shelf, and artwork-matched featured mat (no white letterbox)', async ({ page }) => {
    const tracker = trackPage(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await openHome(page);
    await page.waitForSelector('.featured-hero .template-media img', { timeout: 20000 });

    await expect(page.locator('.gallery-featured .template-card')).toHaveCount(4);
    await expect(page.locator('.gallery-section')).toHaveCount(12);
    await expect(page.locator('.template-grid .template-card')).toHaveCount(145);
    await expect(page.locator('[data-testid="gallery-section-presentation"] .template-card')).toHaveCount(8);
    await expect(page.locator('[data-testid="gallery-section-poster"] .template-card')).toHaveCount(13);
    // campaign derivatives grouped once → kept off their shelves (no repetition)
    const series = page.getByTestId('gallery-series');
    await expect(series).toHaveCount(1);
    await expect(page.locator('[data-testid="series-aurora"] .template-card')).toHaveCount(3);
    await expect(page.locator('[data-testid="series-kori"] .template-card')).toHaveCount(3);
    await expect(page.locator('[data-testid="gallery-section-poster"] [data-template-id="aurora-poster"]')).toHaveCount(0);
    await expect(page.locator('[data-testid="series-kori"] [data-testid="template-kori-fragrance-poster"]')).toBeVisible();

    // hero cards: blurred artwork mat replaces the white letterbox; artwork is not padded
    const mat = await page.evaluate(() => {
      const medias = [...document.querySelectorAll('.gallery-featured .template-media')] as HTMLElement[];
      return medias.map((m) => {
        const cs = getComputedStyle(m);
        const before = getComputedStyle(m, '::before');
        const img = m.querySelector('img') as HTMLImageElement;
        const mr = m.getBoundingClientRect();
        const ir = img.getBoundingClientRect();
        return {
          paddingTop: cs.paddingTop,
          paddingLeft: cs.paddingLeft,
          bg: cs.backgroundColor,
          beforeBg: before.backgroundImage,
          beforeFilter: before.filter,
          imgFit: getComputedStyle(img).objectFit,
          imgW: Math.round(ir.width),
          imgH: Math.round(ir.height),
          mediaW: Math.round(mr.width),
          mediaH: Math.round(mr.height),
          top: Math.round(mr.top),
        };
      });
    });
    expect(mat).toHaveLength(4);
    for (const m of mat) {
      expect(m.paddingTop, 'featured artwork is not letterboxed by padding').toBe('0px');
      expect(m.paddingLeft).toBe('0px');
      // dark neutral mat derived from the artwork itself (not the light surface white)
      const rgb = (m.bg.match(/\d+/g) ?? ['255', '255', '255']).map(Number);
      expect(luminance(rgb), 'mat base is dark').toBeLessThan(0.12);
      expect(m.beforeBg).toContain('url(');
      expect(m.beforeFilter).toContain('blur');
      expect(m.imgFit).toBe('contain');
      expect(m.imgW).toBe(m.mediaW);
      expect(m.imgH).toBe(m.mediaH);
      expect(m.top).toBeGreaterThan(0);
    }
    // first shelf still starts inside the first viewport (REV05 skeleton preserved)
    const firstShelfTop = await page.evaluate(() => document.querySelector('.gallery-section .template-card')!.getBoundingClientRect().top);
    expect(firstShelfTop).toBeLessThan(700);

    await saveShot(page, 'u17-home-pc-1440x900.png');
    expect(tracker.externalRequests).toEqual([]);
    expect(tracker.consoleErrors).toEqual([]);
    expect(tracker.pageErrors).toEqual([]);
  });

  test('presentation deck opens as a 5-page editable project with real content slides (never flattened images)', async ({ page }) => {
    trackPage(page);
    await openExample(page, 'deck-kori-brand-proposal');
    await expect(page.locator('.page-chip')).toHaveCount(5);
    await expect(page.locator('.page-chip')).toHaveText(['1표지', '2목차', '3시장과 인사이트', '4캠페인 전략', '5실행 로드맵']);
    await expect(page.getByTestId('page-chip-0')).toHaveAttribute('aria-current', 'page');

    // slide 2 = agenda content slide (not a cover)
    await page.getByTestId('page-select-1').click();
    await expect(page.getByTestId('page-chip-1')).toHaveAttribute('aria-current', 'page');
    await expect(page.getByTestId('page-select-1')).toHaveAttribute('aria-selected', 'true');
    await page.waitForTimeout(450);
    await openEditTab(page, 'layers');
    const names = await page.locator('[data-testid="layer-row"]').evaluateAll((rows) => rows.map((r) => r.getAttribute('data-layer-name') || ''));
    expect(names).toEqual(expect.arrayContaining(['목차 제목', '항목 1 제목', '항목 4 제목']));
    await expect(page.locator('[data-testid="layer-row"]').first()).toBeVisible();
    await saveShot(page, 'u17-presentation-slide-2-1440x900.png');

    await waitSaved(page);
    const doc = await activeProject(page, 'KŌRI 브랜드 제안서');
    expect(doc).toBeTruthy();
    expect(doc.pages).toHaveLength(5);
    expect(doc.pages.map((p: any) => p.name)).toEqual(['표지', '목차', '시장과 인사이트', '캠페인 전략', '실행 로드맵']);
    for (const [i, pg] of doc.pages.entries()) {
      expect(pg.artboard).toMatchObject({ width: 1600, height: 900 });
      expect(pg.layers.length, `slide ${i + 1}`).toBeGreaterThanOrEqual(6);
      const texts = pg.layers.filter((l: any) => l.type === 'text');
      expect(texts.length, `slide ${i + 1} editable text layers`).toBeGreaterThanOrEqual(4);
      expect(pg.layers.some((l: any) => l.type === 'shape'), `slide ${i + 1} shapes`).toBe(true);
      // no page is a single flattened bitmap
      expect(pg.layers.filter((l: any) => l.type === 'image').length, `slide ${i + 1}`).toBeLessThanOrEqual(3);
    }
    // shared deck still contains editable data shapes on the insight slide (bar chart)
    const bars = doc.pages[2].layers.filter((l: any) => l.type === 'shape' && /막대$/.test(l.name || ''));
    expect(bars).toHaveLength(4);
    expect(doc.pages[2].layers.filter((l: any) => l.type === 'text').map((l: any) => l.text)).toEqual(
      expect.arrayContaining(['38%', '2.4배', '1,200명']),
    );
  });

  test('reusable asset library: 364 assets (REV07 photos + charts), Korean search + category filter, insert on canvas as editable image layer, replace selected layer', async ({ page }) => {
    const tracker = trackPage(page);
    await openExample(page, 'aurora-poster');
    await openEditTab(page, 'layers');
    const before = await page.locator('[data-testid="layer-row"]').count();

    await openEditTab(page, 'assets');
    await expect(page.getByTestId('assets-panel')).toBeVisible();
    // default uploaded-assets tab still works alongside the bundled library tab
    await expect(page.getByTestId('assets-tab-mine')).toHaveAttribute('aria-selected', 'true');
    await page.getByTestId('assets-tab-library').click();
    await expect(page.getByTestId('library-count')).toContainText('364');
    await expect(page.locator('[data-testid="library-card"]').first()).toBeVisible();

    await page.getByTestId('library-search').fill('라떼');
    await expect(page.locator('[data-testid="library-card"][data-library-key="art-brew"]')).toBeVisible();
    await page.getByTestId('library-cat-photo').click();
    await expect(page.locator('[data-testid="library-card"]')).toHaveCount(1);
    await expect(page.locator('[data-testid="library-card"][data-library-key="art-brew"]')).toBeVisible();
    await page.waitForTimeout(400);
    await saveShot(page, 'u17-asset-library-1440x900.png');

    // insert → native image layer named after the asset, bundled jpg saved to IndexedDB
    await page.locator('[data-testid="library-card"][data-library-key="art-brew"] [data-testid="library-add-canvas"]').click();
    await expect(page.getByTestId('toast')).toContainText('커피 카페');
    // insertion selects the new layer and switches the drawer to its props tab
    await expect(page.getByTestId('tab-props')).toHaveAttribute('aria-selected', 'true');
    await openEditTab(page, 'layers');
    await expect(page.locator('[data-testid="layer-row"]')).toHaveCount(before + 1);
    await waitSaved(page);
    let doc = await activeProject(page, 'AURORA 퍼퓸 포스터');
    const added = doc.layers.find((l: any) => l.name === '커피 카페');
    expect(added, 'inserted library image layer').toBeTruthy();
    expect(added.type).toBe('image');
    expect(added.assetId).toBe('as_t01_brew');
    expect(added.crop).toEqual({ x: 0, y: 0, w: 1, h: 1 });
    const brewAsset = await readIdbAsset(page, 'as_t01_brew');
    expect(brewAsset?.width).toBe(1080);
    expect(brewAsset?.dataUrlPrefix).toMatch(/^data:image\/(jpeg|png|webp);base64,/);

    // replace the selected image layer with a transparent icon asset
    await selectLayerByName(page, '배경 아트');
    await openEditTab(page, 'assets');
    await page.getByTestId('assets-tab-library').click();
    await page.getByTestId('library-search').fill('커피');
    await page.getByTestId('library-cat-icon').click();
    const iconCard = page.locator('[data-testid="library-card"][data-library-key="ic-coffee"]');
    await expect(iconCard).toBeVisible();
    await iconCard.getByTestId('library-apply-selected').click();
    await expect(page.getByTestId('toast')).toContainText('적용했어요');
    await waitSaved(page);
    doc = await activeProject(page, 'AURORA 퍼퓸 포스터');
    const replaced = doc.layers.find((l: any) => l.name === '배경 아트');
    expect(replaced.assetId).toBe('lib_ic_coffee');
    expect(replaced.crop).toEqual({ x: 0, y: 0, w: 1, h: 1 });
    const iconAsset = await readIdbAsset(page, 'lib_ic_coffee');
    expect(iconAsset?.width).toBe(800);
    expect(iconAsset?.dataUrlPrefix).toMatch(/^data:image\/png;base64,/);

    expect(tracker.consoleErrors).toEqual([]);
    expect(tracker.pageErrors).toEqual([]);
  });

  test('mobile studio: 228px edit sheet re-fits and re-centers the canvas above the sheet — 0px artwork overlap (compact + expanded)', async ({ page }) => {
    trackPage(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await openExample(page, 'aurora-poster');

    await page.getByTestId('edit-toggle').click();
    const drawer = page.getByTestId('edit-drawer');
    await expect(drawer).toBeVisible();
    await page.waitForTimeout(650);

    const measure = async () =>
      page.evaluate(() => {
        const d = document.querySelector('[data-testid="edit-drawer"]')!.getBoundingClientRect();
        const c = document.querySelector('[data-testid="canvas-host"]')!.getBoundingClientRect();
        return {
          drawerTop: Math.round(d.top),
          drawerH: Math.round(d.height),
          canvasTop: Math.round(c.top),
          canvasBottom: Math.round(c.bottom),
          canvasH: Math.round(c.height),
          overlap: Math.max(0, Math.round(c.bottom - d.top)),
        };
      });

    const compact = await measure();
    expect(compact.drawerH).toBeGreaterThanOrEqual(190);
    expect(compact.drawerH).toBeLessThanOrEqual(260);
    expect(compact.overlap, 'no artwork px is covered by the compact sheet').toBe(0);
    expect(compact.canvasBottom).toBeLessThanOrEqual(compact.drawerTop);
    expect(compact.canvasH).toBeGreaterThanOrEqual(300);
    expect(compact.canvasTop).toBeGreaterThan(48);
    await saveShot(page, 'u17-mobile-studio-sheet-390x844.png');

    // expanded sheet → canvas re-fits again above the taller sheet
    await page.getByTestId('edit-drawer-handle').click();
    await page.waitForTimeout(700);
    const expanded = await measure();
    expect(expanded.drawerH).toBeGreaterThanOrEqual(400);
    expect(expanded.overlap, 'no artwork px is covered by the expanded sheet').toBe(0);
    expect(expanded.canvasBottom).toBeLessThanOrEqual(expanded.drawerTop);
    expect(expanded.canvasH).toBeGreaterThanOrEqual(140);

    // collapse → back to compact clearance
    await page.getByTestId('edit-drawer-handle').click();
    await page.waitForTimeout(700);
    const collapsed = await measure();
    expect(collapsed.drawerH).toBeLessThanOrEqual(260);
    expect(collapsed.overlap).toBe(0);
  });

  test('AURORA poster: REV07 removes the boxy scrim over the bottle — subtitle sits in open negative space with WCAG-verified contrast against the real artwork pixels', async ({ page }) => {
    trackPage(page);
    await openExample(page, 'aurora-poster');
    await waitSaved(page);
    const doc = await activeProject(page, 'AURORA 퍼퓸 포스터');
    const sub = doc.layers.find((l: any) => l.type === 'text' && l.text === '겨울의 첫 빛을 담은');
    const subType = doc.layers.find((l: any) => l.type === 'text' && l.text === '오 드 퍼퓸');
    expect(sub, 'editable subtitle layer stays text').toBeTruthy();
    expect(subType, 'editable type line stays text').toBeTruthy();
    expect(doc.layers.find((l: any) => l.type === 'image')).toBeTruthy(); // background art still underneath as its own layer
    // the REV06 dark rounded rectangle is gone — no boxy scrim covers the hero bottle
    expect(doc.layers.some((l: any) => l.type === 'shape' && l.name === '부제 스크림')).toBe(false);
    // no large opaque panel sits behind the subtitle (the thin gold rule is a 64×4 line, not a scrim)
    expect(doc.layers.some((l: any) => l.type === 'shape' && l.opacity >= 0.5 && l.width > 80 && l.height > 20 && l.x < 520 && l.y > 500 && l.y < 760)).toBe(false);
    expect(sub.color).toBe('#FFF8EE');
    expect(sub.fontWeight).toBeGreaterThanOrEqual(600);
    expect(subType.color).toBe('#FFF3E2');
    expect(subType.fontWeight).toBe(700);
    // the subtitle column stays left of the hero bottle (bottle edge ≈ x 505 in aurora.jpg)
    expect(sub.x + sub.width).toBeLessThanOrEqual(500);
    expect(subType.x + subType.width).toBeLessThanOrEqual(500);

    // real artwork pixels behind both text boxes → minimum WCAG contrast ratio ≥ 4.5:1 (no scrim needed)
    const art = await page.evaluate(async () => {
      const img = new Image();
      img.src = '/templates/art/aurora.jpg';
      await img.decode();
      const c = document.createElement('canvas');
      c.width = img.naturalWidth;
      c.height = img.naturalHeight;
      const ctx = c.getContext('2d')!;
      ctx.drawImage(img, 0, 0);
      const data = ctx.getImageData(0, 0, c.width, c.height).data;
      const rel = (r: number, g: number, b: number) => {
        const f = (v: number) => {
          const s = v / 255;
          return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
        };
        return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
      };
      const fgL = (h: string) => rel(parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16));
      const minInBox = (x: number, y: number, w: number, h: number, fg: string) => {
        const f = fgL(fg);
        let min = 99;
        for (let yy = y; yy < y + h; yy += 2) {
          for (let xx = x; xx < x + w; xx += 2) {
            const i = (yy * c.width + xx) * 4;
            const L = rel(data[i], data[i + 1], data[i + 2]);
            const ratio = (Math.max(f, L) + 0.05) / (Math.min(f, L) + 0.05);
            if (ratio < min) min = ratio;
          }
        }
        return min;
      };
      return {
        width: c.width,
        height: c.height,
        subMin: minInBox(84, 628, 400, 54, '#FFF8EE'),
        typeMin: minInBox(86, 688, 400, 38, '#FFF3E2'),
      };
    });
    expect(art.width).toBe(1080);
    expect(art.height).toBe(1350);
    expect(art.subMin, 'subtitle min contrast against artwork pixels').toBeGreaterThanOrEqual(4.5);
    expect(art.typeMin, 'type line min contrast against artwork pixels').toBeGreaterThanOrEqual(4.5);

    // layout review dialog from the Studio more menu
    await openMoreMenu(page);
    await page.getByTestId('open-layout-review').click();
    const dialog = page.getByTestId('layout-review-dialog');
    await expect(dialog).toBeVisible();
    await expect(page.getByTestId('layout-review-summary')).toContainText('검사했어요');
    // the subtitle is never reported as a contrast defect
    const contrastRows = page.locator('[data-testid="layout-review-issue"][data-issue-kind="contrast"]');
    await expect(contrastRows.filter({ hasText: '타입 라인' })).toHaveCount(0);
    await expect(contrastRows.filter({ hasText: '오 드 퍼퓸' })).toHaveCount(0);
    await page.waitForTimeout(300);
    await saveShot(page, 'u17-layout-review-1440x900.png');
    await page.getByTestId('layout-review-close').click();
    await expect(dialog).toBeHidden();
  });

  test('AI campaign set (mock transport): 1 text plan + 2 shared image calls → 3 editable pages reusing 2 assets (was 15 calls before REV06)', async ({ page }) => {
    const tracker = trackPage(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    const mock = await installGeminiMock(page);
    await openExample(page, 'morning-brew-sns');
    await setApiKey(page, FAKE_KEY);
    await openHeaderDialog(page, 'open-campaign');
    const campaign = page.getByTestId('campaign-dialog');
    await expect(campaign).toBeVisible();
    await expect(page.getByTestId('campaign-mode-note')).toContainText('공용 비주얼');
    await page.getByTestId('campaign-brand').fill('AURA');
    await page.getByTestId('campaign-headline').fill('겨울의 잔향을 피우다');
    await page.getByTestId('campaign-sub').fill('오렌지 블로섬 · 시더우드 · 앰버');
    await page.getByTestId('campaign-cta').fill('지금 만나보기');
    await page.getByTestId('campaign-create-ai').click();

    await expect(page.getByTestId('toast')).toContainText('공용 비주얼 2개 재사용', { timeout: 30000 });
    await expect(page.locator('.doc-name')).toHaveValue(/AURA 캠페인 세트/);
    await expect(page.locator('.page-chip')).toHaveCount(3, { timeout: 15000 });
    await page.waitForTimeout(500);
    await waitSaved(page);

    // measured calls through the real engine (mock transport counts actual requests)
    expect(mock.textRequests).toHaveLength(1);
    expect(mock.imageRequests).toHaveLength(2);
    expect(mock.allRequests).toHaveLength(3);
    expect(mock.textRequests[0].user).toContain('ratio="1:1"');
    expect(mock.textRequests[0].user).toContain('ratio="4:5"');
    expect(mock.textRequests[0].user).toContain('ratio="16:9"');
    const imgPrompts = mock.imageRequests.map((r) => r.prompt).join(' | ');
    expect(imgPrompts).toContain('deep plum silk backdrop');
    expect(imgPrompts).toContain('luxury glass perfume bottle');

    const doc = await activeProject(page, 'AURA 캠페인 세트');
    expect(doc).toBeTruthy();
    expect(doc.pages).toHaveLength(3);
    expect(doc.pages.map((p: any) => [p.artboard.width, p.artboard.height])).toEqual([
      [1080, 1080],
      [1080, 1350],
      [1600, 900],
    ]);
    const usedAssets = new Set<string>();
    const cropSignatures = new Set<string>();
    for (const pg of doc.pages) {
      const images = pg.layers.filter((l: any) => l.type === 'image');
      expect(images).toHaveLength(2);
      images.forEach((i: any) => usedAssets.add(i.assetId));
      cropSignatures.add(JSON.stringify(images.map((i: any) => i.crop)));
      expect(pg.layers.filter((l: any) => l.type === 'text').length).toBeGreaterThanOrEqual(4);
      expect(pg.layers.filter((l: any) => l.type === 'shape').length).toBeGreaterThanOrEqual(2);
    }
    expect(usedAssets.size, 'two shared generated visuals reused by all 3 pages').toBe(2);
    expect(cropSignatures.size, 'same assets are re-framed per ratio, not duplicated').toBe(3);

    await page.getByTestId('page-select-1').click();
    await page.waitForTimeout(400);
    await saveShot(page, 'u17-campaign-ai-shared-assets-1440x900.png');
    await page.getByTestId('page-select-2').click();
    await page.waitForTimeout(400);
    await saveShot(page, 'u17-campaign-ai-wide-page-1440x900.png');

    expect(tracker.externalRequests.filter((u) => !u.includes('generativelanguage.googleapis.com'))).toEqual([]);
    expect(tracker.pageErrors).toEqual([]);
    expect(tracker.consoleErrors).toEqual([]);
  });
});
