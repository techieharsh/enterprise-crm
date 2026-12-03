import { test, expect, TEST_USERS, loginAs } from './fixtures';

test.describe('CRM Modules Form Validation & Mandatory Field Automation', () => {
  test('1. Login form validates mandatory fields and email format', async ({ page }) => {
    await page.goto('/login');
    await page.waitForLoadState('networkidle');

    // Submit completely empty form
    await page.getByRole('button', { name: /Sign In to Staff Workspace/i }).click();
    await expect(page.getByText('Email address is required.')).toBeVisible();
    await expect(page.getByText('Password is required.')).toBeVisible();

    // Invalid email format
    await page.getByPlaceholder('e.g. alex.vance@company.com').fill('invalid-email');
    await page.getByPlaceholder('Enter your password').fill('demo123');
    await page.getByRole('button', { name: /Sign In to Staff Workspace/i }).click();
    await expect(page.getByText('Please enter a valid email address.')).toBeVisible();

    // Valid login succeeds
    await page.getByPlaceholder('e.g. alex.vance@company.com').fill(TEST_USERS.superAdmin.email);
    await page.getByRole('button', { name: /Sign In to Staff Workspace/i }).click();
    await expect(page).toHaveURL('/');
  });

  test('2. Change Password modal validates mandatory fields, length, and confirmation match', async ({ page }) => {
    await loginAs(page, TEST_USERS.superAdmin.email);
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    await page.getByLabel('Open user menu').click();
    await page.getByRole('button', { name: 'Change Password' }).click();
    const dialog = page.getByRole('dialog', { name: 'Change Password' });
    await expect(dialog).toBeVisible();

    // Empty submit
    await dialog.getByRole('button', { name: 'Update Password' }).click();
    await expect(dialog.getByText('Current password is required.')).toBeVisible();
    await expect(dialog.getByText('New password is required.')).toBeVisible();
    await expect(dialog.getByText('Please confirm your new password.')).toBeVisible();

    // Short + mismatched password
    await dialog.getByPlaceholder('Enter current password').fill('demo123');
    await dialog.getByPlaceholder('Minimum 6 characters').fill('123');
    await dialog.getByPlaceholder('Repeat new password').fill('123456');
    await dialog.getByRole('button', { name: 'Update Password' }).click();
    await expect(dialog.getByText('New password must be at least 6 characters long.')).toBeVisible();
    await expect(dialog.getByText('Passwords do not match.')).toBeVisible();

    // Same password as current
    await dialog.getByPlaceholder('Minimum 6 characters').fill('demo123');
    await dialog.getByPlaceholder('Repeat new password').fill('demo123');
    await dialog.getByRole('button', { name: 'Update Password' }).click();
    await expect(dialog.getByText('New password must be different from your current password.')).toBeVisible();

    await page.keyboard.press('Escape');
  });

  test('3. Leads module validates Create, Edit, and Convert forms', async ({ page }) => {
    await loginAs(page, TEST_USERS.superAdmin.email);
    await page.goto('/leads');
    await page.waitForLoadState('networkidle');

    // Open Add New Lead modal
    await page.getByRole('button', { name: 'New Lead' }).click();
    const createDialog = page.getByRole('dialog', { name: 'Add New Lead' });
    await expect(createDialog).toBeVisible();

    // Empty mandatory fields
    await createDialog.getByRole('button', { name: 'Create Lead' }).click();
    await expect(createDialog.getByText('Lead title is required.')).toBeVisible();
    await expect(createDialog.getByText('Company name is required.')).toBeVisible();
    await expect(createDialog.getByText('Contact name is required.')).toBeVisible();
    await expect(createDialog.getByText('Contact email is required.')).toBeVisible();

    // Invalid email, phone, and negative estimated value
    const suffix = Date.now().toString().slice(-6);
    await createDialog.getByPlaceholder('e.g. Enterprise Cloud Migration').fill(`Val Lead ${suffix}`);
    await createDialog.getByPlaceholder('e.g. Horizon Logistics').fill(`Val Corp ${suffix}`);
    await createDialog.getByPlaceholder('e.g. Vikram Mehta').fill('Rohan Verma');
    await createDialog.getByPlaceholder('vikram@horizonlogistics.com').fill('not-an-email');
    await createDialog.getByPlaceholder('+91 98201 12345').fill('123');
    await createDialog.locator('input[type="number"]').fill('-500');
    await createDialog.getByRole('button', { name: 'Create Lead' }).click();
    await expect(createDialog.getByText('Please enter a valid email address.')).toBeVisible();
    await expect(createDialog.getByText('Please enter a valid phone number (7-15 digits).')).toBeVisible();
    await expect(createDialog.getByText('Estimated value must be 0 or greater.')).toBeVisible();

    // Valid creation
    await createDialog.getByPlaceholder('vikram@horizonlogistics.com').fill(`rohan.${suffix}@valcorp.io`);
    await createDialog.getByPlaceholder('+91 98201 12345').fill('+91 98201 54321');
    await createDialog.locator('input[type="number"]').fill('250000');
    const [createRes] = await Promise.all([
      page.waitForResponse((res) => res.url().endsWith('/api/leads') && res.request().method() === 'POST'),
      createDialog.getByRole('button', { name: 'Create Lead' }).click(),
    ]);
    expect(createRes.ok()).toBeTruthy();
    const createdLead = (await createRes.json()).lead;

    // Edit Lead validation
    await page.locator('tbody tr', { hasText: createdLead.title }).getByRole('button', { name: `Edit ${createdLead.title}` }).click();
    const editDialog = page.getByRole('dialog', { name: 'Edit Lead' });
    await editDialog.locator('input').nth(0).fill('');
    await editDialog.locator('input[type="email"]').fill('bad-email');
    await editDialog.getByRole('button', { name: 'Save Changes' }).click();
    await expect(editDialog.getByText('Lead title is required.')).toBeVisible();
    await expect(editDialog.getByText('Please enter a valid email address.')).toBeVisible();
    await editDialog.getByRole('button', { name: 'Cancel' }).click();

    // Convert Lead validation
    await page.locator('tbody tr', { hasText: createdLead.title }).getByRole('button', { name: 'Convert' }).click();
    const convertDialog = page.getByRole('dialog', { name: 'Convert Lead to Deal' });
    await convertDialog.locator('input').nth(0).fill('');
    await convertDialog.locator('input').nth(1).fill('');
    await convertDialog.locator('input[type="number"]').fill('-10');
    await convertDialog.getByRole('button', { name: 'Confirm Conversion' }).click();
    await expect(convertDialog.getByText('Deal title is required.')).toBeVisible();
    await expect(convertDialog.getByText('Client organization name is required.')).toBeVisible();
    await expect(convertDialog.getByText('Deal value must be 0 or greater.')).toBeVisible();
    await convertDialog.getByRole('button', { name: 'Cancel' }).click();

    // Cleanup created lead
    await page.request.delete(`/api/leads?id=${createdLead.id}`);
  });

  test('4. Accounts module validates Create & Edit Client Organization forms', async ({ page }) => {
    await loginAs(page, TEST_USERS.superAdmin.email);
    await page.goto('/accounts');
    await page.waitForLoadState('networkidle');

    await page.getByRole('button', { name: /Add Client Organization/i }).click();
    const createDialog = page.getByRole('dialog', { name: 'Add New Client Organization' });
    await expect(createDialog).toBeVisible();

    // Clear city & revenue negative & partial invalid contact
    await createDialog.locator('input[type="number"]').fill('-100');
    await createDialog.locator('input').nth(2).fill(''); // Headquarters City
    await createDialog.getByPlaceholder('Contact Full Name').fill('Priya Nair');
    await createDialog.getByPlaceholder('Contact Work Email').fill('invalid-email');
    await createDialog.getByRole('button', { name: 'Save Organization' }).click();

    await expect(createDialog.getByText('Company name is required.')).toBeVisible();
    await expect(createDialog.getByText('Annual revenue cannot be negative.')).toBeVisible();
    await expect(createDialog.getByText('Headquarters city is required.')).toBeVisible();
    await expect(createDialog.getByText('Please enter a valid contact work email.')).toBeVisible();

    // Valid creation
    const suffix = Date.now().toString().slice(-6);
    const orgName = `E2E Validated Org ${suffix}`;
    await createDialog.getByPlaceholder('e.g. Helix BioTech Systems').fill(orgName);
    await createDialog.locator('input[type="number"]').fill('5000000');
    await createDialog.locator('input').nth(2).fill('Bengaluru');
    await createDialog.getByPlaceholder('Contact Work Email').fill(`priya.${suffix}@validatedorg.com`);

    const [createRes] = await Promise.all([
      page.waitForResponse((res) => res.url().endsWith('/api/accounts') && res.request().method() === 'POST'),
      createDialog.getByRole('button', { name: 'Save Organization' }).click(),
    ]);
    expect(createRes.ok()).toBeTruthy();
    const createdOrg = (await createRes.json()).organization;

    // Edit validation
    await page.locator('tr', { hasText: orgName }).getByRole('button', { name: /Edit/i }).click();
    const editDialog = page.getByRole('dialog', { name: 'Edit Client Organization' });
    await editDialog.locator('input').nth(0).fill('A');
    await editDialog.locator('input[type="number"]').fill('-1');
    await editDialog.locator('input').nth(2).fill('');
    await editDialog.getByRole('button', { name: 'Save Changes' }).click();
    await expect(editDialog.getByText('Company name must be at least 2 characters.')).toBeVisible();
    await expect(editDialog.getByText('Annual revenue cannot be negative.')).toBeVisible();
    await expect(editDialog.getByText('Headquarters city is required.')).toBeVisible();
    await editDialog.getByRole('button', { name: 'Cancel' }).click();

    // Cleanup
    await page.request.delete(`/api/accounts?id=${createdOrg.id}`);
  });

  test('5. Deals Pipeline validates Create & Edit Deal forms', async ({ page }) => {
    await loginAs(page, TEST_USERS.superAdmin.email);
    await page.goto('/deals');
    await page.waitForLoadState('networkidle');

    await page.getByRole('button', { name: /New Deal Opportunity/i }).click();
    const createDialog = page.getByRole('dialog', { name: 'Create New Opportunity Deal' });

    // Submit with empty title and 0 value
    await createDialog.locator('input[type="number"]').fill('0');
    await createDialog.getByRole('button', { name: 'Create Deal' }).click();
    await expect(createDialog.getByText('Deal title is required.')).toBeVisible();
    await expect(createDialog.getByText('Deal value must be greater than 0.')).toBeVisible();

    // Valid submit
    const dealTitle = `E2E Validated Deal ${Date.now()}`;
    await createDialog.getByPlaceholder(/Enterprise Cloud Migration Retainer/i).fill(dealTitle);
    await createDialog.locator('input[type="number"]').fill('85000');
    const [createRes] = await Promise.all([
      page.waitForResponse((res) => res.url().endsWith('/api/deals') && res.request().method() === 'POST'),
      createDialog.getByRole('button', { name: 'Create Deal' }).click(),
    ]);
    expect(createRes.ok()).toBeTruthy();
    const createdDeal = (await createRes.json()).deal;

    // Open Edit Deal modal via card title button
    await page.getByRole('button', { name: dealTitle }).click();
    const editDialog = page.getByRole('dialog', { name: 'Deal & Payment Governance' });
    await expect(editDialog).toBeVisible();
    await editDialog.locator('input').nth(0).fill('');
    await editDialog.locator('input[type="number"]').fill('-50');
    await editDialog.getByRole('button', { name: 'Save Payment & Deal Details' }).click();
    await expect(editDialog.getByText('Deal title is required.')).toBeVisible();
    await expect(editDialog.getByText('Contract amount cannot be negative.')).toBeVisible();
    await editDialog.getByRole('button', { name: 'Cancel' }).click();

    // Cleanup
    await page.request.delete(`/api/deals?id=${createdDeal.id}`);
  });

  test('6. Activities module validates Log Activity form', async ({ page }) => {
    await loginAs(page, TEST_USERS.superAdmin.email);
    await page.goto('/activities');
    await page.waitForLoadState('networkidle');

    await page.getByRole('button', { name: /Log/i }).first().click();
    const dialog = page.getByRole('dialog', { name: 'Log Communication Touchpoint' });

    await dialog.locator('input[type="number"]').fill('0');
    await dialog.getByRole('button', { name: 'Save Activity Log' }).click();
    await expect(dialog.getByText('Duration must be between 1 and 1440 minutes.')).toBeVisible();
    await expect(dialog.getByText('Activity subject is required.')).toBeVisible();

    const subject = `E2E Validated Activity ${Date.now()}`;
    await dialog.locator('input[type="number"]').fill('30');
    await dialog.getByPlaceholder(/Q4 Executive Contract Review Call/i).fill(subject);
    const [res] = await Promise.all([
      page.waitForResponse((r) => r.url().endsWith('/api/activities') && r.request().method() === 'POST'),
      dialog.getByRole('button', { name: 'Save Activity Log' }).click(),
    ]);
    expect(res.ok()).toBeTruthy();
    const createdActivity = (await res.json()).activity;

    await page.request.delete(`/api/activities?id=${createdActivity.id}`);
  });

  test('7. Contracts module validates Create Proposal and Digital Signature forms', async ({ page }) => {
    await loginAs(page, TEST_USERS.superAdmin.email);
    await page.goto('/contracts');
    await page.waitForLoadState('networkidle');

    await page.getByRole('button', { name: /\+ Draft Proposal/i }).click();
    const createDialog = page.getByRole('dialog', { name: 'Draft New Document' });

    // Clear title & terms, negative value
    await createDialog.locator('input[type="number"]').fill('-10');
    await createDialog.locator('form input[type="text"]').last().fill('');
    await createDialog.locator('textarea').fill('short');
    await createDialog.getByRole('button', { name: 'Save & Issue Document' }).click();

    await expect(createDialog.getByText('Document value cannot be negative.')).toBeVisible();
    await expect(createDialog.getByText('Document title is required.')).toBeVisible();
    await expect(createDialog.getByText('Please provide at least 10 characters for terms or declaration.')).toBeVisible();

    // Valid creation
    const title = `E2E Validated Proposal ${Date.now()}`;
    await createDialog.locator('input[type="number"]').fill('45000');
    await createDialog.locator('form input[type="text"]').last().fill(title);
    await createDialog.locator('textarea').fill('Comprehensive scope of work and payment schedule for cloud deployment.');
    const [createRes] = await Promise.all([
      page.waitForResponse((r) => r.url().endsWith('/api/contracts') && r.request().method() === 'POST'),
      createDialog.getByRole('button', { name: 'Save & Issue Document' }).click(),
    ]);
    expect(createRes.ok()).toBeTruthy();
    const createdContract = (await createRes.json()).contract;

    // Digital Signature Execution modal validation
    await page.locator('tr', { hasText: title }).getByRole('button', { name: /Sign/i }).click();
    const signDialog = page.getByRole('dialog', { name: 'Digital Signature Execution' });
    await signDialog.locator('input[type="text"]').first().fill('');
    await signDialog.locator('#legalConfirm').uncheck();
    await signDialog.getByRole('button', { name: 'Sign & Execute Document' }).click();
    await expect(signDialog.getByText('Signer legal name is required.')).toBeVisible();
    await expect(signDialog.getByText('You must certify authorization before signing.')).toBeVisible();
    await signDialog.getByRole('button', { name: 'Cancel' }).click();

    // Cleanup
    await page.request.delete(`/api/contracts?id=${createdContract.id}`);
  });

  test('8. Invoices module validates Issue New Invoice form', async ({ page }) => {
    await loginAs(page, TEST_USERS.superAdmin.email);
    await page.goto('/invoices');
    await page.waitForLoadState('networkidle');

    await page.getByRole('button', { name: /Issue New Invoice/i }).click();
    const dialog = page.getByRole('dialog', { name: 'Issue New Retainer / Invoice' });

    await dialog.locator('input[type="text"]').last().fill('');
    await dialog.locator('input[type="number"]').fill('0');
    await dialog.getByRole('button', { name: 'Issue Invoice' }).click();
    await expect(dialog.getByText('Invoice description is required.')).toBeVisible();
    await expect(dialog.getByText('Subtotal amount must be greater than 0.')).toBeVisible();

    await dialog.locator('input[type="text"]').last().fill(`E2E Validated Invoice ${Date.now()}`);
    await dialog.locator('input[type="number"]').fill('12500');
    const [res] = await Promise.all([
      page.waitForResponse((r) => r.url().endsWith('/api/invoices') && r.request().method() === 'POST'),
      dialog.getByRole('button', { name: 'Issue Invoice' }).click(),
    ]);
    expect(res.ok()).toBeTruthy();
    const createdInvoice = (await res.json()).invoice;

    await page.request.delete(`/api/invoices?id=${createdInvoice.id}`);
  });

  test('9. Projects module validates Create New Project form', async ({ page }) => {
    await loginAs(page, TEST_USERS.superAdmin.email);
    await page.goto('/projects');
    await page.waitForLoadState('networkidle');

    await page.getByRole('button', { name: /New Project/i }).click();
    const dialog = page.getByRole('dialog', { name: 'Create New Project' });

    await dialog.locator('input[type="number"]').fill('0');
    await dialog.locator('input[type="date"]').fill('');
    await dialog.getByRole('button', { name: 'Create Project' }).click();
    await expect(dialog.getByText('Project name is required.')).toBeVisible();
    await expect(dialog.getByText('Project budget must be greater than 0.')).toBeVisible();
    await expect(dialog.getByText('Target date is required.')).toBeVisible();

    const projectName = `E2E Validated Project ${Date.now()}`;
    await dialog.getByPlaceholder(/Core System Implementation/i).fill(projectName);
    await dialog.locator('input[type="number"]').fill('95000');
    await dialog.locator('input[type="date"]').fill('2027-03-15');
    const [res] = await Promise.all([
      page.waitForResponse((r) => r.url().endsWith('/api/projects') && r.request().method() === 'POST'),
      dialog.getByRole('button', { name: 'Create Project' }).click(),
    ]);
    expect(res.ok()).toBeTruthy();
    const createdProject = (await res.json()).project;

    await page.request.delete(`/api/projects?id=${createdProject.id}`);
  });

  test('10. Team module validates Onboard New Employee form', async ({ page }) => {
    await loginAs(page, TEST_USERS.superAdmin.email);
    await page.goto('/team');
    await page.waitForLoadState('networkidle');

    await page.getByRole('button', { name: /Onboard Employee/i }).click();
    const dialog = page.getByRole('dialog', { name: 'Onboard New Employee' });

    // Empty submit
    await dialog.getByRole('button', { name: 'Onboard & Save Employee' }).click();
    await expect(dialog.getByText('Employee full name is required.')).toBeVisible();
    await expect(dialog.getByText('Work email address is required.')).toBeVisible();

    // Invalid email and phone
    const suffix = Date.now().toString().slice(-6);
    await dialog.getByPlaceholder('e.g. Rahul Sharma').fill(`Ananya Rao ${suffix}`);
    await dialog.getByPlaceholder('e.g. rahul.sharma@company.com').fill('bad-email');
    await dialog.getByPlaceholder('+91 98765 43210').fill('12');
    await dialog.getByRole('button', { name: 'Onboard & Save Employee' }).click();
    await expect(dialog.getByText('Please enter a valid work email address.')).toBeVisible();
    await expect(dialog.getByText('Please enter a valid phone number (7-15 digits).')).toBeVisible();

    // Valid submit
    await dialog.getByPlaceholder('e.g. rahul.sharma@company.com').fill(`ananya.${suffix}@company.com`);
    await dialog.getByPlaceholder('+91 98765 43210').fill('+91 98765 11223');
    const [res] = await Promise.all([
      page.waitForResponse((r) => r.url().endsWith('/api/team') && r.request().method() === 'POST'),
      dialog.getByRole('button', { name: 'Onboard & Save Employee' }).click(),
    ]);
    expect(res.ok()).toBeTruthy();
    const createdEmployee = (await res.json()).employee;

    await page.request.delete(`/api/team?id=${createdEmployee.id}`);
  });

  test('11. Client Portal Stripe Checkout validates cardholder, card number, expiry, and CVC', async ({ page }) => {
    await loginAs(page, TEST_USERS.clientUser.email);
    await page.goto('/portal/invoices');
    await page.waitForLoadState('networkidle');

    const payBtn = page.getByRole('button', { name: /Pay with Card \/ ACH/i }).first();
    if (await payBtn.count()) {
      await payBtn.click();
      const dialog = page.getByRole('dialog', { name: 'Secure Stripe Checkout' });
      await expect(dialog).toBeVisible();

      const inputs = dialog.locator('form input');
      await inputs.nth(0).fill('');
      await inputs.nth(1).fill('1234');
      await inputs.nth(2).fill('19/28');
      await inputs.nth(3).fill('1');
      await dialog.getByRole('button', { name: /Confirm & Pay/i }).click();

      await expect(dialog.getByText('Cardholder name is required.')).toBeVisible();
      await expect(dialog.getByText('Please enter a valid 13-19 digit card number.')).toBeVisible();
      await expect(dialog.getByText('Use MM/YY format (e.g. 12/28).')).toBeVisible();
      await expect(dialog.getByText('CVC must be 3 or 4 digits.')).toBeVisible();
      await dialog.getByRole('button', { name: 'Cancel' }).click();
    }
  });
});
