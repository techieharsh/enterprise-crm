import { test, expect, TEST_USERS, loginAs } from './fixtures';

test.describe('Authentication & Access Control Flow', () => {
  test('should display login screen with staff and client tabs', async ({ page }) => {
    await page.goto('/login', { waitUntil: 'domcontentloaded' });

    // Branding and header
    await expect(page.locator('h1')).toContainText('Enterprise CRM & Portal');
    await expect(page.getByText('50 Team Members')).toBeVisible();

    // Verify Staff and Client tabs exist
    const staffTab = page.getByRole('button', { name: /Staff Login/i });
    const clientTab = page.getByRole('button', { name: /Client Portal/i });

    await expect(staffTab).toBeVisible();
    await expect(clientTab).toBeVisible();

    // Click client tab and verify placeholder/fields change
    await clientTab.click();
    await expect(page.getByPlaceholder(/david\.smith@apextechnologies\.com/i)).toBeVisible();

    // Switch back to staff tab
    await staffTab.click();
    await expect(page.getByPlaceholder(/alex\.vance@company\.com/i)).toBeVisible();
  });

  test('should log in as Super Admin and redirect to executive dashboard', async ({ page }) => {
    await page.goto('/login', { waitUntil: 'domcontentloaded' });

    // Click quick 1-click profile for Alex Vance
    const alexProfile = page.getByRole('button', { name: /Alex Vance/i });
    await expect(alexProfile).toBeVisible();
    await alexProfile.click();

    // Verify redirect to executive dashboard
    await page.waitForURL('/');
    await expect(page.locator('h1')).toContainText('Enterprise BI & Strategic Operations');

    // Verify Navbar shows Super Admin session
    await expect(page.getByText('Alex Vance')).toBeVisible();
    await expect(page.getByText('Super Admin')).toBeVisible();
  });

  test('should log in as Client and redirect to Client Portal', async ({ page }) => {
    await page.goto('/login', { waitUntil: 'domcontentloaded' });

    // Switch to client tab
    await page.getByRole('button', { name: /Client Portal/i }).click();

    // Click 1-click client contact profile
    const clientProfile = page.getByRole('button', { name: /Apex Technologies/i });
    await expect(clientProfile).toBeVisible();
    await clientProfile.click();

    // Should redirect to client portal
    await page.waitForURL('/portal');
    await expect(page.getByText(/Client Service Portal/i)).toBeVisible();
  });

  test('should switch roles via header and enforce permission access', async ({ page }) => {
    // Start authenticated as Super Admin
    await loginAs(page, TEST_USERS.superAdmin.email);
    await page.goto('/', { waitUntil: 'domcontentloaded' });

    const roleSelect = page.getByLabel('Active Team Role Switcher');
    await expect(roleSelect).toBeVisible();

    // Switch to Sarah Jenkins (Sales Manager)
    await roleSelect.selectOption('sarah.j@company.com');

    // Verify page reloaded with Sarah Jenkins session
    await expect(page.locator('aside')).toContainText('Sales & Account Executive');
  });

  test('should log out successfully and return to login page', async ({ page }) => {
    await loginAs(page, TEST_USERS.superAdmin.email);
    await page.goto('/', { waitUntil: 'domcontentloaded' });

    // Click logout button in header
    const logoutBtn = page.getByTitle('Log out of session');
    await logoutBtn.click();

    await page.waitForURL('/login');
    await expect(page.locator('h1')).toContainText('Enterprise CRM & Portal');
  });
});
