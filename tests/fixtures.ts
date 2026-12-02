import { test as base, expect, Page } from '@playwright/test';

export interface UserProfile {
  name: string;
  email: string;
  role: string;
}

export const TEST_USERS = {
  superAdmin: {
    name: 'Alex Vance',
    email: 'alex.vance@company.com',
    role: 'SUPER_ADMIN',
  },
  salesManager: {
    name: 'Sarah Jenkins',
    email: 'sarah.j@company.com',
    role: 'SALES_MANAGER',
  },
  projectManager: {
    name: 'Dr. Michael Chen',
    email: 'michael.c@company.com',
    role: 'PROJECT_MANAGER',
  },
  clientUser: {
    name: 'David Smith',
    email: 'david.smith@apextechnologies.com',
    role: 'CLIENT_USER',
  },
};

/**
 * Log in as a given user via API and set session cookie
 */
export async function loginAs(page: Page, email: string = TEST_USERS.superAdmin.email) {
  let response = await page.request.post('/api/auth/login', {
    data: { email },
    timeout: 30000,
  });
  for (let attempt = 0; attempt < 2 && !response.ok(); attempt++) {
    await page.waitForTimeout(500);
    response = await page.request.post('/api/auth/login', {
      data: { email },
      timeout: 30000,
    });
  }
  expect(response.ok()).toBeTruthy();
  const data = await response.json();
  return data;
}

export const test = base.extend<{
  authenticatedPage: Page;
}>({
  authenticatedPage: async ({ page }, use) => {
    await loginAs(page, TEST_USERS.superAdmin.email);
    await use(page);
  },
});

export { expect };
