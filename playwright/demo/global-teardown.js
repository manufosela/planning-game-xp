import { deleteE2eCards } from './demo-admin.js';

export default async function globalTeardown() {
  console.log(`[e2e] ${await deleteE2eCards()} e2e cards removed`);
}
