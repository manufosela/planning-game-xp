/**
 * Lists under /data that every instance needs (PLN-BUG-0132).
 * Without them the task and bug status selects and the bug priority select are empty.
 * Values are the canonical ones of the manufosela and tribbu instances.
 * Seeded by scripts/seed-instance-lists.js; checked at app start by FirebaseService.
 */
export const REQUIRED_INSTANCE_LISTS = Object.freeze({
  'statusList/task-card': { 'To Do': 1, 'In Progress': 2, 'To Validate': 3, 'Done&Validated': 5, 'Blocked': 6 },
  'statusList/bug-card': { 'Created': 1, 'In Progress': 2, 'Fixed': 3, 'Done&Validated': 4, 'Rejected': 5 },
  'bugpriorityList': {
    'Application Blocker': 1,
    'Department Blocker': 2,
    'Individual Blocker': 3,
    'User Experience Issue': 4,
    'Workflow Improvement': 5,
    'Workaround Available Issue': 6
  }
});

/**
 * @param {string[]} missing - list paths returned by findMissingInstanceLists
 * @returns {string} message for the user, naming the lists and how to fix it
 */
export function missingInstanceListsMessage(missing) {
  const paths = missing.map((listPath) => `/data/${listPath}`).join(', ');
  return `Faltan listas de configuración en esta instancia (${paths}): los selects de estado o prioridad saldrán vacíos. Un administrador debe ejecutar scripts/seed-instance-lists.js.`;
}

/**
 * @param {object|null} data - the /data node (or the part of it holding the lists)
 * @returns {string[]} required list paths (relative to /data) that are missing or empty
 */
export function findMissingInstanceLists(data) {
  return Object.keys(REQUIRED_INSTANCE_LISTS).filter((path) => {
    const value = path.split('/').reduce((node, key) => node?.[key], data);
    return !value || typeof value !== 'object' || Object.keys(value).length === 0;
  });
}
