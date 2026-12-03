/**
 * A task goes To Do → In Progress → To Validate from the UI, with its acceptance
 * criteria written by hand (no AI on the instance).
 */
import { test, expect, enableEditing } from './fixtures.js';
import { E2E_PROJECT, E2E_USER, findE2eCard } from './demo-admin.js';

const TITLE = 'E2E lifecycle task';

async function editTask(page) {
  await page.locator('tr', { hasText: TITLE }).first().getByTitle('Editar').click();
  return page.locator('app-modal task-card').last();
}

async function moveTo(page, status) {
  const card = await editTask(page);
  await card.locator('select.status-select').selectOption(status);
  await card.locator('.save-button').click();
  await expect.poll(async () => (await findE2eCard(TITLE))?.status, { timeout: 15_000 }).toBe(status);
}

test('a task walks To Do → In Progress → To Validate', async ({ page, appIssues }) => {
  await page.goto(`/adminproject?projectId=${E2E_PROJECT}`);
  await page.waitForLoadState('networkidle');
  await enableEditing(page);
  await page.locator('#tasksTab').click();
  await page.locator('#addTaskCard').click();

  const card = page.locator('app-modal task-card').last();
  await card.locator('input.title').fill(TITLE);
  await card.locator('select.points-select').nth(0).selectOption('3');
  await card.locator('select.points-select').nth(1).selectOption('2');
  await card.locator('select').filter({ hasText: 'Sin asignar' }).first().selectOption({ label: E2E_USER.name });
  await card.locator('select').filter({ hasText: 'Sin validator' }).first().selectOption({ label: E2E_USER.name });
  await card.locator('select').filter({ hasText: 'Sin épica' }).first().selectOption({ index: 1 });
  await card.locator('select').filter({ hasText: 'No Sprint' }).first().selectOption({ index: 1 });
  await card.locator('.save-button').click();
  await expect.poll(async () => (await findE2eCard(TITLE))?.status, { timeout: 15_000 }).toBe('To Do');

  const edited = await editTask(page);
  await edited.locator('#tab-acceptanceCriteria').click();
  await edited.getByLabel('Editar escenario').first().click();
  await page.getByPlaceholder('Describe el contexto inicial...').last().fill('una tarea creada por el e2e');
  await page.getByPlaceholder('Describe la acción ejecutada...').last().fill('se mueve de estado');
  await page.getByPlaceholder('Describe el resultado esperado...').last().fill('el estado queda guardado');
  await page.getByRole('button', { name: /Guardar/ }).last().click();
  await edited.locator('.save-button').click();
  await expect.poll(async () => (await findE2eCard(TITLE))?.acceptanceCriteriaStructured?.[0]?.given, { timeout: 15_000 })
    .toBe('una tarea creada por el e2e');

  await moveTo(page, 'In Progress');
  await moveTo(page, 'To Validate');
  expect(appIssues).toEqual([]);
});
