import { test, expect, TEST_USERS, loginAs } from './fixtures';
import type { Page } from '@playwright/test';

async function assertModalFitsViewport(page: Page) {
  const dialog = page.locator('[role="dialog"][aria-modal="true"]').last();
  await expect(dialog).toBeVisible();

  // Verify the modal overlay is portaled directly under document.body (outside <main>)
  const isDirectBodyChild = await dialog.evaluate((el) => el.parentElement === document.body);
  expect(isDirectBodyChild).toBe(true);

  // Verify body scroll is locked while modal is open
  const bodyOverflow = await page.evaluate(() => document.body.style.overflow);
  expect(bodyOverflow).toBe('hidden');

  // Verify backdrop covers 100% of the viewport regardless of scroll or sidebar/navbar
  const viewport = page.viewportSize()!;
  const overlayBox = await dialog.boundingBox();
  expect(overlayBox).not.toBeNull();
  expect(Math.abs(overlayBox!.x)).toBeLessThanOrEqual(1);
  expect(Math.abs(overlayBox!.y)).toBeLessThanOrEqual(1);
  expect(Math.abs(overlayBox!.width - viewport.width)).toBeLessThanOrEqual(2);
  expect(Math.abs(overlayBox!.height - viewport.height)).toBeLessThanOrEqual(2);

  // Verify the modal panel stays within viewport horizontally (no clipping / horizontal overflow)
  const panel = dialog.locator('> div > div').first();
  const panelBox = await panel.boundingBox();
  expect(panelBox).not.toBeNull();
  expect(panelBox!.x).toBeGreaterThanOrEqual(0);
  expect(panelBox!.x + panelBox!.width).toBeLessThanOrEqual(viewport.width + 1);

  // Verify the top of the modal panel is reachable when scrolled to top of modal container
  await dialog.evaluate((el) => {
    el.scrollTop = 0;
  });
  const panelBoxAtTop = await panel.boundingBox();
  expect(panelBoxAtTop!.y).toBeGreaterThanOrEqual(0);
}

test.describe('Modal Viewport Alignment & Responsive UI Verification', () => {
  test('should cover full viewport and stay centered even after scrolling on tall CRM pages', async ({ page }) => {
    await loginAs(page, TEST_USERS.superAdmin.email);

    // Tall page with 100+ client accounts
    await page.goto('/accounts');
    await page.waitForLoadState('networkidle');

    // Scroll down the page and open an Edit modal from lower down
    await page.evaluate(() => window.scrollTo(0, 600));
    await page.getByRole('button', { name: /Add Client Organization/i }).click();
    await assertModalFitsViewport(page);

    // Pressing Escape should close the modal and restore body scroll
    await page.keyboard.press('Escape');
    await expect(page.locator('[role="dialog"][aria-modal="true"]')).toHaveCount(0);
    const restoredOverflow = await page.evaluate(() => document.body.style.overflow);
    expect(restoredOverflow).toBe('');
  });

  test('should verify modals adjust cleanly across CRM modules on Desktop (1280x720)', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 720 });
    await loginAs(page, TEST_USERS.superAdmin.email);

    const modalRoutes: { route: string; trigger: () => ReturnType<Page['getByRole']>; heading: RegExp }[] = [
      {
        route: '/leads',
        trigger: () => page.getByRole('button', { name: 'New Lead' }),
        heading: /Add New Lead/i,
      },
      {
        route: '/deals',
        trigger: () => page.getByRole('button', { name: /New Deal Opportunity/i }),
        heading: /Create New Opportunity Deal/i,
      },
      {
        route: '/activities',
        trigger: () => page.getByRole('button', { name: /Log/i }).first(),
        heading: /Log Communication Touchpoint/i,
      },
      {
        route: '/contracts',
        trigger: () => page.getByRole('button', { name: /\+ Draft Proposal/i }),
        heading: /Draft New Commercial Proposal/i,
      },
      {
        route: '/invoices',
        trigger: () => page.getByRole('button', { name: /Issue New Invoice/i }),
        heading: /Issue New Retainer \/ Invoice/i,
      },
      {
        route: '/projects',
        trigger: () => page.getByRole('button', { name: /New Project/i }),
        heading: /Create New Project/i,
      },
      {
        route: '/team',
        trigger: () => page.getByRole('button', { name: /Onboard Employee/i }),
        heading: /Onboard New Employee/i,
      },
    ];

    for (const item of modalRoutes) {
      await page.goto(item.route);
      await page.waitForLoadState('networkidle');
      await item.trigger().click();
      await expect(page.getByText(item.heading).first()).toBeVisible();
      await assertModalFitsViewport(page);

      // Verify backdrop click dismisses modal
      await page.locator('[role="dialog"][aria-modal="true"]').click({ position: { x: 8, y: 8 } });
      await expect(page.locator('[role="dialog"][aria-modal="true"]')).toHaveCount(0);
    }
  });

  test('should remain scrollable and never clip top/sides on short & mobile viewports (375x640)', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 640 });
    await loginAs(page, TEST_USERS.superAdmin.email);

    // Tall Invoice Document modal on a compact mobile viewport
    await page.goto('/invoices');
    await page.waitForLoadState('networkidle');
    await page.getByRole('button', { name: /View \/ PDF/i }).first().click();

    await assertModalFitsViewport(page);

    // Scroll to bottom of modal overlay to ensure Close Invoice button is reachable
    const closeBtn = page.getByRole('button', { name: /Close Invoice/i });
    await closeBtn.scrollIntoViewIfNeeded();
    await expect(closeBtn).toBeVisible();
    await closeBtn.click();
    await expect(page.locator('[role="dialog"][aria-modal="true"]')).toHaveCount(0);

    // Tall Edit Account modal on mobile viewport
    await page.goto('/accounts');
    await page.waitForLoadState('networkidle');
    await page.getByRole('button', { name: /Add Client Organization/i }).click();
    await assertModalFitsViewport(page);
    const saveBtn = page.getByRole('button', { name: /Save Organization/i });
    await saveBtn.scrollIntoViewIfNeeded();
    await expect(saveBtn).toBeVisible();
    await page.keyboard.press('Escape');
  });

  test('should render Client Portal modals aligned to viewport', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 720 });
    await loginAs(page, TEST_USERS.clientUser.email);

    await page.goto('/portal/invoices');
    await page.waitForLoadState('networkidle');

    const viewBtn = page.getByRole('button', { name: /Receipt \/ PDF|View \/ PDF/i }).first();
    await expect(viewBtn).toBeVisible();
    await viewBtn.click();
    await assertModalFitsViewport(page);
    await page.keyboard.press('Escape');
    await expect(page.locator('[role="dialog"][aria-modal="true"]')).toHaveCount(0);

    // Also test Change Password modal from PortalHeaderNav
    await page.getByRole('button', { name: /Password/i }).click();
    await assertModalFitsViewport(page);
    await page.keyboard.press('Escape');
    await expect(page.locator('[role="dialog"][aria-modal="true"]')).toHaveCount(0);
  });
});
