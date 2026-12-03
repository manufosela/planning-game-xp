/**
 * Every card type can be created and saved from the UI (PLN-BUG-0130, PLN-BUG-0131).
 */
import { test, expect, enableEditing } from './fixtures.js';
import { E2E_PROJECT, findE2eCard } from './demo-admin.js';

async function openNewCard(page, section, addButton) {
  await page.goto(`/adminproject?projectId=${E2E_PROJECT}`);
  await page.waitForLoadState('networkidle');
  await enableEditing(page);
  await page.locator(`#${section}Tab`).click();
  await page.locator(`#${addButton}`).click();
  return page.locator('app-modal').last();
}

async function saveAndExpectSaved(page, modal, title) {
  await modal.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(page.getByText('Card saved successfully!').first()).toBeVisible({ timeout: 20_000 });
  await expect.poll(() => findE2eCard(title), { timeout: 10_000 }).not.toBeNull();
}

test('a task with a full user story saves without AI, which stays disabled', async ({ page, appIssues }) => {
  const title = 'E2E task from the UI';
  const modal = await openNewCard(page, 'tasks', 'addTaskCard');
  await modal.locator('input.title').fill(title);
  await expect(modal.locator('.improve-ia-button')).toBeDisabled();
  await modal.getByPlaceholder('Ej: usuario de negocio').fill('usuario del e2e');
  await modal.getByPlaceholder('Ej: gestionar mis proyectos').fill('crear una tarea desde la interfaz');
  await modal.getByPlaceholder('Ej: optimizar el tiempo de entrega').fill('comprobar que se guarda');
  await saveAndExpectSaved(page, modal, title);
  expect(appIssues).toEqual([]);
});

for (const [section, addButton] of [['bugs', 'addBugCard'], ['qa', 'addQACard']]) {
  test(`a ${section} card saves from the UI`, async ({ page, appIssues }) => {
    const title = `E2E ${section} from the UI`;
    const modal = await openNewCard(page, section, addButton);
    await modal.locator('input').first().fill(title);
    await saveAndExpectSaved(page, modal, title);
    expect(appIssues).toEqual([]);
  });
}
