import { test, expect, TEST_USERS, loginAs } from './fixtures';

test.describe('Authentication & Access Control Flow', () => {
  test.beforeEach(async ({ page }) => {
    page.on('console', msg => console.log(`[Browser Console ${msg.type()}]:`, msg.text()));
    page.on('pageerror', err => console.error('[Browser Error]:', err.message));
  });

  test('should display login screen with staff and client tabs without demo quick-login profiles', async ({ page }) => {
    await page.goto('/login');
    await page.waitForLoadState('networkidle');

    // Branding and header
    await expect(page.locator('h1')).toContainText('Tishha Consultants LLP');
    await expect(page.getByText(/CRM & Client Portal/i)).toBeVisible();
    await expect(page.locator('img[src="/tishha-logo.jpg"]')).toBeVisible();

    // Verify Staff and Client tab selectors
    const staffTab = page.locator('button', { hasText: 'Staff Login' });
    const clientTab = page.locator('button', { hasText: 'Client Portal' }).first();

    await expect(staffTab).toBeVisible();
    await expect(clientTab).toBeVisible();

    // Demo quick-login section and default password hint should be hidden
    await expect(page.getByText(/1-Click Demo Profiles/i)).toHaveCount(0);
    await expect(page.getByText(/Default: demo123/i)).toHaveCount(0);

    // Switch to client tab and verify client email input placeholder changes
    await clientTab.click();
    await expect(page.getByPlaceholder('e.g. david.smith@apextechnologies.com')).toBeVisible();

    // Switch back to staff tab
    await staffTab.click();
    await expect(page.getByPlaceholder('e.g. alex.vance@company.com')).toBeVisible();
  });

  test('should log in as Super Admin with email and password and redirect to dashboard', async ({ page }) => {
    await page.goto('/login');
    await page.waitForLoadState('networkidle');

    await page.getByPlaceholder('e.g. alex.vance@company.com').fill(TEST_USERS.superAdmin.email);
    await page.getByPlaceholder('Enter your password').fill('demo123');
    await page.getByRole('button', { name: /Sign In to Staff Workspace/i }).click();

    // Verify redirect to dashboard
    await expect(page).toHaveURL('/');
    await expect(page.locator('h1')).toContainText('Welcome back, Alex');

    // Verify sidebar displays role and user menu hides demo role switcher
    await expect(page.locator('aside').first()).toContainText(/Super Administrator/i);
    await page.getByLabel('Open user menu').click();
    await expect(page.getByText(/Switch Role \(Demo\)/i)).toHaveCount(0);
    await expect(page.getByLabel('Active Team Role Switcher')).toHaveCount(0);
  });

  test('should log in as Client with email and password and redirect to Client Portal', async ({ page }) => {
    await page.goto('/login');
    await page.waitForLoadState('networkidle');

    // Switch to client tab
    const clientTab = page.locator('button', { hasText: 'Client Portal' }).first();
    await clientTab.click();

    await page.getByPlaceholder('e.g. david.smith@apextechnologies.com').fill(TEST_USERS.clientUser.email);
    await page.getByPlaceholder('Enter your password').fill('demo123');
    await page.getByRole('button', { name: /Sign In to Client Portal/i }).click();

    // Should redirect to client portal
    await expect(page).toHaveURL('/portal');
    await expect(page.getByText(/Client Service Portal/i)).toBeVisible();
  });

  test('should hide demo role switcher in user menu and enforce permission access per role', async ({ page }) => {
    await loginAs(page, TEST_USERS.superAdmin.email);
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    await page.getByLabel('Open user menu').click();
    await expect(page.getByText(/Switch Role \(Demo\)/i)).toHaveCount(0);
    await expect(page.getByLabel('Active Team Role Switcher')).toHaveCount(0);

    // Log in as Sarah Jenkins (Sales Manager) and verify Sales Manager RBAC
    await loginAs(page, TEST_USERS.salesManager.email);
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    const sidebar = page.locator('aside').first();
    await expect(sidebar).toContainText('Sales VP & Manager');
    await expect(sidebar.getByRole('link', { name: 'Deals' })).toBeVisible();
    await expect(sidebar.getByRole('link', { name: 'Invoices' })).toHaveCount(0);
  });

  test('should log out successfully and return to login page', async ({ page }) => {
    await loginAs(page, TEST_USERS.superAdmin.email);
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    await page.getByLabel('Open user menu').click();
    const logoutBtn = page.getByTitle('Log out of session');
    await logoutBtn.click();

    await expect(page).toHaveURL('/login');
    await expect(page.locator('h1')).toContainText('Tishha Consultants LLP');
  });

  test('should auto-logout on password update, reject old password, and allow login with new password', async ({ page }) => {
    await loginAs(page, TEST_USERS.salesManager.email);
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    // Open Change Password modal from user menu
    await page.getByLabel('Open user menu').click();
    await page.getByRole('button', { name: 'Change Password' }).click();
    await expect(page.getByRole('heading', { name: 'Change Password' })).toBeVisible();

    const newPassword = 'NewPassword123';
    await page.getByPlaceholder('Enter current password').fill('demo123');
    await page.getByPlaceholder('Minimum 6 characters').fill(newPassword);
    await page.getByPlaceholder('Repeat new password').fill(newPassword);
    await page.getByRole('button', { name: 'Update Password' }).click();

    // Should automatically log out and redirect to /login?passwordChanged=1
    await expect(page).toHaveURL(/\/login\?passwordChanged=1/, { timeout: 15000 });
    await expect(page.getByText(/Your password has been updated and you were signed out/i)).toBeVisible();

    // Attempting login with old/existing password must fail with error message
    await page.getByPlaceholder('e.g. alex.vance@company.com').fill(TEST_USERS.salesManager.email);
    await page.getByPlaceholder('Enter your password').fill('demo123');
    await page.getByRole('button', { name: /Sign In to Staff Workspace/i }).click();
    await expect(page.getByText(/Invalid password/i)).toBeVisible();
    await expect(page).toHaveURL(/\/login/);

    // Logging in with the new password succeeds
    await page.getByPlaceholder('Enter your password').fill(newPassword);
    await page.getByRole('button', { name: /Sign In to Staff Workspace/i }).click();
    await expect(page).toHaveURL('/');
    await expect(page.locator('h1')).toContainText('Welcome back, Sarah');

    // Restore default password for clean test state
    await page.request.patch('/api/auth/password', {
      data: {
        currentPassword: newPassword,
        newPassword: 'demo123',
        confirmPassword: 'demo123',
      },
    });
  });
});
