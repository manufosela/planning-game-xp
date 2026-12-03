/**
 * PLN-BUG-0132: an instance without /data/statusList or /data/bugpriorityList
 * shows an empty status select. These are the lists every instance needs.
 */
import { describe, expect, it } from 'vitest';
import {
  REQUIRED_INSTANCE_LISTS,
  findMissingInstanceLists,
  missingInstanceListsMessage
} from '../../public/js/constants/required-instance-lists.js';

const complete = {
  statusList: {
    'task-card': REQUIRED_INSTANCE_LISTS['statusList/task-card'],
    'bug-card': REQUIRED_INSTANCE_LISTS['statusList/bug-card']
  },
  bugpriorityList: REQUIRED_INSTANCE_LISTS.bugpriorityList
};

describe('REQUIRED_INSTANCE_LISTS', () => {
  it('should hold the canonical task and bug flows and the six bug priorities', () => {
    expect(Object.keys(REQUIRED_INSTANCE_LISTS['statusList/task-card']))
      .toEqual(['To Do', 'In Progress', 'To Validate', 'Done&Validated', 'Blocked']);
    expect(Object.keys(REQUIRED_INSTANCE_LISTS['statusList/bug-card']))
      .toEqual(['Created', 'In Progress', 'Fixed', 'Done&Validated', 'Rejected']);
    expect(Object.keys(REQUIRED_INSTANCE_LISTS.bugpriorityList)).toHaveLength(6);
  });
});

describe('findMissingInstanceLists', () => {
  it('should report nothing when every list exists', () => {
    expect(findMissingInstanceLists(complete)).toEqual([]);
  });

  it('should report every list of an empty /data', () => {
    expect(findMissingInstanceLists({})).toEqual(['statusList/task-card', 'statusList/bug-card', 'bugpriorityList']);
    expect(findMissingInstanceLists(null)).toHaveLength(3);
  });

  it('should name the missing lists and the fix in the user message', () => {
    const message = missingInstanceListsMessage(['statusList/task-card', 'bugpriorityList']);
    expect(message).toContain('/data/statusList/task-card, /data/bugpriorityList');
    expect(message).toContain('scripts/seed-instance-lists.js');
  });

  it('should treat an empty object or an empty string as missing', () => {
    const data = { ...complete, statusList: { 'task-card': {}, 'bug-card': complete.statusList['bug-card'] }, bugpriorityList: '' };
    expect(findMissingInstanceLists(data)).toEqual(['statusList/task-card', 'bugpriorityList']);
  });
});
