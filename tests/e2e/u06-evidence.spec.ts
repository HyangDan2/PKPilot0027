import { expect, test } from '@playwright/test';
import { downloadTo, openApp, openTab, saveShot, trackPage } from './helpers';

test.describe('U06 evidence — AI 미리보기·내보내기·브랜드 패널 화면', () => {
  test('desktop evidence screenshots', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'desktop', 'desktop only');
    const tracker = trackPage(page);
    await openApp(page);

    // Brand panel
    await openTab(page, 'brand');
    await page.waitForTimeout(300);
    await saveShot(page, 'u06-desktop-brand-1440x900.png');

    // AI Mock preview modal
    await openTab(page, 'ai');
    await page.getByTestId('ai-purpose').fill('SNS 게시물');
    await page.getByTestId('ai-prompt').fill('봄 시즌 신제품 출시 SNS 게시물을 감각적으로 만들어줘');
    await page.getByTestId('ai-generate').click();
    const dialog = page.getByTestId('ai-preview-dialog');
    await expect(dialog).toBeVisible({ timeout: 20000 });
    await page.waitForTimeout(400);
    await saveShot(page, 'u06-desktop-ai-preview-1440x900.png');
    await dialog.getByTestId('preview-cancel').click();

    // Export dialog with a real PNG export result
    await page.getByTestId('open-export').click();
    const exportDialog = page.getByTestId('export-dialog');
    await expect(exportDialog).toBeVisible();
    await downloadTo(page, () => exportDialog.getByTestId('export-run').click(), 'u06-evidence-2160x2160.png');
    await expect(exportDialog.getByTestId('export-result')).toContainText('2160×2160 px');
    await page.waitForTimeout(300);
    await saveShot(page, 'u06-desktop-export-dialog-1440x900.png');

    expect(tracker.externalRequests).toEqual([]);
    expect(tracker.consoleErrors).toEqual([]);
    expect(tracker.pageErrors).toEqual([]);
  });

  test('mobile evidence screenshot — AI preview on the bottom sheet', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'mobile', 'mobile only');
    await page.setViewportSize({ width: 390, height: 844 });
    await openApp(page);
    await page.getByTestId('toggle-right').tap();
    await openTab(page, 'ai');
    await page.getByTestId('ai-prompt').fill('모바일 SNS 게시물');
    await page.getByTestId('ai-generate').tap();
    const dialog = page.getByTestId('ai-preview-dialog');
    await expect(dialog).toBeVisible({ timeout: 20000 });
    await page.waitForTimeout(400);
    await saveShot(page, 'u06-mobile-portrait-ai-preview-390x844.png');
    await dialog.getByTestId('preview-cancel').tap();
  });
});
