import { test, expect, TEST_USERS, loginAs } from './fixtures';

test.describe('Executive BI Dashboard & Charts Suite', () => {
  test.beforeEach(async ({ page }) => {
    await loginAs(page, TEST_USERS.superAdmin.email);
    await page.goto('/', { waitUntil: 'domcontentloaded' });
  });

  test('should render Executive BI Hero Banner and quick action buttons', async ({ page }) => {
    // Hero title
    await expect(page.locator('h1')).toContainText('Enterprise BI & Strategic Operations');
    await expect(page.getByText('Live Executive Command Center')).toBeVisible();

    // Quick action buttons
    const newDealBtn = page.getByRole('link', { name: /New Deal Opportunity/i });
    const billingCenterBtn = page.getByRole('link', { name: /Billing Center/i }).first();

    await expect(newDealBtn).toBeVisible();
    await expect(billingCenterBtn).toBeVisible();

    await expect(newDealBtn).toHaveAttribute('href', '/deals');
    await expect(billingCenterBtn).toHaveAttribute('href', '/invoices');
  });

  test('should render 4 KPI metric cards with sparkline charts', async ({ page }) => {
    // Client Portfolio card
    await expect(page.getByText('Client Portfolio')).toBeVisible();
    await expect(page.getByText(/Enterprise/i).first()).toBeVisible();

    // Active Pipeline Value card
    await expect(page.getByText('Active Pipeline Value')).toBeVisible();
    await expect(page.getByText(/this month/i)).toBeVisible();

    // Delivery & Resources card
    await expect(page.getByText('Delivery & Resources')).toBeVisible();
    await expect(page.getByText(/Projects Live/i).first()).toBeVisible();

    // Helpdesk & SLA Health card
    await expect(page.getByText('Helpdesk & SLA Health')).toBeVisible();
    await expect(page.getByText(/Open Tickets/i).first()).toBeVisible();

    // Verify SVG sparklines are rendered
    const sparklines = page.locator('svg.overflow-visible');
    await expect(sparklines.first()).toBeVisible();
  });

  test('should interact with Revenue Trajectory Area Chart and toggle timeframes', async ({ page }) => {
    await expect(page.getByText('Revenue Trajectory & Forecast')).toBeVisible();

    // Verify timeframe switch buttons
    const sixMonthsBtn = page.getByRole('button', { name: 'Last 6 Months' });
    const quarterlyBtn = page.getByRole('button', { name: 'Quarterly YTD' });

    await expect(sixMonthsBtn).toBeVisible();
    await expect(quarterlyBtn).toBeVisible();

    // Switch to Quarterly YTD
    await quarterlyBtn.click();
    await expect(quarterlyBtn).toHaveClass(/text-blue-600/);

    // Switch back to Last 6 Months
    await sixMonthsBtn.click();
    await expect(sixMonthsBtn).toHaveClass(/text-blue-600/);
  });

  test('should render Pipeline Funnel Chart with stage metrics', async ({ page }) => {
    await expect(page.getByText('Pipeline Conversion & Velocity')).toBeVisible();
    await expect(page.getByText('Weighted Forecast')).toBeVisible();

    // Verify stages are listed
    await expect(page.getByText(/Lead Ingestion/i).or(page.getByText(/Qualification/i)).first()).toBeVisible();
  });

  test('should render Client Portfolio Donut with completely visible counts and percentages', async ({ page }) => {
    await expect(page.getByText('Client Portfolio by Tier')).toBeVisible();
    await expect(page.getByText('Total Accounts').first()).toBeVisible();

    // Verify all 3 tiers are rendered
    await expect(page.getByText('Enterprise (Tier 1)')).toBeVisible();
    await expect(page.getByText('Mid-Market (Tier 2)')).toBeVisible();
    await expect(page.getByText('Startup (Tier 3)')).toBeVisible();

    // Verify counts and percentages are visible
    const percentBadges = page.locator('text=%');
    await expect(percentBadges.first()).toBeVisible();
  });

  test('should render Delivery Health & SLA Gauge', async ({ page }) => {
    await expect(page.getByText('Delivery Health & SLA Index')).toBeVisible();
    await expect(page.getByText('SLA Compliance')).toBeVisible();
    await expect(page.getByText('Active Delivery')).toBeVisible();
    await expect(page.getByText('Allocated Staff')).toBeVisible();
  });

  test('should render Live Omnichannel Activity feed', async ({ page }) => {
    await expect(page.getByText('Real-Time Omnichannel Activity')).toBeVisible();
    const omniLogLink = page.getByRole('link', { name: /Omnichannel Log/i });
    await expect(omniLogLink).toBeVisible();
    await expect(omniLogLink).toHaveAttribute('href', '/activities');
  });
});
