import { test, expect, TEST_USERS, loginAs } from './fixtures';

test.describe('Projects & Client Relationship Suite', () => {
  test.beforeEach(async ({ page }) => {
    await loginAs(page, TEST_USERS.superAdmin.email);
    await page.goto('/projects');
    await page.waitForLoadState('networkidle');
  });

  test('should render simplified Projects summary and By Client grouped view', async ({ page }) => {
    await expect(page.locator('h1')).toContainText('Projects');

    // Compact summary cards
    await expect(page.getByText('Total Budget')).toBeVisible();
    await expect(page.getByText('In Progress').first()).toBeVisible();
    await expect(page.getByText('Completed').first()).toBeVisible();
    await expect(page.locator('main').getByText('Clients', { exact: true })).toBeVisible();

    // View mode switcher defaults to By Client
    await expect(page.getByRole('button', { name: 'By Client' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'List' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Cards' })).toBeVisible();

    // Client group has Add Project button
    await expect(page.getByRole('button', { name: /Add Project/i }).first()).toBeVisible();
  });

  test('should filter projects by status tabs, client dropdown, and search input', async ({ page }) => {
    const allTab = page.getByRole('button', { name: /All \(/i });
    const inProgressTab = page.getByRole('button', { name: /In Progress \(/i });
    const completedTab = page.getByRole('button', { name: /Completed \(/i });

    await expect(allTab).toBeVisible();
    await expect(inProgressTab).toBeVisible();
    await expect(completedTab).toBeVisible();

    await inProgressTab.click();
    await expect(inProgressTab).toHaveClass(/bg-purple-600/);

    await completedTab.click();
    await expect(completedTab).toHaveClass(/bg-purple-600/);

    await allTab.click();

    // Filter by Client dropdown
    const clientSelect = page.getByLabel('Filter by client');
    const secondClientValue = await clientSelect.locator('option').nth(1).getAttribute('value');
    if (secondClientValue) {
      await clientSelect.selectOption(secondClientValue);
      await expect(page.getByRole('button', { name: /Reset/i })).toBeVisible();
      await page.getByRole('button', { name: /Reset/i }).click();
    }

    // Search by text
    const searchInput = page.getByLabel('Search projects');
    await searchInput.fill('PRJ-');
    await expect(page.getByLabel('Clear project search')).toBeVisible();
    await page.getByLabel('Clear project search').click();
  });

  test('should switch between By Client, List, and Cards views', async ({ page }) => {
    await page.getByRole('button', { name: 'List' }).click();
    await expect(page.getByRole('columnheader', { name: 'Client' })).toBeVisible();
    await expect(page.getByRole('columnheader', { name: 'Project' })).toBeVisible();

    await page.getByRole('button', { name: 'Cards' }).click();
    await expect(page.getByRole('button', { name: /Milestones \(/i }).first()).toBeVisible();

    await page.getByRole('button', { name: 'By Client' }).click();
    await expect(page.getByRole('button', { name: /Add Project/i }).first()).toBeVisible();
  });

  test('should toggle milestone status on a project', async ({ page }) => {
    const milestoneSelect = page.locator('select:has(option[value="PENDING"])').first();
    await expect(milestoneSelect).toBeVisible();

    const currentValue = await milestoneSelect.inputValue();
    const nextValue = currentValue === 'COMPLETED' ? 'IN_PROGRESS' : 'COMPLETED';

    await milestoneSelect.selectOption(nextValue);
    await expect(page.getByText(/Milestone Updated|Milestone marked as/i).first()).toBeVisible();
  });

  test('should open New Project modal', async ({ page }) => {
    const newProjectBtn = page.getByRole('button', { name: /New Project/i });
    await expect(newProjectBtn).toBeVisible();
    await newProjectBtn.click();

    await expect(page.getByRole('heading', { name: 'Create New Project' })).toBeVisible();
    await expect(page.getByPlaceholder(/Core System Implementation/i)).toBeVisible();

    await page.getByRole('button', { name: 'Cancel' }).click();
  });
});
