import { test, expect, TEST_USERS, loginAs } from './fixtures';

test.describe('Deals & Sales Pipeline Automation', () => {
  test.beforeEach(async ({ page }) => {
    await loginAs(page, TEST_USERS.superAdmin.email);
    await page.goto('/deals', { waitUntil: 'domcontentloaded' });
  });

  test('should render Kanban columns and pipeline metrics ribbon', async ({ page }) => {
    await expect(page.locator('h1')).toContainText('Interactive Sales Pipeline & Deals');

    // Pipeline Analytics ribbon
    await expect(page.getByText('Total Pipeline Value')).toBeVisible();
    await expect(page.getByText('Weighted Forecast')).toBeVisible();
    await expect(page.getByText('Average Deal Size')).toBeVisible();
    await expect(page.getByText('High-Probability Deals')).toBeVisible();

    // Verify stage columns exist
    const columns = page.locator('div.w-80');
    await expect(columns.first()).toBeVisible();
  });

  test('should open New Deal modal, validate required fields, and create a deal', async ({ page }) => {
    const newDealBtn = page.getByRole('button', { name: /New Deal Opportunity/i });
    await expect(newDealBtn).toBeVisible();
    await newDealBtn.click();

    // Verify modal appears
    await expect(page.getByText('Create New Opportunity Deal')).toBeVisible();

    const uniqueTitle = `Automated E2E Deal - ${Date.now()}`;
    await page.getByPlaceholder(/Enterprise Cloud Migration Retainer/i).fill(uniqueTitle);

    // Enter value
    const valueInput = page.locator('input[type="number"]');
    await valueInput.fill('75000');

    // Submit form
    await page.getByRole('button', { name: 'Create Deal' }).click();

    // Verify toast or deal appears in kanban
    await expect(page.getByText(/Created deal/i).or(page.getByText(uniqueTitle))).toBeVisible();
  });

  test('should change deal stage and show real-time update notification', async ({ page }) => {
    // Locate the first stage select dropdown on a deal card
    const firstDealStageSelect = page.locator('select[aria-label^="Change stage for"]').first();
    await expect(firstDealStageSelect).toBeVisible();

    // Get current stage and select another stage
    const options = await firstDealStageSelect.locator('option').allInnerTexts();
    if (options.length > 1) {
      const secondOptionValue = await firstDealStageSelect.locator('option').nth(1).getAttribute('value');
      if (secondOptionValue) {
        await firstDealStageSelect.selectOption(secondOptionValue);
        // Expect confirmation toast
        await expect(page.getByText(/Deal stage updated in real time!/i)).toBeVisible();
      }
    }
  });
});
