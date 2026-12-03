import { test, expect, TEST_USERS, loginAs } from './fixtures';
import {
  SESSION_COOKIE_NAME,
  IDLE_TIMEOUT_MS,
  signSessionToken,
  buildSessionPayload,
} from '../lib/session-token';

test.describe('Authentication, Logout & Screen-Lock / Sleep Mode Security', () => {
  test('1. Unauthenticated users cannot access CRM or Portal pages or APIs (no admin fallback)', async ({ page }) => {
    // Pages must redirect to /login
    for (const protectedRoute of ['/', '/accounts', '/deals', '/leads', '/portal', '/portal/invoices']) {
      await page.goto(protectedRoute);
      await expect(page).toHaveURL(/\/login/);
    }

    // Protected APIs must return 401
    for (const apiPath of [
      '/api/auth/session',
      '/api/accounts',
      '/api/deals',
      '/api/leads',
      '/api/invoices',
      '/api/projects',
      '/api/search?q=Apex',
    ]) {
      const res = await page.request.get(apiPath);
      expect(res.status(), `Expected 401 for unauthenticated ${apiPath}`).toBe(401);
    }
  });

  test('2. Client Portal login survives navigation/prefetch and Portal Logout clears session completely', async ({ page }) => {
    await page.goto('/login');
    await page.waitForLoadState('networkidle');

    // Login via UI Client Portal tab
    await page.locator('button', { hasText: 'Client Portal' }).first().click();
    await page.getByPlaceholder('e.g. david.smith@apextechnologies.com').fill(TEST_USERS.clientUser.email);
    await page.getByPlaceholder('Enter your password').fill('demo123');
    await page.getByRole('button', { name: /Sign In to Client Portal/i }).click();

    await expect(page).toHaveURL('/portal');
    await expect(page.getByText('Client Service Portal')).toBeVisible();

    // Navigating between portal pages must NOT trigger prefetch logout
    await page.getByRole('link', { name: /Invoices & Payments/i }).click();
    await expect(page).toHaveURL(/\/portal\/invoices/);
    await page.getByRole('link', { name: /Dashboard & Projects/i }).click();
    await expect(page).toHaveURL(/\/portal/);

    // Verify session endpoint reports CLIENT_USER
    const sessionRes = await page.request.get('/api/auth/session');
    expect(sessionRes.ok()).toBeTruthy();
    const sessionJson = await sessionRes.json();
    expect(sessionJson.user.email).toBe(TEST_USERS.clientUser.email);
    expect(sessionJson.user.role).toBe('CLIENT_USER');

    // Client user cannot access internal staff routes
    await page.goto('/deals');
    await expect(page).toHaveURL('/portal');

    // Click Portal Logout button
    await page.getByRole('button', { name: /Logout/i }).click();
    await expect(page).toHaveURL('/login');

    // Session must be invalidated and subsequent visits must stay on /login (never revert to Super Admin)
    const afterLogoutSession = await page.request.get('/api/auth/session');
    expect(afterLogoutSession.status()).toBe(401);

    await page.goto('/portal');
    await expect(page).toHaveURL(/\/login/);
    await page.goto('/');
    await expect(page).toHaveURL(/\/login/);
  });

  test('3. Staff logout invalidates session and blocks back/revisit access', async ({ page }) => {
    await loginAs(page, TEST_USERS.superAdmin.email);
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    await page.getByLabel('Open user menu').click();
    await page.getByTitle('Log out of session').click();
    await expect(page).toHaveURL('/login');

    const res = await page.request.get('/api/auth/session');
    expect(res.status()).toBe(401);

    await page.goto('/accounts');
    await expect(page).toHaveURL(/\/login/);
  });

  test('4. Screen lock / sleep mode (>30m idle) on Client Portal forces logout on wake-up', async ({ page }) => {
    await page.clock.install();
    await loginAs(page, TEST_USERS.clientUser.email);
    await page.goto('/portal');
    await expect(page.getByText('Client Service Portal')).toBeVisible();
    await page.clock.runFor(1000);
    await expect.poll(() => page.evaluate(() => window.localStorage.getItem('crm_last_activity'))).not.toBeNull();

    // Simulate laptop sleep / screen lock for 35 minutes
    await page.clock.fastForward(IDLE_TIMEOUT_MS + 5 * 60 * 1000);

    // Simulate screen unlock / tab wake-up focus
    await page.evaluate(() => {
      window.dispatchEvent(new Event('focus'));
    });

    await expect(page).toHaveURL(/\/login\?reason=idle_timeout/, { timeout: 15000 });
    await expect(
      page.getByText(/session timed out due to inactivity or device sleep\/screen lock/i)
    ).toBeVisible();

    // Verify server cookie was cleared as well
    const sessionRes = await page.request.get('/api/auth/session');
    expect(sessionRes.status()).toBe(401);
  });

  test('5. Screen lock / sleep mode (>30m idle) on Staff CRM forces logout on wake-up or interaction', async ({ page }) => {
    await page.clock.install();
    await loginAs(page, TEST_USERS.salesManager.email);
    await page.goto('/');
    await expect(page.locator('h1')).toContainText('Welcome back, Sarah');
    await page.clock.runFor(1000);
    await expect.poll(() => page.evaluate(() => window.localStorage.getItem('crm_last_activity'))).not.toBeNull();

    // Simulate device sleep for 31 minutes, then user clicks/moves after waking up
    await page.clock.fastForward(IDLE_TIMEOUT_MS + 60 * 1000);
    await page.evaluate(() => {
      window.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
    });

    await expect(page).toHaveURL(/\/login\?reason=idle_timeout/, { timeout: 15000 });
    await expect(
      page.getByText(/session timed out due to inactivity or device sleep\/screen lock/i)
    ).toBeVisible();
  });

  test('6. Server rejects tampered, idle-expired, and absolute-expired session tokens after sleep', async ({ page, context }) => {
    const loginData = await loginAs(page, TEST_USERS.clientUser.email);
    const user = loginData.user;

    // Case A: Tampered cookie is rejected by middleware, server pages, and APIs
    await context.addCookies([
      {
        name: SESSION_COOKIE_NAME,
        value: 'tampered.invalid-signature',
        domain: '127.0.0.1',
        path: '/',
        httpOnly: true,
        sameSite: 'Lax',
      },
    ]);
    expect((await page.request.get('/api/auth/session')).status()).toBe(401);
    await page.goto('/portal');
    await expect(page).toHaveURL(/\/login/);

    // Case B: Server-signed cookie with lastActiveAt older than IDLE_TIMEOUT_MS (35m ago)
    const now = Date.now();
    const idlePayload = buildSessionPayload(user, now - (IDLE_TIMEOUT_MS + 5 * 60 * 1000));
    const idleToken = await signSessionToken(idlePayload);
    await context.addCookies([
      {
        name: SESSION_COOKIE_NAME,
        value: idleToken,
        domain: '127.0.0.1',
        path: '/',
        httpOnly: true,
        sameSite: 'Lax',
      },
    ]);
    const idleSessionRes = await page.request.get('/api/auth/session');
    expect(idleSessionRes.status()).toBe(401);
    expect((await idleSessionRes.json()).reason).toBe('idle_timeout');

    await page.goto('/portal');
    await expect(page).toHaveURL(/\/login\?reason=idle_timeout/);

    // Case C: Server-signed cookie whose absolute exp is in the past
    const expiredPayload = {
      ...buildSessionPayload(user, now - 25 * 60 * 60 * 1000, 24 * 60 * 60 * 1000),
      lastActiveAt: now - 1000,
    };
    const expiredToken = await signSessionToken(expiredPayload);
    await context.addCookies([
      {
        name: SESSION_COOKIE_NAME,
        value: expiredToken,
        domain: '127.0.0.1',
        path: '/',
        httpOnly: true,
        sameSite: 'Lax',
      },
    ]);
    const expSessionRes = await page.request.get('/api/auth/session');
    expect(expSessionRes.status()).toBe(401);
    expect((await expSessionRes.json()).reason).toBe('expired');

    await page.goto('/portal');
    await expect(page).toHaveURL(/\/login\?reason=expired/);
  });

  test('7. Short sleep (<30m) keeps session active, while multi-tab logout syncs immediately across open tabs', async ({ browser }) => {
    const context = await browser.newContext();
    const tab1 = await context.newPage();
    await tab1.clock.install();

    await loginAs(tab1, TEST_USERS.clientUser.email);
    await tab1.goto('/portal');
    await expect(tab1.getByText('Client Service Portal')).toBeVisible();

    // Short 5-minute sleep should keep session active upon wake-up
    await tab1.clock.fastForward(5 * 60 * 1000);
    await tab1.evaluate(() => {
      window.dispatchEvent(new Event('focus'));
    });
    await tab1.waitForTimeout(500);
    await expect(tab1).toHaveURL('/portal');

    // Open second tab on /portal
    const tab2 = await context.newPage();
    await tab2.goto('/portal/invoices');
    await expect(tab2.getByText(/Billing & Invoices/i)).toBeVisible();

    // Logout from Tab 2 -> Tab 1 should automatically log out via storage event sync
    await tab2.getByRole('button', { name: /Logout/i }).click();
    await expect(tab2).toHaveURL('/login');
    await expect(tab1).toHaveURL(/\/login\?reason=logged_out/, { timeout: 10000 });

    await context.close();
  });
});
