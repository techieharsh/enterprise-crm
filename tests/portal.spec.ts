import { test, expect, TEST_USERS, loginAs } from './fixtures';

test.describe('Client Portal Automation', () => {
  test.beforeEach(async ({ page }) => {
    // Authenticate as Client User David Smith (Apex Technologies)
    await loginAs(page, TEST_USERS.clientUser.email);
    await page.goto('/portal');
    await page.waitForLoadState('networkidle');
  });

  test('should render Client Portal overview and organization branding without hidden Support Desk', async ({ page }) => {
    await expect(page.getByText('Client Service Portal')).toBeVisible();
    await expect(page.getByText(/Apex Technologies/i).first()).toBeVisible();

    // Verify active client navigation links and hidden tickets tab
    await expect(page.getByRole('link', { name: /Dashboard & Projects/i })).toBeVisible();
    await expect(page.getByRole('link', { name: /Invoices & Payments/i })).toBeVisible();
    await expect(page.getByRole('link', { name: /Support Desk/i })).toHaveCount(0);
    await expect(page.getByRole('link', { name: /New Support Request/i })).toHaveCount(0);
  });

  test('should view Client Invoices in portal', async ({ page }) => {
    await page.goto('/portal/invoices');
    await page.waitForLoadState('networkidle');
    await expect(page.getByText(/Invoices|Billing/i).first()).toBeVisible();
  });

  test('should redirect disabled /portal/tickets route back to portal home', async ({ page }) => {
    await page.goto('/portal/tickets');
    await expect(page).toHaveURL('/portal');
  });
});
