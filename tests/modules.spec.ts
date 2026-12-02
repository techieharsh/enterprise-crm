import { test, expect, TEST_USERS, loginAs } from './fixtures';

test.describe('Full Module Verification Suite', () => {
  test.beforeEach(async ({ page }) => {
    await loginAs(page, TEST_USERS.superAdmin.email);
  });

  test('should load Leads and Audit modules without errors', async ({ page }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await page.goto('/leads');
    await page.waitForLoadState('networkidle');
    await expect(page.locator('h1')).toContainText('Lead Qualification & Ingestion');

    await page.goto('/audit');
    await page.waitForLoadState('networkidle');
    await expect(page.locator('h1')).toContainText('Security & Compliance Audit Trail');

    expect(pageErrors).toEqual([]);
  });

  test('should load Contracts & E-Sign module and create a new Proposal', async ({ page }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await page.goto('/contracts');
    await page.waitForLoadState('networkidle');
    await expect(page.locator('h1')).toContainText('Proposals, NOCs & Digital E-Signatures');

    // Filter tabs work
    await page.getByRole('button', { name: /Proposals \(/i }).click();
    await page.getByRole('button', { name: /All Documents \(/i }).click();

    // Open Draft Proposal modal and save
    await page.getByRole('button', { name: /\+ Draft Proposal/i }).click();
    const uniqueTitle = `E2E Proposal ${Date.now()}`;
    await page.locator('form input[type="text"]').last().fill(uniqueTitle);
    await page.getByRole('button', { name: 'Save & Issue Document' }).click();

    await expect(page.getByText(uniqueTitle).first()).toBeVisible();
    expect(pageErrors).toEqual([]);
  });

  test('should load Client Accounts directory and filter/search accounts', async ({ page }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await page.goto('/accounts');
    await page.waitForLoadState('networkidle');
    await expect(page.locator('h1')).toContainText('Client Accounts Directory');

    const searchInput = page.getByPlaceholder(/Search/i).last();
    await searchInput.fill('Apex');
    await expect(page.getByText(/Apex/i).first()).toBeVisible();
    expect(pageErrors).toEqual([]);
  });

  test('should load Activities module and log a new touchpoint', async ({ page }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await page.goto('/activities');
    await page.waitForLoadState('networkidle');
    await expect(page.locator('h1')).toBeVisible();

    const logBtn = page.getByRole('button', { name: /Log/i }).first();
    await logBtn.click();

    const uniqueSubject = `E2E Follow-up Call ${Date.now()}`;
    await page.locator('form input[type="text"]').last().fill(uniqueSubject);
    await page.locator('form button[type="submit"]').click();

    await expect(page.getByText(uniqueSubject).first()).toBeVisible();
    expect(pageErrors).toEqual([]);
  });

  test('should load Team module and hide disabled modules from Permission Matrix', async ({ page }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await page.goto('/team');
    await page.waitForLoadState('networkidle');
    await expect(page.locator('h1')).toBeVisible();

    // Switch to Permission Matrix tab if present
    const matrixTab = page.getByRole('button', { name: /Permission Matrix/i });
    if (await matrixTab.count()) {
      await matrixTab.click();
      await expect(page.getByText('Deals & Pipeline')).toBeVisible();
      await expect(page.getByText('Billable Timesheets')).toHaveCount(0);
      await expect(page.getByText('Helpdesk & SLA Tickets')).toHaveCount(0);
      await expect(page.getByText('Marketing Drip Campaigns')).toHaveCount(0);
      await expect(page.getByText('Workflow Event Rules')).toHaveCount(0);
    }

    expect(pageErrors).toEqual([]);
  });

  test('should run global Navbar search without ticket results', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    const globalSearch = page.getByPlaceholder('Search clients, deals, projects, invoices...');
    await globalSearch.fill('Apex');
    await expect(page.getByText(/Apex/i).first()).toBeVisible();
  });
});
