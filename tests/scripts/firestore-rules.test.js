/**
 * PLN-BUG-0130: the Firestore rules deployed to every instance must be a
 * tracked file that lets allowed users advance the card id counters.
 * Before, firebase.json pointed at an untracked per-instance symlink and the
 * live rules denied every client write, so cards could only be created by the MCP.
 */
import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const root = path.resolve(__dirname, '../..');
const firebaseJson = JSON.parse(fs.readFileSync(path.join(root, 'firebase.json'), 'utf8'));
const rulesFile = firebaseJson.firestore.rules;

describe('Firestore rules deployed to every instance', () => {
  it('should come from a tracked file, not a per-instance symlink', () => {
    const fullPath = path.join(root, rulesFile);
    expect(fs.lstatSync(fullPath).isSymbolicLink()).toBe(false);
    const tracked = execFileSync('git', ['ls-files', '--error-unmatch', rulesFile], { cwd: root }).toString().trim();
    expect(tracked).toBe(rulesFile);
  });

  it('should let allowed users read and advance projectCounters', () => {
    const rules = fs.readFileSync(path.join(root, rulesFile), 'utf8');
    const counters = rules.slice(rules.indexOf('match /projectCounters/'));
    expect(counters).toMatch(/allow read: if isAllowedUser\(\)/);
    expect(counters).toMatch(/allow create: if isAllowedUser\(\)\s*&& request\.resource\.data\.keys\(\)\.hasOnly\(\['lastId'\]\)/);
    expect(counters).toMatch(/allow update: if isAllowedUser\(\)\s*&& request\.resource\.data\.diff\(resource\.data\)\.affectedKeys\(\)\.hasOnly\(\['lastId'\]\)/);
    expect(counters).toMatch(/request\.resource\.data\.lastId >= resource\.data\.lastId/);
    expect(rules).toMatch(/request\.auth\.token\.allowed == true/);
  });

  it('should keep every other path closed and carry no client-specific emails', () => {
    const rules = fs.readFileSync(path.join(root, rulesFile), 'utf8');
    expect(rules).toMatch(/match \/\{document=\*\*\}\s*\{\s*allow read, write: if false;/);
    expect(rules).not.toMatch(/@[a-z0-9-]+\\?\.[a-z]+/i);
  });
});
