import path from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import { deriveGenerationPlan, installGeminiMock } from './geminiMock';
import {
  FIXTURE_DIR,
  openEditTab,
  openExample,
  openHome,
  readIdbProjects,
  saveShot,
  setApiKey,
  trackPage,
  waitSaved,
  openHeaderDialog,
} from './helpers';

const FAKE_KEY = ['AIza', 'FAKE', 'TEST', 'KEY', 'R20'].join('_');

async function storedDoc(page: Page, name: string): Promise<any> {
  const rows = await readIdbProjects(page);
  const hit = rows.find((r) => r.name === name);
  if (!hit) throw new Error(`project not found: ${name}`);
  return hit.doc;
}

test.describe('U11 — R2.0 Brand Studio, AI Design Agent, ratio reconfiguration, campaign set', () => {
  test('Brand Studio: kit with role colours, fonts, logo → one-click apply (locked layers kept) → Undo → persisted', async ({ page }) => {
    const tracker = trackPage(page);
    await openExample(page, 'morning-brew-sns');
    const title = 'MORNING BREW 카페 광고';
    const before = await storedDoc(page, title);
    const titleLayer = before.layers.find((l: any) => l.name === '제목');
    const subLayer = before.layers.find((l: any) => l.name === '부제');

    // lock '제목' so the brand apply must leave it untouched
    await openEditTab(page, 'layers');
    const titleRow = page.locator('[data-testid="layer-row"][data-layer-name="제목"]');
    await titleRow.locator('.layer-main').click();
    await titleRow.getByTestId('layer-lock').click();
    await waitSaved(page);

    // create + edit the brand kit in the Brand tab
    await openEditTab(page, 'brand');
    await page.getByTestId('brand-new-name').fill('하루 스튜디오');
    await page.getByTestId('brand-create').click();
    await expect(page.getByTestId('toast')).toContainText('브랜드 키트');
    await expect(page.getByTestId('brand-name')).toHaveValue('하루 스튜디오');
    await page.getByTestId('brand-role-primary-hex').fill('#C9A227');
    await page.getByTestId('brand-role-secondary-hex').fill('#1B2635');
    await page.getByTestId('brand-role-accent-hex').fill('#F5EFE3');
    await page.getByTestId('brand-font-heading').selectOption('Noto Serif KR');
    await page.getByTestId('brand-font-body').selectOption('Gowun Batang');
    await page.getByTestId('brand-tone-notes').fill('담백하고 신뢰감 있는 말투, 여백 많은 구성');
    await page.getByTestId('brand-logo-input').setInputFiles(path.join(FIXTURE_DIR, 'logo-120x60.png'));
    await expect(page.locator('.logo-thumb')).toBeVisible();
    await page.waitForTimeout(300);
    await saveShot(page, 'u11-brand-studio-1440x900.png');
    const beforeApply = await storedDoc(page, title);
    expect(beforeApply.brandKitId).toBeTruthy();

    // apply: palette + typography + logo slot in a single undoable step
    await page.getByTestId('brand-apply').click();
    await expect(page.getByTestId('toast')).toContainText('브랜드 키트');
    await waitSaved(page);
    const applied = await storedDoc(page, title);
    expect(applied.brandKitId).toBeTruthy();
    const appliedSub = applied.layers.find((l: any) => l.id === subLayer.id);
    const appliedTitle = applied.layers.find((l: any) => l.id === titleLayer.id);
    expect(appliedSub.fontFamily).toBe('Noto Serif KR'); // headings take the brand heading face
    expect(appliedSub.color).not.toBe(subLayer.color); // palette moved
    expect(appliedTitle.fontFamily).toBe(titleLayer.fontFamily); // locked layer untouched
    expect(appliedTitle.color).toBe(titleLayer.color);
    const logo = applied.layers.find((l: any) => l.type === 'image' && l.name.includes('로고'));
    expect(logo, 'brand logo inserted').toBeTruthy();
    expect(applied.layers).toHaveLength(before.layers.length + 1);

    // one Undo restores everything
    await page.getByTestId('undo').click();
    await waitSaved(page);
    const undone = await storedDoc(page, title);
    expect(undone.layers).toHaveLength(before.layers.length);
    expect(undone.brandKitId).toBe(beforeApply.brandKitId);
    expect(undone.layers.find((l: any) => l.id === subLayer.id).fontFamily).toBe(subLayer.fontFamily);
    expect(undone.layers.find((l: any) => l.id === subLayer.id).color).toBe(subLayer.color);

    // the kit persists across a reload (local IndexedDB)
    await page.reload({ waitUntil: 'load' });
    await page.waitForSelector('[data-testid="home-screen"]', { timeout: 20000 });
    await page.locator('[data-testid="recent-card"]').first().click();
    await page.waitForSelector('[data-testid="studio"] [data-testid="canvas-host"] .canvas-container', { timeout: 25000 });
    await openEditTab(page, 'brand');
    await expect(page.getByTestId('brand-select')).toContainText('하루 스튜디오');
    expect(tracker.externalRequests).toEqual([]);
    expect(tracker.consoleErrors).toEqual([]);
    expect(tracker.pageErrors).toEqual([]);
  });

  test('AI agent without a key: honest local mode (3 catalog directions, offline palette extraction) and apply/Undo', async ({ page }) => {
    const tracker = trackPage(page);
    await openExample(page, 'garden-brunch-menu');
    const docName = (await page.locator('.doc-name').inputValue()) || 'GARDEN 브런치 메뉴';
    const before = await storedDoc(page, docName);

    await openHeaderDialog(page, 'open-agent');
    const dialog = page.getByTestId('agent-dialog');
    await expect(dialog).toBeVisible();
    await expect(page.getByTestId('agent-mode-banner')).toContainText('Gemini 키 없음');
    await expect(page.getByTestId('agent-generate-live')).toBeDisabled();

    await page.getByTestId('agent-brief').fill('브런치 카페 메뉴판');
    await page.getByTestId('agent-ratio').selectOption('portrait');
    await page.getByTestId('agent-suggest-local').click();
    await expect(page.getByTestId('agent-directions')).toBeVisible({ timeout: 20000 });
    for (let i = 0; i < 3; i += 1) {
      await expect(page.getByTestId(`agent-direction-${i}`)).toBeVisible();
      await expect(page.getByTestId(`agent-source-${i}`)).toContainText('로컬 템플릿');
    }
    await expect(page.getByTestId('agent-info')).toContainText('AI 미사용');

    // reference image: consent checkbox appears, but palette extraction is local & works without consent
    await page.getByTestId('agent-reference-input').setInputFiles(path.join(FIXTURE_DIR, 'photo-240x120.png'));
    await expect(page.getByTestId('agent-consent')).toBeVisible();
    await expect(page.getByTestId('agent-consent')).not.toBeChecked();
    await page.getByTestId('agent-extract-palette').click();
    await expect(page.getByTestId('agent-palette')).toBeVisible();
    const chips = page.locator('.agent-palette-chip');
    expect(await chips.count()).toBeGreaterThanOrEqual(3);
    await page.waitForTimeout(300);
    await saveShot(page, 'u11-agent-local-1440x900.png');
    await page.getByTestId('agent-apply-palette').click();
    await expect(page.getByTestId('toast')).toContainText('팔레트');
    await waitSaved(page);
    expect((await storedDoc(page, docName)).artboard.background).not.toBe(before.artboard.background);
    // close the dialog to reach the studio Undo, then reopen — the three directions stay listed
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('agent-dialog')).toHaveCount(0);
    await page.getByTestId('undo').click();
    await waitSaved(page);
    expect((await storedDoc(page, docName)).artboard.background).toBe(before.artboard.background);
    await openHeaderDialog(page, 'open-agent');
    await expect(page.getByTestId('agent-directions')).toBeVisible();

    // apply the first direction → replaces the active page in one Undo step
    await page.getByTestId('agent-apply-0').click();
    await expect(page.getByTestId('agent-dialog')).toHaveCount(0);
    await expect(page.getByTestId('toast')).toContainText('방향을 적용');
    await waitSaved(page);
    const applied = await storedDoc(page, docName);
    expect(applied.layers).not.toEqual(before.layers);
    expect(applied.pages).toHaveLength(1);
    await page.getByTestId('undo').click();
    await waitSaved(page);
    const undone = await storedDoc(page, docName);
    expect(undone.artboard).toEqual(before.artboard);
    expect(undone.layers.map((l: any) => l.id)).toEqual(before.layers.map((l: any) => l.id));

    // zero external requests in local mode
    expect(tracker.externalRequests).toEqual([]);
    expect(tracker.consoleErrors).toEqual([]);
    expect(tracker.pageErrors).toEqual([]);
  });

  test('AI agent BYOK (mock transport contract): reference consent gate, 3 live directions, locked-layer-preserving partial edit', async ({ page }) => {
    const tracker = trackPage(page);
    const mock = await installGeminiMock(page);
    await openHome(page);
    await setApiKey(page, FAKE_KEY);
    await page.getByTestId('template-morning-brew-sns').click();
    await page.waitForSelector('[data-testid="studio"] [data-testid="canvas-host"] .canvas-container', { timeout: 25000 });
    const docName = 'MORNING BREW 카페 광고';

    // lock '부제' so the partial edit must preserve it
    await openEditTab(page, 'layers');
    await page.locator('[data-testid="layer-row"][data-layer-name="부제"] .layer-main').click();
    await page.locator('[data-testid="layer-row"][data-layer-name="부제"]').getByTestId('layer-lock').click();
    await waitSaved(page);
    const beforePartial = await storedDoc(page, docName);
    const lockedBefore = beforePartial.layers.find((l: any) => l.name === '부제');

    await openHeaderDialog(page, 'open-agent');
    await expect(page.getByTestId('agent-mode-banner')).toContainText('BYOK Gemini 연결됨');
    await page.getByTestId('agent-brief').fill('겨울 향수 신제품 포스터를 우아하게');
    await page.getByTestId('agent-reference-input').setInputFiles(path.join(FIXTURE_DIR, 'photo-240x120.png'));
    await expect(page.getByTestId('agent-consent')).toBeVisible();

    // without consent the live call must be blocked and nothing may be sent
    await page.getByTestId('agent-generate-live').click();
    await expect(page.getByTestId('agent-error')).toContainText('동의');
    expect(mock.allRequests).toHaveLength(0);

    // with consent → 3 live directions (mock returns contract-shaped Gemini responses)
    await page.getByTestId('agent-consent').check();
    await page.getByTestId('agent-scope-full').click();
    await page.getByTestId('agent-ratio').selectOption('portrait');
    // the mock's default plan has two drafts; queue a three-direction plan to exercise the full 3-direction contract
    const three = deriveGenerationPlan('요청: 겨울 향수 신제품 포스터를 우아하게\n아트보드: 1080 × 1350 px');
    three.drafts.push({ ...three.drafts[1], label: '세 번째 방향', background: '#0F1424' });
    mock.queuedGenerations.push(three);
    const requestsBefore = mock.allRequests.length;
    await page.getByTestId('agent-generate-live').click();
    await expect(page.getByTestId('agent-directions')).toBeVisible({ timeout: 45000 });
    expect(mock.allRequests.length).toBeGreaterThan(requestsBefore);
    for (let i = 0; i < 3; i += 1) {
      await expect(page.getByTestId(`agent-direction-${i}`)).toBeVisible();
      await expect(page.getByTestId(`agent-source-${i}`)).toContainText('BYOK Gemini');
    }
    // the consented reference image actually travelled to Gemini as inline data
    const sentImage = mock.allRequests.some((r) => JSON.stringify(r.body).includes('inlineData'));
    expect(sentImage).toBe(true);
    await page.waitForTimeout(500);
    await saveShot(page, 'u11-agent-byok-directions-1440x900.png');

    await page.getByTestId('agent-apply-0').click();
    await expect(page.getByTestId('agent-dialog')).toHaveCount(0);
    await waitSaved(page);
    const afterFull = await storedDoc(page, docName);
    expect(afterFull.artboard).toEqual({ width: 1080, height: 1350, background: afterFull.artboard.background });
    expect(afterFull.layers.some((l: any) => l.name === '제목')).toBe(true);
    await page.getByTestId('undo').click();
    await waitSaved(page);
    expect((await storedDoc(page, docName)).artboard.width).toBe(1080);

    // ---------- partial scope: only the requested change, locked layers kept ----------
    await openHeaderDialog(page, 'open-agent');
    await page.getByTestId('agent-scope-partial').click();
    await page.getByTestId('agent-brief').fill("제목을 '에이전트 수정'으로 바꿔줘");
    await page.getByTestId('agent-generate-live').click();
    await expect(page.getByTestId('agent-dialog')).toHaveCount(0, { timeout: 45000 });
    await expect(page.getByTestId('toast')).toContainText('부분 수정');
    await waitSaved(page);
    const afterPartial = await storedDoc(page, docName);
    const titleLayer = afterPartial.layers.find((l: any) => l.name === '제목');
    expect(titleLayer.text).toContain('에이전트 수정');
    const lockedAfter = afterPartial.layers.find((l: any) => l.id === lockedBefore.id);
    expect(lockedAfter.text).toBe(lockedBefore.text);
    expect(lockedAfter.color).toBe(lockedBefore.color);
    expect(afterPartial.layers).toHaveLength(beforePartial.layers.length);
    // every request went only to the official Gemini endpoint
    const nonGemini = tracker.externalRequests.filter((u) => !u.startsWith('https://generativelanguage.googleapis.com/'));
    expect(nonGemini).toEqual([]);
    expect(tracker.consoleErrors).toEqual([]);
    expect(tracker.pageErrors).toEqual([]);
  });

  test('ratio reconfiguration keeps every layer editable (undoable) and the local campaign set builds a linked 3-page project', async ({ page }) => {
    const tracker = trackPage(page);
    await openExample(page, 'morning-brew-sns');
    const title = 'MORNING BREW 카페 광고';
    const before = await storedDoc(page, title);
    expect(before.artboard).toEqual({ width: 1080, height: 1080, background: before.artboard.background });

    // open the resize dialog from props (no selection)
    await page.getByTestId('edit-toggle').click();
    await page.getByTestId('tab-props').click();
    await page.getByRole('button', { name: /크기 변경/ }).click();
    const dialog = page.getByTestId('resize-dialog');
    await expect(dialog).toBeVisible();
    await expect(page.getByTestId('reconfig-section')).toBeVisible();

    // 1:1 → 16:9 (in place, keeps layers)
    await page.getByTestId('reconfig-preset-16x9').click();
    await page.getByTestId('reconfig-apply').click();
    await expect(page.getByTestId('toast')).toContainText('재구성');
    await waitSaved(page);
    const wide = await storedDoc(page, title);
    expect(wide.artboard).toEqual({ width: 1600, height: 900, background: before.artboard.background });
    expect(wide.pages[0].artboard.width).toBe(1600);
    expect(wide.layers).toHaveLength(before.layers.length);
    for (const l of wide.layers) {
      expect(l.x).toBeGreaterThanOrEqual(-0.5);
      expect(l.y).toBeGreaterThanOrEqual(-0.5);
      expect(l.x + l.width).toBeLessThanOrEqual(1600.5);
      expect(l.y + l.height).toBeLessThanOrEqual(900.5);
    }
    await expect(page.locator('[data-testid="canvas-host"]')).toHaveAttribute('data-artboard-width', '1600');
    await page.waitForTimeout(500);
    await saveShot(page, 'u11-reconfig-16x9-1440x900.png');

    // Undo restores the original 1:1 artboard with the same layers
    await page.getByTestId('undo').click();
    await waitSaved(page);
    const restored = await storedDoc(page, title);
    expect(restored.artboard).toEqual(before.artboard);
    expect(restored.layers).toEqual(before.layers);

    // 1:1 → 9:16 story (tall)
    await page.getByRole('button', { name: /크기 변경/ }).click();
    await page.getByTestId('reconfig-preset-9x16').click();
    await page.getByTestId('reconfig-apply').click();
    await waitSaved(page);
    const story = await storedDoc(page, title);
    expect(story.artboard.width).toBe(1080);
    expect(story.artboard.height).toBe(1920);
    await page.waitForTimeout(400);
    await saveShot(page, 'u11-reconfig-9x16-1440x900.png');
    await page.getByTestId('undo').click();
    await waitSaved(page);

    // ---------- LOCAL campaign set: one brief → 3 linked ratio pages in ONE project ----------
    await openHeaderDialog(page, 'open-campaign');
    const campaign = page.getByTestId('campaign-dialog');
    await expect(campaign).toBeVisible();
    await expect(page.getByTestId('campaign-mode-note')).toContainText('AI 미사용');
    await expect(page.getByTestId('campaign-create-ai')).toBeDisabled(); // no key
    await page.getByTestId('campaign-brand').fill('AURA');
    await page.getByTestId('campaign-headline').fill('겨울의 잔향을 피우다');
    await page.getByTestId('campaign-sub').fill('오렌지 블로섬 · 시더우드 · 앰버');
    await page.getByTestId('campaign-cta').fill('지금 만나보기');
    await page.waitForTimeout(200);
    await saveShot(page, 'u11-campaign-dialog-1440x900.png');
    await page.getByTestId('campaign-create-local').click();
    await expect(page.getByTestId('campaign-dialog')).toHaveCount(0);
    await expect(page.locator('[data-testid="page-chip-2"]')).toBeVisible({ timeout: 20000 });
    await expect(page.locator('.page-chip')).toHaveCount(3);
    await waitSaved(page);

    const setName = (await page.locator('.doc-name').inputValue()) || 'AURA 캠페인 세트';
    expect(setName).toContain('캠페인 세트');
    const set = await storedDoc(page, setName);
    expect(set.pages).toHaveLength(3);
    expect(set.pages.map((p: any) => [p.artboard.width, p.artboard.height])).toEqual([
      [1080, 1080],
      [1080, 1350],
      [1600, 900],
    ]);
    const allIds = new Set<string>();
    for (const p of set.pages) {
      expect(p.layers.length).toBeGreaterThanOrEqual(7);
      expect(p.layers.some((l: any) => l.type === 'text' && l.text.includes('겨울의 잔향을 피우다'))).toBe(true);
      expect(p.layers.some((l: any) => l.type === 'text' && l.text === 'AURA')).toBe(true);
      for (const l of p.layers) {
        expect(allIds.has(l.id)).toBe(false);
        allIds.add(l.id);
      }
    }
    await page.waitForTimeout(600);
    await saveShot(page, 'u11-campaign-set-studio-1440x900.png');

    // switching pages shows each ratio on the canvas
    await page.getByTestId('page-select-1').click();
    await expect(page.locator('[data-testid="canvas-host"]')).toHaveAttribute('data-artboard-height', '1350');
    await page.getByTestId('page-select-2').click();
    await expect(page.locator('[data-testid="canvas-host"]')).toHaveAttribute('data-artboard-width', '1600');
    await expect(page.locator('[data-testid="canvas-host"]')).toHaveAttribute('data-artboard-height', '900');

    expect(tracker.externalRequests).toEqual([]);
    expect(tracker.consoleErrors).toEqual([]);
    expect(tracker.pageErrors).toEqual([]);
  });
});
