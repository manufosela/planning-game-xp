import { deleteE2eCards, ensureE2eUser, E2E_INSTANCE } from './demo-admin.js';

export default async function globalSetup() {
  await ensureE2eUser();
  const removed = await deleteE2eCards();
  console.log(`[e2e] instance ${E2E_INSTANCE} ready (${removed} leftover e2e cards removed)`);
}
