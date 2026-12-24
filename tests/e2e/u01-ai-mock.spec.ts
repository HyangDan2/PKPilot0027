import { expect, test } from '@playwright/test';
import {
  canvasBox,
  layerNames,
  openApp,
  openTab,
  selectLayerByName,
  trackPage,
  waitSaved,
} from './helpers';

test.describe('U01 — Mock AI 초안 생성 (1:1 · 16:9 · 4:5)', () => {
  test('Mock draft generation for three ratios yields editable layers and is labelled Mock', async ({ page }) => {
    const tracker = trackPage(page);
    await openApp(page);

    const cases = [
      { ratio: '1:1', preset: null, w: 1080, h: 1080, name: 'SNS 게시물 1:1' },
      { ratio: '16:9', preset: 'wide', w: 1600, h: 900, name: '배너 16:9' },
      { ratio: '4:5', preset: 'portrait', w: 1080, h: 1350, name: '표지 4:5' },
    ] as const;

    for (const item of cases) {
      if (item.preset) {
        await page.getByTestId(`preset-${item.preset}`).click();
        await expect(page.getByTestId('doc-name')).toHaveValue(item.name, { timeout: 15000 });
        await page.waitForTimeout(600);
      }

      const host = page.getByTestId('canvas-host');
      await expect(host).toHaveAttribute('data-artboard-width', String(item.w));
      await expect(host).toHaveAttribute('data-artboard-height', String(item.h));
      const box = await canvasBox(page);
      expect(Math.abs(box.width / box.height - item.w / item.h)).toBeLessThan(0.01);

      await openTab(page, 'ai');
      await expect(page.getByTestId('ai-mode-badge')).toContainText('Mock');
      await expect(page.getByTestId('ai-mode-badge')).toContainText('개발/테스트 전용');
      await page.getByTestId('ai-purpose').fill(item.name);
      await page.getByTestId('ai-prompt').fill(`${item.ratio} 신제품 출시 SNS 게시물을 감각적으로 만들어줘`);
      await page.getByTestId('ai-generate').click();

      const dialog = page.getByTestId('ai-preview-dialog');
      await expect(dialog).toBeVisible({ timeout: 20000 });
      await expect(dialog.getByTestId('preview-mode-badge')).toContainText('Mock');

      const img = dialog.getByTestId('ai-preview-image');
      await expect(img).toBeVisible();
      const natural = await img.evaluate((el) => {
        const image = el as HTMLImageElement;
        return { w: image.naturalWidth, h: image.naturalHeight };
      });
      expect(natural.w).toBeGreaterThan(100);
      expect(natural.h).toBeGreaterThan(100);
      // preview aspect matches the artboard (no distortion)
      expect(Math.abs(natural.w / natural.h - item.w / item.h)).toBeLessThan(0.03);

      const layerItems = dialog.locator('.preview-layers li');
      expect(await layerItems.count()).toBeGreaterThanOrEqual(5);
      const previewText = await dialog.locator('.preview-layers').innerText();
      expect(previewText).toContain('이미지 슬롯');
      expect(previewText).toMatch(/제목/);

      await dialog.getByTestId('preview-apply').click();
      await expect(dialog).toBeHidden();
      await expect(page.getByTestId('toast')).toContainText('적용');

      const names = await layerNames(page);
      expect(names.length).toBeGreaterThanOrEqual(5);
      expect(names).toContain('제목');
      expect(names.some((n) => n.includes('이미지 슬롯'))).toBe(true);
      expect(names.some((n) => n.includes('도형') || n.includes('원') || n.includes('사각형') || n.includes('CTA'))).toBe(true);

      // The draft is a real editable layer, not a flat image.
      await selectLayerByName(page, '제목');
      await openTab(page, 'props');
      const textValue = await page.getByTestId('text-content').inputValue();
      expect(textValue.length).toBeGreaterThan(0);
      await page.getByTestId('text-content').fill(`${item.ratio} 수정된 제목`);
      await expect(page.getByTestId('text-content')).toHaveValue(`${item.ratio} 수정된 제목`);
      await page.getByTestId('font-size').fill('64');
      await page.getByTestId('font-size').blur();

      await openTab(page, 'ai');
      await expect(page.getByTestId('ai-last-run')).toContainText('Mock');

      // Mock generation never touches the network.
      expect(tracker.externalRequests).toEqual([]);
    }

    await waitSaved(page);
    expect(tracker.consoleErrors).toEqual([]);
    expect(tracker.pageErrors).toEqual([]);
  });
});
