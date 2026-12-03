import { test, expect, TEST_USERS, loginAs } from './fixtures';

test.describe('Theme Color & Background Customization', () => {
  test.beforeEach(async ({ page }) => {
    await loginAs(page, TEST_USERS.superAdmin.email);
  });

  test('should switch preset theme color, support custom hex color, persist across reload, and reset', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    const themeBtn = page.getByRole('button', { name: 'Theme color' });
    await expect(themeBtn).toBeVisible();
    await themeBtn.click();

    const dialog = page.getByRole('dialog', { name: 'Theme color selector' });
    await expect(dialog).toBeVisible();

    // Select Emerald Teal accent preset
    await dialog.getByRole('button', { name: 'Emerald Teal' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-crm-theme', 'emerald-teal');
    await expect(page.locator('html')).toHaveAttribute('data-crm-theme-customized', 'true');

    const emeraldPrimary = await page.evaluate(() =>
      window.getComputedStyle(document.documentElement).getPropertyValue('--crm-primary').trim()
    );
    expect(emeraldPrimary).toBe('#059669');

    // Set a custom accent hex color
    const hexInput = dialog.getByLabel('Custom theme hex code');
    await hexInput.fill('#8b5cf6');
    await expect(page.locator('html')).toHaveAttribute('data-crm-theme', '#8b5cf6');

    // Verify persistence across full page reload
    await page.reload();
    await page.waitForLoadState('networkidle');
    await expect(page.locator('html')).toHaveAttribute('data-crm-theme', '#8b5cf6');
    const persistedPrimary = await page.evaluate(() =>
      window.getComputedStyle(document.documentElement).getPropertyValue('--crm-primary').trim()
    );
    expect(persistedPrimary).toBe('#8b5cf6');

    // Reset back to Royal Blue default
    await page.getByRole('button', { name: 'Theme color' }).click();
    await page.getByRole('button', { name: 'Reset' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-crm-theme', 'royal-blue');
    await expect(page.locator('html')).toHaveAttribute('data-crm-theme-customized', 'false');
  });

  test('should switch CRM background color presets, Midnight Dark mode, and custom background hex', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    const themeBtn = page.getByRole('button', { name: 'Theme color' });
    await themeBtn.click();

    const dialog = page.getByRole('dialog', { name: 'Theme color selector' });
    await expect(dialog).toBeVisible();

    // Switch to Cool Sky background preset
    await dialog.getByRole('button', { name: /Cool Sky/i }).click();
    await expect(page.locator('html')).toHaveAttribute('data-crm-bg', 'cool-sky');
    await expect(page.locator('html')).toHaveAttribute('data-crm-bg-customized', 'true');
    await expect(page.locator('html')).toHaveAttribute('data-crm-bg-dark', 'false');
    await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(239, 246, 255)');

    // Switch to Midnight Dark mode
    await dialog.getByRole('button', { name: /Midnight Dark/i }).click();
    await expect(page.locator('html')).toHaveAttribute('data-crm-bg', 'midnight-dark');
    await expect(page.locator('html')).toHaveAttribute('data-crm-bg-dark', 'true');
    await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(15, 23, 42)');

    // Enter custom background color and verify persistence on reload
    const bgHexInput = dialog.getByLabel('Custom background hex code');
    await bgHexInput.fill('#fef3c7');
    await expect(page.locator('html')).toHaveAttribute('data-crm-bg', '#fef3c7');
    await expect(page.locator('html')).toHaveAttribute('data-crm-bg-dark', 'false');

    await page.reload();
    await page.waitForLoadState('networkidle');
    await expect(page.locator('html')).toHaveAttribute('data-crm-bg', '#fef3c7');

    // Reset back to Default Slate
    await page.getByRole('button', { name: 'Theme color' }).click();
    await page.getByRole('button', { name: 'Reset' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-crm-bg', 'default-slate');
    await expect(page.locator('html')).toHaveAttribute('data-crm-bg-customized', 'false');
    await expect(page.locator('html')).toHaveAttribute('data-crm-bg-dark', 'false');
  });
});
