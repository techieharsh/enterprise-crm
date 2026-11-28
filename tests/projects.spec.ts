import { test, expect, TEST_USERS, loginAs } from './fixtures';

test.describe('Projects & Milestone Delivery Automation', () => {
  test.beforeEach(async ({ page }) => {
    await loginAs(page, TEST_USERS.superAdmin.email);
    await page.goto('/projects', { waitUntil: 'domcontentloaded' });
  });

  test('should render Project Intelligence ribbon and delivery cards', async ({ page }) => {
    await expect(page.locator('h1')).toContainText('Client Delivery & Retainer Projects');

    // Stats ribbon
    await expect(page.getByText('Committed Budget')).toBeVisible();
    await expect(page.getByText('Active Implementations')).toBeVisible();
    await expect(page.getByText('Completed Projects')).toBeVisible();
    await expect(page.getByText('Velocity Index')).toBeVisible();

    // Verify project cards are visible
    const projectCards = page.locator('div:has-text("Delivery Trajectory")');
    await expect(projectCards.first()).toBeVisible();
  });

  test('should filter projects by status tabs', async ({ page }) => {
    const allTab = page.getByRole('button', { name: /All \(/i });
    const inProgressTab = page.getByRole('button', { name: /In Progress \(/i });
    const completedTab = page.getByRole('button', { name: /Completed \(/i });

    await expect(allTab).toBeVisible();
    await expect(inProgressTab).toBeVisible();
    await expect(completedTab).toBeVisible();

    // Click In Progress tab
    await inProgressTab.click();
    await expect(inProgressTab).toHaveClass(/bg-purple-600/);

    // Click Completed tab
    await completedTab.click();
    await expect(completedTab).toHaveClass(/bg-purple-600/);
  });

  test('should toggle milestone status on a project', async ({ page }) => {
    // Locate the first milestone select dropdown
    const milestoneSelect = page.locator('select:has(option[value="COMPLETED"])').first();
    await expect(milestoneSelect).toBeVisible();

    const currentValue = await milestoneSelect.inputValue();
    const nextValue = currentValue === 'COMPLETED' ? 'IN_PROGRESS' : 'COMPLETED';

    await milestoneSelect.selectOption(nextValue);

    // Verify confirmation toast appears
    await expect(page.getByText(/Milestone marked as/i)).toBeVisible();
  });

  test('should open New Client Project modal', async ({ page }) => {
    const newProjectBtn = page.getByRole('button', { name: /New Client Project/i });
    await expect(newProjectBtn).toBeVisible();
    await newProjectBtn.click();

    // Modal opens
    await expect(page.getByRole('heading', { name: 'Create New Client Project' })).toBeVisible();
    await expect(page.getByPlaceholder(/Core System Implementation/i)).toBeVisible();

    // Close modal
    await page.getByRole('button', { name: 'Cancel' }).click();
  });
});
