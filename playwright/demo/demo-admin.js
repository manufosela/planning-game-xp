/**
 * Admin access to the e2e instance (PLN-TSK-0368), with the service account kept in
 * planning-game-instances/ (gitignored). The test user signs in with a custom token: no password.
 */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const admin = require('firebase-admin');

// Only test instances: the e2e creates and deletes cards.
const ALLOWED_INSTANCES = new Set(['demo']);
export const E2E_INSTANCE = process.env.E2E_INSTANCE ?? 'demo';
export const E2E_PROJECT = process.env.E2E_PROJECT ?? 'TaskFlow';
export const E2E_USER = { uid: 'e2e-bot', email: 'e2e-bot@pgamexp-demo.test', name: 'E2E Bot' };
export const E2E_TITLE_PREFIX = 'E2E ';

const ENCODED_EMAIL = E2E_USER.email.replaceAll('@', '|').replaceAll('.', '!');

function initAdmin() {
  if (!ALLOWED_INSTANCES.has(E2E_INSTANCE)) {
    throw new Error(`E2E_INSTANCE "${E2E_INSTANCE}" is not a test instance (allowed: ${[...ALLOWED_INSTANCES]})`);
  }
  if (admin.apps.length) return admin;
  const instanceDir = path.resolve('planning-game-instances', E2E_INSTANCE);
  const env = fs.readFileSync(path.join(instanceDir, '.env.dev'), 'utf8');
  const databaseURL = env.match(/^PUBLIC_FIREBASE_DATABASE_URL=["']?([^"'\n]+)/m)?.[1];
  if (!databaseURL) throw new Error(`PUBLIC_FIREBASE_DATABASE_URL missing in ${E2E_INSTANCE}/.env.dev`);
  admin.initializeApp({
    credential: admin.credential.cert(require(path.join(instanceDir, 'serviceAccountKey.json'))),
    databaseURL
  });
  return admin;
}

/** Create the test user (idempotent) as admin of the e2e project. */
export async function ensureE2eUser() {
  const sdk = initAdmin();
  await sdk.auth().getUser(E2E_USER.uid).catch(() => sdk.auth().createUser({
    uid: E2E_USER.uid, email: E2E_USER.email, emailVerified: true, displayName: E2E_USER.name
  }));
  await sdk.auth().setCustomUserClaims(E2E_USER.uid, { allowed: true, isAppAdmin: true });
  const db = sdk.database();
  const admins = (await db.ref('/data/userAdminEmails').once('value')).val() ?? [];
  const adminList = Array.isArray(admins) ? admins : Object.values(admins);
  if (!adminList.includes(E2E_USER.email)) await db.ref('/data/userAdminEmails').set([...adminList, E2E_USER.email]);
  await db.ref().update({
    [`/data/allowedUsers/${ENCODED_EMAIL}`]: true,
    [`/data/projectsByUser/${ENCODED_EMAIL}`]: 'All',
    '/data/developers/dev_e2e': { name: E2E_USER.name, email: E2E_USER.email, active: true },
    '/data/stakeholders/stk_e2e': { name: E2E_USER.name, email: E2E_USER.email, active: true },
    [`/users/${ENCODED_EMAIL}/name`]: E2E_USER.name,
    [`/users/${ENCODED_EMAIL}/email`]: E2E_USER.email,
    [`/users/${ENCODED_EMAIL}/developerId`]: 'dev_e2e',
    [`/users/${ENCODED_EMAIL}/stakeholderId`]: 'stk_e2e',
    [`/users/${ENCODED_EMAIL}/projects/${E2E_PROJECT}`]: { developer: true, stakeholder: true }
  });
}

export function mintE2eToken() {
  return initAdmin().auth().createCustomToken(E2E_USER.uid);
}

/** @returns {Promise<object|null>} the e2e project card with that title, read from the database */
export async function findE2eCard(title) {
  const sections = (await initAdmin().database().ref(`/cards/${E2E_PROJECT}`).once('value')).val() ?? {};
  return Object.values(sections).flatMap((cards) => Object.values(cards ?? {})).find((card) => card?.title === title) ?? null;
}

/** Delete every card of the e2e project whose title starts with the e2e prefix. */
export async function deleteE2eCards() {
  const db = initAdmin().database();
  const sections = (await db.ref(`/cards/${E2E_PROJECT}`).once('value')).val() ?? {};
  const removals = Object.entries(sections).flatMap(([section, cards]) => Object.entries(cards ?? {})
    .filter(([, card]) => card?.title?.startsWith(E2E_TITLE_PREFIX))
    .map(([key]) => `/cards/${E2E_PROJECT}/${section}/${key}`));
  if (removals.length) await db.ref().update(Object.fromEntries(removals.map((p) => [p, null])));
  return removals.length;
}
