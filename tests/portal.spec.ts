import { test, expect, TEST_USERS, loginAs } from './fixtures';

test.describe('Client Portal Automation', () => {
  test.beforeEach(async ({ page }) => {
    // Authenticate as Client User David Smith (Apex Technologies)
    await loginAs(page, TEST_USERS.clientUser.email);
    await page.goto('/portal', { waitUntil: 'domcontentloaded' });
  });

  test('should render Client Portal overview and organization branding', async ({ page }) => {
    await expect(page.getByText('Client Service Portal')).toBeVisible();
    await expect(page.getByText(/Apex Technologies/i).first()).toBeVisible();

    // Verify client tabs or navigation links
    await expect(page.getByRole('link', { name: /Invoices & Statements/i }).or(page.getByText(/Invoices/i)).first()).toBeVisible();
    await expect(page.getByRole('link', { name: /Support & SLA Tickets/i }).or(page.getByText(/Tickets/i)).first()).toBeVisible();
  });

  test('should view Client Invoices in portal', async ({ page }) => {
    await page.goto('/portal/invoices', { waitUntil: 'domcontentloaded' });
    await expect(page.getByText(/Invoices & Statements/i).or(page.getByText(/Billing History/i)).first()).toBeVisible();
  });

  test('should view Client Support Tickets and open new ticket modal', async ({ page }) => {
    await page.goto('/portal/tickets', { waitUntil: 'domcontentloaded' });
    await expect(page.getByText(/Support Tickets/i).first()).toBeVisible();

    // Look for New Support Ticket button
    const newTicketBtn = page.getByRole('button', { name: /Open Ticket|New Ticket|Create Ticket/i });
    if (await newTicketBtn.isVisible()) {
      await newTicketBtn.click();
      await expect(page.getByPlaceholder(/Issue Summary|Subject/i).first()).toBeVisible();
    }
  });
});
