import { test, expect, TEST_USERS, loginAs } from './fixtures';

test.describe('Dashboard, Simplified Sidebar & Analytics Suite', () => {
  test.beforeEach(async ({ page }) => {
    await loginAs(page, TEST_USERS.superAdmin.email);
    await page.goto('/');
    await page.waitForLoadState('networkidle');
  });

  test('should render welcome header and quick action links without hidden modules', async ({ page }) => {
    await expect(page.locator('h1')).toContainText('Welcome back, Alex');

    const newDealBtn = page.getByRole('link', { name: /New Deal/i });
    const newClientBtn = page.getByRole('link', { name: /New Client/i });
    const invoicesBtn = page.getByRole('link', { name: /Invoices/i }).first();

    await expect(newDealBtn).toHaveAttribute('href', '/deals');
    await expect(newClientBtn).toHaveAttribute('href', '/accounts');
    await expect(invoicesBtn).toHaveAttribute('href', '/invoices');
    await expect(page.getByRole('link', { name: /^Tickets$/i })).toHaveCount(0);
  });

  test('should render simplified Overview KPIs and workspace lists', async ({ page }) => {
    // 3 active KPI cards (Open Tickets is hidden while tickets module is disabled)
    await expect(page.getByRole('link', { name: /Clients/i }).first()).toBeVisible();
    await expect(page.getByRole('link', { name: /Open Deals/i })).toBeVisible();
    await expect(page.getByRole('link', { name: /Active Projects/i })).toBeVisible();
    await expect(page.getByRole('link', { name: /Open Tickets/i })).toHaveCount(0);

    // Workspace lists
    await expect(page.getByRole('heading', { name: 'Active Projects' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Recent Invoices' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Recent Activity' })).toBeVisible();
  });

  test('should switch to Analytics & Charts tab and render all BI charts', async ({ page }) => {
    const analyticsTab = page.getByRole('tab', { name: /Analytics & Charts/i });
    await expect(analyticsTab).toBeVisible();
    await analyticsTab.click();
    await expect(analyticsTab).toHaveAttribute('aria-selected', 'true');

    // Revenue chart & timeframe toggle
    await expect(page.getByText('Revenue Trajectory & Forecast')).toBeVisible();
    const sixMonthsBtn = page.getByRole('button', { name: 'Last 6 Months' });
    const quarterlyBtn = page.getByRole('button', { name: 'Quarterly YTD' });
    await quarterlyBtn.click();
    await expect(quarterlyBtn).toHaveClass(/text-blue-600/);
    await sixMonthsBtn.click();
    await expect(sixMonthsBtn).toHaveClass(/text-blue-600/);

    // Pipeline funnel
    await expect(page.getByText('Pipeline Conversion & Velocity')).toBeVisible();
    await expect(page.getByText('Weighted Forecast')).toBeVisible();

    // Client distribution donut
    await expect(page.getByText('Client Portfolio by Tier')).toBeVisible();
    await expect(page.getByText('Enterprise (Tier 1)')).toBeVisible();
    await expect(page.getByText('Mid-Market (Tier 2)')).toBeVisible();
    await expect(page.getByText('Startup (Tier 3)')).toBeVisible();

    // SLA gauge
    await expect(page.getByText('Delivery Health & SLA Index')).toBeVisible();
    await expect(page.getByText('SLA Compliance', { exact: true })).toBeVisible();
  });

  test('should hide disabled modules in sidebar and support collapsible groups', async ({ page }) => {
    const sidebar = page.locator('aside').first();
    await expect(sidebar.getByRole('link', { name: 'Dashboard' })).toBeVisible();
    await expect(sidebar.getByRole('link', { name: 'Deals' })).toBeVisible();
    await expect(sidebar.getByRole('link', { name: 'Projects' })).toBeVisible();

    // Disabled modules are hidden from sidebar
    await expect(sidebar.getByRole('link', { name: 'Timesheets' })).toHaveCount(0);
    await expect(sidebar.getByRole('link', { name: 'Tickets' })).toHaveCount(0);
    await expect(sidebar.getByRole('link', { name: 'Campaigns' })).toHaveCount(0);
    await expect(sidebar.getByRole('link', { name: 'Automations' })).toHaveCount(0);

    // Admin group is collapsed by default
    const adminToggle = sidebar.getByRole('button', { name: /Admin/i });
    await expect(adminToggle).toHaveAttribute('aria-expanded', 'false');
    await expect(sidebar.getByRole('link', { name: 'Team' })).toHaveCount(0);

    // Expand Admin
    await adminToggle.click();
    await expect(adminToggle).toHaveAttribute('aria-expanded', 'true');
    await expect(sidebar.getByRole('link', { name: 'Team' })).toBeVisible();
    await expect(sidebar.getByRole('link', { name: 'Audit Log' })).toBeVisible();
    await expect(sidebar.getByRole('link', { name: 'Campaigns' })).toHaveCount(0);
    await expect(sidebar.getByRole('link', { name: 'Automations' })).toHaveCount(0);

    // Collapse desktop sidebar to compact icon rail and expand back
    const collapseBtn = sidebar.getByRole('button', { name: 'Collapse sidebar' });
    await collapseBtn.click();
    await expect(sidebar).toHaveClass(/w-16/);

    const expandBtn = sidebar.getByRole('button', { name: 'Expand sidebar' });
    await expandBtn.click();
    await expect(sidebar).toHaveClass(/w-60/);
  });

  test('should redirect disabled /timesheets, /tickets, /campaigns, and /workflows routes to dashboard', async ({ page }) => {
    await page.goto('/timesheets');
    await expect(page).toHaveURL('/');

    await page.goto('/tickets');
    await expect(page).toHaveURL('/');

    await page.goto('/campaigns');
    await expect(page).toHaveURL('/');

    await page.goto('/workflows');
    await expect(page).toHaveURL('/');
  });
});
