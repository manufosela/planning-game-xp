/**
 * Smoke: every page loads for a signed-in admin without page or console errors.
 */
import { test, expect } from './fixtures.js';
import { E2E_PROJECT } from './demo-admin.js';

const PAGES = ['/projects', '/dashboard', `/adminproject?projectId=${E2E_PROJECT}`, '/sprintview', '/proposals', '/wip', '/board', '/cleanview', '/global-config'];

for (const path of PAGES) {
  test(`${path} loads without errors`, async ({ page, appIssues }) => {
    await page.goto(path);
    await page.waitForLoadState('networkidle');
    expect(appIssues).toEqual([]);
  });
}

test('projects page lists the e2e project', async ({ page }) => {
  await page.goto('/projects');
  await expect(page.getByText(E2E_PROJECT).first()).toBeVisible();
});
