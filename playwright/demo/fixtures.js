/**
 * Playwright fixtures for the demo e2e (PLN-TSK-0368).
 * `page` arrives signed in as the e2e user, with demo mode off in this tab
 * and every console error, page error and app toast recorded in `appIssues`.
 */
import { test as base, expect } from '@playwright/test';
import { E2E_PROJECT, mintE2eToken } from './demo-admin.js';

// Dev-server and demo-instance noise that says nothing about the app.
const NOISE = [/Outdated Optimize Dep/, /dev-toolbar/, /\.vite\/deps/, /%cAstro/, /vapidKey/, /firebasestorage/, /Error al cargar los archivos/, /ERR_ABORTED/, /ERR_NETWORK_CHANGED/];
// App modules, imported inside the page (served by the dev server).
const MODULES = {
  config: '/firebase-config.js',
  auth: 'https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js',
  demo: '/js/services/demo-mode-service.js'
};

/** Runs in the page: log every toast so failed saves cannot pass silently. */
function reportToasts() {
  const log = (node) => console.log(`[NOTIFY] ${node.type}: ${node.message}`);
  new MutationObserver((mutations) => {
    for (const node of mutations.flatMap((m) => [...m.addedNodes])) {
      // Lit component: log once its properties are rendered (plain elements resolve at once).
      if (node.tagName === 'SLIDE-NOTIFICATION') Promise.resolve(node.updateComplete).then(() => log(node));
    }
  }).observe(document, { childList: true, subtree: true });
}

export const test = base.extend({
  appIssues: async ({ page }, use) => {
    const issues = [];
    const record = (text) => { if (!NOISE.some((re) => re.test(text))) issues.push(text); };
    page.on('pageerror', (error) => record(`pageerror: ${error.message}`));
    page.on('console', (msg) => {
      // "Failed to load resource" carries no URL; requestfailed below reports it with one.
      if (msg.type() === 'error' && !msg.text().startsWith('Failed to load resource')) record(`console.error: ${msg.text()}`);
      if (msg.text().startsWith('[NOTIFY] error')) record(msg.text());
    });
    page.on('requestfailed', (request) => record(`requestfailed: ${request.url()} ${request.failure()?.errorText}`));
    page.on('response', (response) => { if (response.status() >= 400) record(`http ${response.status()}: ${response.url()}`); });
    await use(issues);
  },

  page: async ({ page }, use) => {
    await page.addInitScript(reportToasts);
    const token = await mintE2eToken();
    await page.goto('/');
    await page.evaluate(async ({ customToken, modules }) => {
      const { app } = await import(modules.config);
      const { getAuth, signInWithCustomToken } = await import(modules.auth);
      // One retry for a transient auth/network-request-failed; any other error fails the test.
      await signInWithCustomToken(getAuth(app), customToken).catch((error) => {
        if (error.code !== 'auth/network-request-failed') throw error;
        return signInWithCustomToken(getAuth(app), customToken);
      });
    }, { customToken: token, modules: MODULES });
    await expect(page.getByText('Signed in as E2E Bot')).toBeVisible({ timeout: 20000 });
    await use(page);
  }
});

/**
 * The demo instance blocks every save from the UI. Turn demo mode off in this tab and
 * run the counter sync the app skips in demo mode, so new card ids do not collide.
 */
export async function enableEditing(page) {
  await page.waitForFunction(() => typeof globalThis.syncProjectCounters === 'function');
  await page.evaluate(async ({ projectId, modules }) => {
    const { demoModeService } = await import(modules.demo);
    demoModeService._config = { ...demoModeService._config, enabled: false };
    await globalThis.syncProjectCounters(projectId);
  }, { projectId: E2E_PROJECT, modules: MODULES });
}

export { expect } from '@playwright/test';
