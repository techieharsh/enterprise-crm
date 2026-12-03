import { test, expect, TEST_USERS, loginAs } from './fixtures';

test.describe('Lead Qualification & Ingestion - Full Dynamic Verification', () => {
  test('should dynamically calculate KPIs, filter, create, edit, persist across reload, convert to deal, and delete', async ({ page }) => {
    await loginAs(page, TEST_USERS.superAdmin.email);

    const suffix = Date.now().toString().slice(-6);
    const leadTitle = `E2E Cloud Platform ${suffix}`;
    const updatedTitle = `E2E AI SaaS Suite ${suffix}`;
    const companyName = `E2E Orbit Corp ${suffix}`;
    const contactEmail = `lead.${suffix}@orbitcorp.io`;

    await page.goto('/leads');
    await page.waitForLoadState('networkidle');

    // 0. Verify initial KPI accuracy from seeded leads (5 total, 1 qualified, 0 converted, ₹24,50,000 open potential)
    await expect(page.getByRole('heading', { name: /Lead Qualification & Ingestion/i })).toBeVisible();
    const totalCard = page.locator('div.bg-white.rounded-xl', { hasText: 'Total Leads' }).first();
    const qualifiedCard = page.locator('div.bg-white.rounded-xl', { hasText: 'Qualified Leads' }).first();
    const convertedCard = page.locator('div.bg-white.rounded-xl', { hasText: 'Converted to Deals' }).first();
    const potentialCard = page.locator('div.bg-white.rounded-xl', { hasText: 'Open Pipeline Potential' }).first();

    await expect(totalCard).toContainText('5');
    await expect(qualifiedCard).toContainText('1');
    await expect(convertedCard).toContainText('0');
    await expect(potentialCard).toContainText('24,50,000');

    // 1. Create a new lead with Social Media source and ₹5,00,000 value
    await page.getByRole('button', { name: 'New Lead' }).click();
    await page.getByPlaceholder('e.g. Enterprise Cloud Migration').fill(leadTitle);
    await page.getByPlaceholder('e.g. Horizon Logistics').fill(companyName);
    await page.getByPlaceholder('e.g. Vikram Mehta').fill('Elena Vance');
    await page.getByPlaceholder('vikram@horizonlogistics.com').fill(contactEmail);
    await page.getByPlaceholder('+91 98201 12345').fill('+91 98200 00111');

    const createForm = page.locator('form').filter({ hasText: 'Create Lead' });
    await createForm.locator('select').first().selectOption('SOCIAL_MEDIA');
    await createForm.locator('input[type="number"]').fill('500000');
    await createForm.locator('textarea').fill('Initial inbound social campaign inquiry');
    await page.getByRole('button', { name: 'Create Lead' }).click();

    // Verify dynamic UI + KPI update immediately without reload
    const leadRow = page.locator('tbody tr', { hasText: leadTitle });
    await expect(leadRow).toBeVisible({ timeout: 10000 });
    await expect(leadRow).toContainText('Social Media');
    await expect(leadRow).toContainText('5,00,000');
    await expect(totalCard).toContainText('6');
    await expect(potentialCard).toContainText('29,50,000');

    // Verify persistence across full page reload
    await page.reload();
    await page.waitForLoadState('networkidle');
    await expect(page.locator('tbody tr', { hasText: leadTitle })).toBeVisible();
    await expect(totalCard).toContainText('6');
    await expect(potentialCard).toContainText('29,50,000');

    // 2. Test dynamic Search, Source filter, and Status filter pills
    const searchInput = page.getByPlaceholder('Search leads by title, company, contact, or email...');
    await searchInput.fill(companyName);
    await expect(page.locator('tbody tr')).toHaveCount(1);
    await searchInput.fill('');
    await expect(page.locator('tbody tr')).toHaveCount(6);

    await page.getByLabel('Filter by source').selectOption('SOCIAL_MEDIA');
    await expect(page.locator('tbody tr')).toHaveCount(1);
    await page.getByLabel('Filter by source').selectOption('ALL');
    await expect(page.locator('tbody tr')).toHaveCount(6);

    // 3. Inline status update (NEW -> QUALIFIED) updates KPI & pill dynamically
    const statusSelect = page.locator('tbody tr', { hasText: leadTitle }).getByLabel(`Status for ${leadTitle}`);
    await statusSelect.selectOption('QUALIFIED');
    await expect(statusSelect).toHaveValue('QUALIFIED');
    await expect(qualifiedCard).toContainText('2');
    await expect(page.getByRole('button', { name: /QUALIFIED \(2\)/ })).toBeVisible();

    // 4. Edit lead details (title, source -> SOFTWARE, value -> 750000) and verify reload persistence
    await page.locator('tbody tr', { hasText: leadTitle }).getByRole('button', { name: `Edit ${leadTitle}` }).click();
    const editForm = page.locator('form').filter({ hasText: 'Save Changes' });
    await editForm.locator('input').nth(0).fill(updatedTitle);
    await editForm.locator('select').nth(0).selectOption('SOFTWARE');
    await editForm.locator('input[type="number"]').fill('750000');
    await page.getByRole('button', { name: 'Save Changes' }).click();

    const updatedRow = page.locator('tbody tr', { hasText: updatedTitle });
    await expect(updatedRow).toBeVisible({ timeout: 10000 });
    await expect(updatedRow).toContainText('Software');
    await expect(updatedRow).toContainText('7,50,000');
    await expect(potentialCard).toContainText('32,00,000');

    await page.reload();
    await page.waitForLoadState('networkidle');
    await expect(page.locator('tbody tr', { hasText: updatedTitle })).toContainText('Software');
    await expect(potentialCard).toContainText('32,00,000');

    // 5. Convert lead to Deal (SAAS_SUBSCRIPTION) and capture created IDs via response
    await page.locator('tbody tr', { hasText: updatedTitle }).getByRole('button', { name: 'Convert' }).click();
    const convertForm = page.locator('form').filter({ hasText: 'Confirm Conversion' });
    await convertForm.locator('select').selectOption('SAAS_SUBSCRIPTION');

    const [convertRes] = await Promise.all([
      page.waitForResponse((res) => res.url().includes('/api/leads/') && res.url().endsWith('/convert')),
      page.getByRole('button', { name: 'Confirm Conversion' }).click(),
    ]);
    expect(convertRes.ok()).toBeTruthy();
    const convertData = await convertRes.json();

    // Verify dynamic KPI updates after conversion
    await expect(page.locator('tbody tr', { hasText: updatedTitle })).toContainText('CONVERTED');
    await expect(convertedCard).toContainText('1');
    await expect(qualifiedCard).toContainText('1');
    await expect(potentialCard).toContainText('24,50,000');

    // Verify converted deal & organization appear in /deals
    await page.getByRole('link', { name: 'View in Deals' }).click();
    await expect(page).toHaveURL('/deals');
    await expect(page.getByText(updatedTitle)).toBeVisible({ timeout: 10000 });

    // 6. Delete test lead via UI and verify persistence + clean up converted Deal & Org
    await page.goto('/leads');
    await page.waitForLoadState('networkidle');
    page.on('dialog', (dialog) => dialog.accept());

    const rowToDelete = page.locator('tbody tr', { hasText: updatedTitle });
    await rowToDelete.getByRole('button', { name: `Delete ${updatedTitle}` }).click();
    await expect(rowToDelete).toHaveCount(0);
    await expect(totalCard).toContainText('5');
    await expect(convertedCard).toContainText('0');

    await page.reload();
    await page.waitForLoadState('networkidle');
    await expect(page.locator('tbody tr', { hasText: updatedTitle })).toHaveCount(0);

    // Clean up test deal and organization created during conversion
    if (convertData?.deal?.id) {
      await page.request.delete(`/api/deals?id=${convertData.deal.id}`);
    }
    if (convertData?.organization?.id) {
      await page.request.delete(`/api/accounts?id=${convertData.organization.id}`);
    }
  });

  test('should enforce RBAC permissions for /leads and /api/leads', async ({ page }) => {
    await loginAs(page, TEST_USERS.projectManager.email);

    await page.goto('/leads');
    await page.waitForLoadState('networkidle');
    await expect(page.getByText(/Access Restricted|Permission Denied/i)).toBeVisible();

    const apiRes = await page.request.get('/api/leads');
    expect(apiRes.status()).toBe(403);
  });
});
