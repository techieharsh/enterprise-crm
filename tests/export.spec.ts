import { test, expect, TEST_USERS, loginAs } from './fixtures';
import fs from 'fs';

test.describe('Records Export (PDF & CSV) and Animation Verification', () => {
  test.beforeEach(async ({ page }) => {
    await loginAs(page, TEST_USERS.superAdmin.email);
  });

  test('should download Lead records as valid CSV and PDF files', async ({ page }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await page.goto('/leads');
    await page.waitForLoadState('networkidle');

    // Open Export menu and download CSV
    const exportBtn = page.getByRole('button', { name: /Export Lead Qualification & Ingestion records/i });
    await expect(exportBtn).toBeVisible();
    await exportBtn.click();

    const [csvDownload] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('menuitem', { name: /Download as CSV/i }).click(),
    ]);
    expect(csvDownload.suggestedFilename()).toMatch(/^leads-records-\d{4}-\d{2}-\d{2}\.csv$/);
    const csvPath = await csvDownload.path();
    expect(csvPath).toBeTruthy();
    if (csvPath) {
      const csvText = fs.readFileSync(csvPath, 'utf-8');
      expect(csvText).toContain('Lead Title,Company,Contact Name,Email');
    }

    // Re-open Export menu and download PDF
    await exportBtn.click();
    const [pdfDownload] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('menuitem', { name: /Download as PDF/i }).click(),
    ]);
    expect(pdfDownload.suggestedFilename()).toMatch(/^leads-records-\d{4}-\d{2}-\d{2}\.pdf$/);
    const pdfPath = await pdfDownload.path();
    expect(pdfPath).toBeTruthy();
    if (pdfPath) {
      const pdfText = fs.readFileSync(pdfPath, 'latin1');
      expect(pdfText.startsWith('%PDF-1.4')).toBeTruthy();
      expect(pdfText).toContain('TISHHA CONSULTANTS LLP');
      expect(pdfText.trim().endsWith('%%EOF')).toBeTruthy();
    }

    expect(pageErrors).toEqual([]);
  });

  test('should render Export button across Accounts, Deals, Projects, Contracts, Invoices, Activities, Team, and Audit', async ({ page }) => {
    const routes = ['/accounts', '/deals', '/projects', '/contracts', '/invoices', '/activities', '/team', '/audit'];
    for (const route of routes) {
      await page.goto(route);
      await page.waitForLoadState('networkidle');
      const exportBtn = page.locator('button[aria-label^="Export "]').first();
      await expect(exportBtn).toBeVisible();
    }
  });
});
