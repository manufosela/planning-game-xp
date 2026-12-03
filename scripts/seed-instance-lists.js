#!/usr/bin/env node
/**
 * Seed the /data lists every instance needs, only where they are missing (PLN-BUG-0132).
 *
 * Usage: node scripts/seed-instance-lists.js <instance> [--apply]
 *   Without --apply it only reports what is missing. Existing lists are never overwritten.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { REQUIRED_INSTANCE_LISTS, findMissingInstanceLists } from '../public/js/constants/required-instance-lists.js';

const require = createRequire(import.meta.url);
const admin = require('firebase-admin');
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const instance = process.argv.slice(2).find((arg) => !arg.startsWith('--'));
const apply = process.argv.includes('--apply');
// An instance is a folder name: no path separators or dots, so it cannot escape planning-game-instances/.
if (!instance || !/^[a-z0-9][a-z0-9_-]*$/i.test(instance)) {
  console.error('Usage: node scripts/seed-instance-lists.js <instance> [--apply]  (instance = folder name)');
  process.exit(1);
}

const instanceDir = path.join(ROOT, 'planning-game-instances', instance);
const env = fs.readFileSync(path.join(instanceDir, '.env.dev'), 'utf8');
const databaseURL = env.match(/^PUBLIC_FIREBASE_DATABASE_URL=["']?([^"'\n]+)/m)?.[1];
if (!databaseURL) {
  throw new Error(`PUBLIC_FIREBASE_DATABASE_URL not found in planning-game-instances/${instance}/.env.dev`);
}

admin.initializeApp({
  credential: admin.credential.cert(require(path.join(instanceDir, 'serviceAccountKey.json'))),
  databaseURL
});
const db = admin.database();

const missing = findMissingInstanceLists((await db.ref('/data').once('value')).val());
if (missing.length === 0) {
  console.log(`${instance}: all required lists are present`);
  process.exit(0);
}

console.log(`${instance}: missing ${missing.join(', ')}`);
if (!apply) {
  console.log('Dry run. Run again with --apply to write them.');
  process.exit(0);
}

// Multi-path update: writes only the missing lists, leaves every sibling untouched.
await db.ref('/data').update(Object.fromEntries(missing.map((listPath) => [listPath, REQUIRED_INSTANCE_LISTS[listPath]])));
console.log(`${instance}: seeded ${missing.join(', ')}`);
process.exit(0);
