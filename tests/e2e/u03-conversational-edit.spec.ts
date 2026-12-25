import { expect, test, type Page } from '@playwright/test';
import { installGeminiMock } from './geminiMock';
import {
  FIXTURE_DIR,
  layerNames,
  openEditTab,
  openHome,
  readIdbAsset,
  readIdbProjects,
  saveShot,
  selectLayerByName,
  setApiKey,
  trackPage,
  waitSaved,
} from './helpers';
import path from 'node:path';

const FAKE_KEY = ['AIza', 'E2E', 'MOCK', 'TRANSPORT', 'KEY'].join('_');

async function currentDoc(page: Page): Promise<any> {
  const name = await page.locator('.doc-name').inputValue();
  const projects = await readIdbProjects(page);
  const rec = projects.find((p) => p.name === name) ?? projects[0];
  return rec.doc;
}

async function settleSave(page: Page): Promise<void> {
  await page.waitForTimeout(650);
  await waitSaved(page).catch(() => undefined);
  await page.waitForTimeout(150);
}

async function generatePosterAndPick(page: Page) {
  await openHome(page);
  await setApiKey(page, FAKE_KEY);
  await page.getByTestId('ratio-portrait').click();
  await page.getByTestId('home-input').fill('겨울 향수 신제품 포스터를 우아하게 만들어줘');
  await page.getByTestId('home-send').click();
  const cards = page.getByTestId('draft-card');
  await expect(cards.first()).toBeVisible({ timeout: 45000 });
  await cards.first().getByTestId('draft-apply').click();
  await expect(page.getByTestId('studio')).toBeVisible();
  await expect(page.locator('[data-testid="canvas-host"] .canvas-container')).toBeVisible({ timeout: 25000 });
  await page.waitForTimeout(700);
}

async function sendChat(page: Page, text: string): Promise<void> {
  const before = await page.locator('[data-testid="chat-panel"] [data-testid="chat-message"][data-role="assistant"]').count();
  await page.getByTestId('chat-input').fill(text);
  await page.getByTestId('chat-send').click();
  await expect(
    page.locator('[data-testid="chat-panel"] [data-testid="chat-message"][data-role="assistant"]'),
  ).toHaveCount(before + 1, { timeout: 45000 });
  // wait for the pending assistant bubble to be replaced by the real reply
  await expect(page.locator('[data-testid="chat-panel"] [data-testid="chat-message"][data-kind="pending"]')).toHaveCount(0, {
    timeout: 45000,
  });
  await settleSave(page);
}

test.describe('U03 — conversational edit → manual edit → conversational edit → regenerate → undo', () => {
  test('minimal diffs preserve untouched layers and manual edits; regenerate keeps everything else', async ({ page }) => {
    test.setTimeout(240_000);
    const tracker = trackPage(page);
    const mock = await installGeminiMock(page);
    await generatePosterAndPick(page);

    const doc0 = await currentDoc(page);
    const layers0: any[] = doc0.layers;
    const ids0 = layers0.map((l) => l.id);
    const title0 = layers0.find((l) => l.name === '제목');
    const sub0 = layers0.find((l) => l.name === '부제');
    const image0 = layers0.find((l) => l.type === 'image');
    expect(title0.text).toBe('AURORA');
    expect(doc0.artboard).toEqual({ width: 1080, height: 1350, background: '#140D24' });

    // ---------- 1) conversational edit: title only ----------
    await sendChat(page, "제목을 '겨울 한정판'으로 바꿔줘");
    await expect(page.locator('[data-testid="chat-panel"] [data-testid="chat-message"][data-role="assistant"]').last()).toContainText('바꿨어요');
    const doc1 = await currentDoc(page);
    expect(doc1.layers.find((l: any) => l.name === '제목').text).toBe('겨울 한정판');
    expect(doc1.layers.find((l: any) => l.name === '제목').fontSize).toBe(title0.fontSize);
    // every other layer and the artboard stayed identical
    for (const layer of doc1.layers) {
      if (layer.id === title0.id) continue;
      expect(layer).toEqual(layers0.find((l) => l.id === layer.id));
    }
    expect(doc1.layers.map((l: any) => l.id)).toEqual(ids0);
    expect(doc1.artboard).toEqual(doc0.artboard);

    // ---------- 2) manual layer edit (optional edit panel) ----------
    await page.getByTestId('edit-toggle').click();
    await expect(page.getByTestId('edit-drawer')).toBeVisible();
    await selectLayerByName(page, '제목');
    await openEditTab(page, 'props');
    await page.getByTestId('font-size').fill('64');
    await page.getByTestId('font-size').blur();
    await page.getByTestId('text-color-hex').fill('#FFD166');
    await page.getByTestId('text-color-hex').blur();
    await settleSave(page);
    const doc2 = await currentDoc(page);
    const titleManual = doc2.layers.find((l: any) => l.id === title0.id);
    expect(titleManual).toMatchObject({ text: '겨울 한정판', fontSize: 64, color: '#FFD166' });
    await saveShot(page, 'u03-manual-edit-1440x900.png');

    // ---------- 3) conversational edit again: background only ----------
    await sendChat(page, '배경을 밝게 바꿔줘');
    const doc3 = await currentDoc(page);
    expect(doc3.artboard.background).toBe('#FFFFFF');
    expect(doc3.artboard.width).toBe(1080);
    expect(doc3.artboard.height).toBe(1350);
    // the manual edit survived the conversational change
    expect(doc3.layers.find((l: any) => l.id === title0.id)).toEqual(titleManual);
    // all other layers unchanged too
    for (const layer of doc3.layers) {
      if (layer.id === title0.id) continue;
      expect(layer).toEqual(doc2.layers.find((l: any) => l.id === layer.id));
    }
    expect(doc3.layers.map((l: any) => l.id)).toEqual(ids0);

    // ---------- 4) selection-scoped conversational color edit ----------
    await selectLayerByName(page, '부제');
    await sendChat(page, '선택한 글자 색을 바꿔줘');
    const doc4 = await currentDoc(page);
    expect(doc4.layers.find((l: any) => l.id === sub0.id)).toMatchObject({ color: '#FF3366' });
    expect(doc4.layers.find((l: any) => l.id === title0.id)).toEqual(titleManual);
    expect(doc4.layers.map((l: any) => l.id)).toEqual(ids0);

    // ---------- 5) Undo / Redo ----------
    await page.getByTestId('undo').click();
    await settleSave(page);
    const undone = await currentDoc(page);
    expect(undone.layers.find((l: any) => l.id === sub0.id).color).toBe(sub0.color);
    expect(undone.layers.find((l: any) => l.id === title0.id)).toEqual(titleManual);
    await page.getByTestId('redo').click();
    await settleSave(page);
    const redone = await currentDoc(page);
    expect(redone.layers.find((l: any) => l.id === sub0.id).color).toBe('#FF3366');

    // ---------- 6) conversational image regeneration ----------
    mock.queuedEdits.push({
      direction: '배경 사진을 황금빛 분위기로 다시 그렸어요.',
      scope: 'patch',
      operations: [{ op: 'regenerate_image', id: image0.id, prompt: 'glass perfume bottle at golden hour, warm amber light, plum silk' }],
    });
    await sendChat(page, '사진 분위기를 바꿔줘');
    const doc6 = await currentDoc(page);
    const imageNow = doc6.layers.find((l: any) => l.id === image0.id);
    expect(imageNow.type).toBe('image');
    expect(imageNow.assetId).toBeTruthy();
    expect(imageNow.assetId).not.toBe(image0.assetId);
    const newAsset = await readIdbAsset(page, imageNow.assetId);
    expect(newAsset!.dataUrlPrefix).toMatch(/^data:image\/(jpeg|png);base64,/);
    // original asset is preserved in the local store
    expect(await readIdbAsset(page, image0.assetId)).not.toBeNull();
    // all manual edits and other layers survived the image regeneration
    expect(doc6.layers.find((l: any) => l.id === title0.id)).toEqual(titleManual);
    expect(doc6.layers.find((l: any) => l.id === sub0.id)).toMatchObject({ color: '#FF3366', text: sub0.text });
    expect(doc6.layers.map((l: any) => l.id)).toEqual(ids0);
    expect(doc6.artboard).toEqual(doc4.artboard);

    // the image model call received the regeneration prompt + official image config
    const lastImageReq = mock.imageRequests[mock.imageRequests.length - 1];
    expect(lastImageReq.prompt).toContain('golden hour');
    expect(lastImageReq.body.generationConfig.responseModalities).toEqual(['TEXT', 'IMAGE']);
    // the edit call sent the full current document (ids + manual edits) to the text model
    const lastTextReq = mock.textRequests[mock.textRequests.length - 1];
    expect(lastTextReq.user).toContain('사진 분위기를 바꿔줘');
    expect(lastTextReq.user).toContain(title0.id);
    expect(lastTextReq.user).toContain('겨울 한정판');

    await saveShot(page, 'u03-after-edits-1440x900.png');

    expect(tracker.externalRequests.filter((u) => !u.startsWith('https://generativelanguage.googleapis.com'))).toEqual([]);
    expect(tracker.pageErrors).toEqual([]);
    expect(tracker.consoleErrors).toEqual([]);
  });

  test('full regeneration shows new draft cards, applies as one undoable step, and reference attachment swaps the image layer', async ({ page }) => {
    test.setTimeout(240_000);
    const tracker = trackPage(page);
    const mock = await installGeminiMock(page);
    await generatePosterAndPick(page);
    const doc0 = await currentDoc(page);
    const image0 = doc0.layers.find((l: any) => l.type === 'image');

    // ---------- full-scope edit (start over) returns draft cards, does not touch the doc ----------
    mock.queuedEdits.push({
      direction: '완전히 새로운 방향으로 다시 만들었어요.',
      scope: 'full',
      drafts: [
        {
          label: '네온 리프레시',
          background: '#0B1020',
          layers: [
            { type: 'image', name: '배경 아트', x: 0, y: 0, width: 1080, height: 1350, source: 'generate', style: 'photo', prompt: 'coffee cup neon night, vivid violet and cyan light' },
            { type: 'text', name: '제목', text: 'FRESH START', x: 84, y: 160, width: 860, height: 160, fontSize: 118, fontWeight: 800, color: '#FFFFFF', fontFamily: 'Arial' },
            { type: 'shape', shape: 'rect', name: 'CTA 버튼', x: 84, y: 1120, width: 320, height: 92, fill: '#34D399', cornerRadius: 46 },
            { type: 'text', name: 'CTA 문구', text: '지금 시작하기', x: 84, y: 1148, width: 320, height: 42, fontSize: 30, fontWeight: 700, color: '#06231A', textAlign: 'center' },
          ],
        },
      ],
    });
    await sendChat(page, '처음부터 완전히 새로 만들어줘');
    const chatCards = page.locator('[data-testid="chat-panel"] [data-testid="draft-card"]');
    await expect(chatCards).toHaveCount(3, { timeout: 45000 }); // 2 cards from the home session (1 applied) + the new draft
    // before picking, the current document is unchanged
    const docBeforePick = await currentDoc(page);
    expect(docBeforePick.layers.find((l: any) => l.name === '제목').text).toBe('AURORA');
    await expect(chatCards.last()).toContainText('네온 리프레시');
    await saveShot(page, 'u03-full-regeneration-drafts-1440x900.png');

    await chatCards.last().getByTestId('draft-apply').click();
    await settleSave(page);
    const doc1 = await currentDoc(page);
    expect(doc1.artboard.background).toBe('#0B1020');
    expect(doc1.layers.some((l: any) => l.type === 'text' && l.text === 'FRESH START')).toBe(true);
    expect(doc1.layers.find((l: any) => l.type === 'image').assetId).toBeTruthy();
    expect(doc1.layers.some((l: any) => l.type === 'text' && l.text === 'AURORA')).toBe(false);

    // one undo restores the previous design completely
    await page.getByTestId('undo').click();
    await settleSave(page);
    const undone = await currentDoc(page);
    expect(undone.layers).toEqual(doc0.layers);
    expect(undone.artboard).toEqual(doc0.artboard);

    // ---------- chat reference attachment → use_reference_image ----------
    mock.queuedEdits.push({
      direction: '첨부한 사진으로 이미지를 바꿨어요.',
      scope: 'patch',
      operations: [{ op: 'use_reference_image', id: image0.id }],
    });
    await page.getByTestId('chat-attach-input').setInputFiles(path.join(FIXTURE_DIR, 'photo-240x120.png'));
    await expect(page.getByTestId('chat-attachment')).toContainText('photo-240x120.png');
    await sendChat(page, '첨부한 사진으로 바꿔줘');
    const doc2 = await currentDoc(page);
    const imageNow = doc2.layers.find((l: any) => l.id === image0.id);
    expect(imageNow.type).toBe('image');
    const assets: any[] = await page.evaluate(async () => {
      const db: IDBDatabase = await new Promise((resolve, reject) => {
        const req = indexedDB.open('hd2-design-studio', 1);
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      });
      const rows: any[] = await new Promise((resolve, reject) => {
        const tx = db.transaction('assets', 'readonly');
        const req = tx.objectStore('assets').getAll();
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      });
      db.close();
      return rows.map((r) => ({ id: r.id, name: r.name }));
    });
    const refAsset = assets.find((a) => a.name === 'photo-240x120.png');
    expect(refAsset).toBeTruthy();
    expect(imageNow.assetId).toBe(refAsset!.id);
    // the attached reference image was sent inline with the edit request
    const lastReq = mock.textRequests[mock.textRequests.length - 1];
    expect(lastReq.user).toContain('참고 이미지: 첨부됨');
    expect(lastReq.body.contents[0].parts.some((p: any) => p.inlineData?.mimeType === 'image/png')).toBe(true);
    // text layers and ids are untouched
    expect(doc2.layers.map((l: any) => l.id)).toEqual(doc0.layers.map((l: any) => l.id));

    expect(tracker.pageErrors).toEqual([]);
    expect(tracker.consoleErrors).toEqual([]);
  });
});
