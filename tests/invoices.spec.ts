import { test, expect, TEST_USERS, loginAs } from './fixtures';

test.describe('Invoicing & Billing Automation', () => {
  test.beforeEach(async ({ page }) => {
    await loginAs(page, TEST_USERS.superAdmin.email);
    await page.goto('/invoices', { waitUntil: 'domcontentloaded' });
  });

  test('should render Billing KPI cards and invoice ledger', async ({ page }) => {
    await expect(page.locator('h1')).toContainText('Invoicing & Cash Collection');

    // Summary cards
    await expect(page.getByText('Total Invoiced (YTD)')).toBeVisible();
    await expect(page.getByText('Cash Collected')).toBeVisible();
    await expect(page.getByText('Overdue Invoices')).toBeVisible();

    // Table headers
    await expect(page.getByRole('columnheader', { name: 'Invoice #' })).toBeVisible();
    await expect(page.getByRole('columnheader', { name: 'Client Organization' })).toBeVisible();
    await expect(page.getByRole('columnheader', { name: 'Amount' })).toBeVisible();
    await expect(page.getByRole('columnheader', { name: 'Status' })).toBeVisible();
  });

  test('should open Issue Invoice modal and generate new invoice', async ({ page }) => {
    const issueBtn = page.getByRole('button', { name: /Issue New Invoice/i });
    await expect(issueBtn).toBeVisible();
    await issueBtn.click();

    // Verify modal appears
    await expect(page.getByText('Issue New Retainer / Invoice')).toBeVisible();

    // Fill description and amount
    const descInput = page.locator('input[value="Monthly Retainer & Enterprise SLA"]');
    await descInput.fill(`Retainer Support - ${Date.now()}`);

    const amountInput = page.locator('input[type="number"]');
    await amountInput.fill('25000');

    // Submit
    await page.getByRole('button', { name: 'Issue Invoice' }).click();

    // Verify confirmation toast
    await expect(page.getByText(/Generated invoice/i)).toBeVisible();
  });

  test('should view Tax Invoice & Receipt modal', async ({ page }) => {
    // Click View / PDF on the first invoice
    const viewBtn = page.getByRole('button', { name: /View \/ PDF/i }).first();
    await expect(viewBtn).toBeVisible();
    await viewBtn.click();

    // Verify Tax Invoice modal renders with details
    await expect(page.getByText(/TAX INVOICE & PAYMENT RECEIPT/i)).toBeVisible();
    await expect(page.getByText(/Billed To/i)).toBeVisible();

    // Close modal
    await page.getByRole('button', { name: /Close Document/i }).or(page.locator('button:has(svg.lucide-x)')).first().click();
  });
});
