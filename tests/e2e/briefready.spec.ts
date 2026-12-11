import { expect, test } from '@playwright/test';

test.describe('BriefReady complete end-to-end user journey', () => {
  test('homepage renders and developer -> client -> approval -> delivery flow works end-to-end', async ({
    browser,
    page,
  }) => {
    test.setTimeout(60000);
    const consoleErrors: string[] = [];
    page.on('pageerror', (err) => consoleErrors.push(err.message));
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });

    // 1. Homepage & hero check + global ambient background verification
    await page.goto('/');
    await expect(
      page.getByRole('heading', { name: 'Turn vague requests into clear projects.' })
    ).toBeVisible();
    await expect(page.getByText('One vague message can create weeks of confusion.')).toBeVisible();
    await expect(page.getByText('Start every project with clarity.')).toBeVisible();
    await expect(page.locator('.ambient-cloud-a').first()).toBeAttached();

    // Verify forgot-password and login pages also carry the global background without blocking inputs
    await page.goto('/forgot-password');
    await expect(page.locator('.ambient-cloud-a').first()).toBeAttached();
    await expect(page.locator('#fp-email')).toBeEditable();

    await page.goto('/login');
    await expect(page.locator('.ambient-cloud-a').first()).toBeAttached();
    await expect(page.locator('#login-email')).toBeEditable();

    await page.goto('/');

    // Verify mobile responsiveness without horizontal overflow on homepage
    await page.setViewportSize({ width: 390, height: 844 });
    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 2
    );
    expect(hasOverflow).toBe(false);
    await page.setViewportSize({ width: 1280, height: 800 });

    // 2. Developer registers
    const devEmail = `e2e-dev-${Date.now()}@briefready.test`;
    await page.goto('/register');
    await page.fill('#reg-name', 'Taylor Reed');
    await page.fill('#reg-email', devEmail);
    await page.fill('#reg-password', 'StrongPass123!');
    await page.click('button[type="submit"]');

    await page.waitForSelector('text=Continue to workspace');
    await page.click('text=Continue to workspace');
    await expect(page).toHaveURL(/\/dashboard/);

    // 3. Create project & analyse request
    await page.goto('/dashboard/projects/new');
    await page.fill('#np-name', 'E2E Candle Storefront');
    await page.fill('#np-client', 'Jordan Lee');
    const clientEmail = `e2e-client-${Date.now()}@briefready.test`;
    await page.fill('#np-email', clientEmail);
    await page.fill(
      '#np-req',
      'Build me a modern e-commerce website quickly. We sell handmade soy candles and need an online shop with a product page and checkout.'
    );
    await page.click('button:has-text("Analyse Request")');

    await expect(page).toHaveURL(/\/dashboard\/projects\/[\w-]+\/requirements/);
    await expect(page.getByText('Requirement Analysis v1')).toBeVisible();
    await expect(page.getByText('Confirmed', { exact: false }).first()).toBeVisible();

    // Publish draft questions
    const publishBtn = page.locator('button:has-text("Publish")').first();
    await publishBtn.click();
    await expect(page.getByText('question(s) published')).toBeVisible();

    // Extract project ID from URL
    const projUrl = page.url();
    const projectId = projUrl.match(/\/projects\/([\w-]+)\//)?.[1];
    expect(projectId).toBeTruthy();

    // 4. Generate client invitation link
    await page.goto(`/dashboard/projects/${projectId}/collaboration`);
    await page.fill('#inv-email', clientEmail);
    await page.click('button:has-text("Generate invitation link")');
    await expect(page.getByText('Invitation Ready')).toBeVisible();
    const inviteInput = page.locator('input[readonly]').first();
    const inviteUrl = await inviteInput.inputValue();
    expect(inviteUrl).toContain('/invite/');

    // 5. Client joins in an isolated browser context & answers a question
    const clientContext = await browser.newContext();
    const clientPage = await clientContext.newPage();
    await clientPage.goto(inviteUrl.replace(/^https?:\/\/[^/]+/, ''));
    await expect(clientPage.getByText('E2E Candle Storefront')).toBeVisible();
    await clientPage.click('text=Create account to join');
    await clientPage.fill('#reg-name', 'Jordan Lee');
    await clientPage.fill('#reg-password', 'ClientPass123!');
    await clientPage.click('button[type="submit"]');
    await clientPage.waitForURL(new RegExp(`/invite/`), { timeout: 15000 });
    await clientPage.click('text=Open invited project');

    await expect(clientPage).toHaveURL(new RegExp(`/portal/projects/${projectId}`));

    // Answer the first published question
    const answerInput = clientPage.locator('input[placeholder*="Write your clear answer"]').first();
    await answerInput.fill('We need 5 pages and target launch date is May 20.');
    await clientPage.locator('button:has-text("Submit answer")').first().click();
    await expect(clientPage.getByText('Answer saved and shared')).toBeVisible();

    // 6. Developer re-analyses with answers, edits brief, publishes for approval & approves
    await page.goto(`/dashboard/projects/${projectId}/requirements`);
    await page.click('button:has-text("Re-analyse with Answers")');
    await expect(page.getByText('Requirement Analysis v2')).toBeVisible();

    await page.fill('#brief-timeline', 'May 20 launch');
    await page.click('button:has-text("Publish Brief for Approval")');
    await expect(page.getByText('published for scope approval')).toBeVisible();

    await page.click('button:has-text("Approve Scope (Developer)")');
    await expect(page.getByText('Developer Approved ✓').first()).toBeVisible();

    // 7. Client approves brief -> scope locks
    await clientPage.reload();
    await clientPage.click('button:has-text("Approve Project Brief")');
    await expect(clientPage.getByText('Scope approval recorded')).toBeVisible();

    // 8. Developer creates tasks & marks one Completed -> Client sees 50% progress
    await page.goto(`/dashboard/projects/${projectId}/tasks`);
    await page.fill('#t-title', 'Build product catalog');
    await page.click('button:has-text("Create task")');
    await expect(page.getByText('Build product catalog')).toBeVisible();

    await page.fill('#t-title', 'Configure Stripe checkout');
    await page.click('button:has-text("Create task")');
    await expect(page.getByText('Configure Stripe checkout')).toBeVisible();

    await page
      .locator('select[aria-label="Status for Build product catalog"]')
      .selectOption('Completed');
    await expect(page.getByText('50%', { exact: true }).first()).toBeVisible();

    // 9. Developer visits remaining workspace pages & uploads file; client sees shared file & background
    await page.goto('/dashboard');
    await expect(page.locator('.ambient-cloud-a').first()).toBeAttached();
    await page.goto('/dashboard/projects');
    await expect(page.locator('.ambient-cloud-a').first()).toBeAttached();
    await page.goto('/dashboard/tasks');
    await expect(page.locator('.ambient-cloud-a').first()).toBeAttached();
    await page.goto('/dashboard/settings');
    await expect(page.locator('.ambient-cloud-a').first()).toBeAttached();
    await page.goto(`/dashboard/projects/${projectId}`);
    await expect(page.locator('.ambient-cloud-a').first()).toBeAttached();

    await page.goto(`/dashboard/projects/${projectId}/files`);
    await page.setInputFiles('input[type="file"]', {
      name: 'scope-spec.pdf',
      mimeType: 'application/pdf',
      buffer: Buffer.from('%PDF-1.4 sample specification'),
    });
    await page.click('button:has-text("Upload file")');
    await expect(page.getByText('scope-spec.pdf')).toBeVisible();

    await clientPage.goto('/portal');
    await expect(clientPage.locator('.ambient-cloud-a').first()).toBeAttached();
    await clientPage.goto(`/portal/projects/${projectId}`);
    await expect(clientPage.getByText('50%', { exact: true })).toBeVisible();
    await expect(clientPage.getByText('scope-spec.pdf')).toBeVisible();
    await expect(clientPage.getByText('Developer-Only Recommendations')).toHaveCount(0);

    expect(consoleErrors).toEqual([]);
    await clientContext.close();
  });
});
