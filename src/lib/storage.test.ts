import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { DeadlineTask, LongTask, Task } from '../types';
import { isValidIso } from './dates';
import { STORAGE_KEY, loadTasks, parseTaskList, parseTasks, saveTasks } from './storage';

const CREATED = '2026-11-20T07:14:05.512Z';

const deadline = (over: Partial<DeadlineTask> = {}): DeadlineTask => ({
  id: 'd1',
  kind: 'deadline',
  title: 'Dentist',
  date: '2026-12-12',
  done: false,
  createdAt: CREATED,
  ...over,
});

const longTask = (over: Partial<LongTask> = {}): LongTask => ({
  id: 'l1',
  kind: 'long',
  title: 'Birthday prep',
  start: '2026-11-10',
  end: '2026-11-19',
  steps: [
    { id: 's1', title: 'Book venue', date: '2026-11-10', done: false },
    { id: 's2', title: 'Send invites', date: '2026-11-19', done: true },
  ],
  createdAt: CREATED,
  ...over,
});

const wrap = (tasks: unknown, version = 1) => JSON.stringify({ version, tasks });

beforeEach(() => {
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  vi.spyOn(console, 'info').mockImplementation(() => {});
});

describe('parseTasks', () => {
  it('accepts the stored schema and an empty task list', () => {
    expect(parseTasks(wrap([deadline(), longTask()]))).toHaveLength(2);
    expect(parseTasks(wrap([]))).toEqual([]);
  });

  it('keeps an optional time, rejects malformed times', () => {
    const parsed = parseTasks(wrap([deadline({ time: '09:30' })]));
    expect(parsed?.[0]).toMatchObject({ kind: 'deadline', time: '09:30' });
    expect(parseTasks(wrap([deadline({ time: '9:30' })]))).toBeNull();
    expect(parseTasks(wrap([deadline({ time: '24:00' })]))).toBeNull();
    expect(parseTasks(wrap([deadline({ time: '' })]))).toBeNull();
  });

  it('rejects a foreign version, broken JSON and a non-array task list', () => {
    expect(parseTasks(wrap([], 2))).toBeNull();
    expect(parseTasks('{ broken')).toBeNull();
    expect(parseTasks(JSON.stringify({ version: 1, tasks: 'nope' }))).toBeNull();
    expect(parseTasks(null)).toBeNull();
  });

  it('rejects the whole batch when one task is invalid', () => {
    expect(parseTasks(wrap([deadline(), { kind: 'deadline', title: 'No id' }]))).toBeNull();
    expect(parseTasks(wrap([deadline(), deadline({ date: '2026-02-30' })]))).toBeNull();
  });

  it('rejects a long task whose range is inverted', () => {
    expect(parseTasks(wrap([longTask({ start: '2026-11-19', end: '2026-11-10' })]))).toBeNull();
  });
});

describe('parseTaskList', () => {
  it('validates a bare task array used by the cloud document', () => {
    expect(parseTaskList([])).toEqual([]);
    expect(parseTaskList([deadline(), longTask()])).toHaveLength(2);
    expect(parseTaskList([deadline({ time: '09:30' })])).toHaveLength(1);
  });

  it('rejects non-arrays and invalid tasks', () => {
    expect(parseTaskList(null)).toBeNull();
    expect(parseTaskList('[]')).toBeNull();
    expect(parseTaskList([{ kind: 'deadline' }])).toBeNull();
  });
});

describe('loadTasks and saveTasks', () => {
  it('starts empty when the key is missing', () => {
    expect(loadTasks()).toEqual([]);
  });

  it('round-trips a saved set through localStorage', () => {
    const tasks: Task[] = [deadline({ time: '09:30' }), longTask()];
    saveTasks(tasks);
    expect(loadTasks()).toEqual(tasks);
  });

  it('removes exactly the old demo set once', () => {
    const legacy: Task[] = [
      deadline({ id: 'd1', title: 'Return library books', date: '2026-11-15' }),
      deadline({ id: 'd2', title: 'Submit essay', date: '2026-11-18' }),
      longTask({ id: 'l1', title: "Plan sister's birthday" }),
      longTask({ id: 'l2', title: 'Deep clean flat' }),
    ];
    window.localStorage.setItem(STORAGE_KEY, wrap(legacy));
    expect(loadTasks()).toEqual([]);
    expect(console.info).toHaveBeenCalledTimes(1);
  });

  it('keeps a set that contains anything beyond the old demo', () => {
    const legacy: Task[] = [
      deadline({ id: 'd1', title: 'Return library books' }),
      deadline({ id: 'd2', title: 'Submit essay' }),
      longTask({ id: 'l1', title: "Plan sister's birthday" }),
      longTask({ id: 'l2', title: 'Deep clean flat' }),
      deadline({ id: 'd3', title: 'My own task' }),
    ];
    window.localStorage.setItem(STORAGE_KEY, wrap(legacy));
    expect(loadTasks()).toHaveLength(5);
  });

  it('returns an empty set and warns for unreadable data', () => {
    window.localStorage.setItem(STORAGE_KEY, '{ nope');
    expect(loadTasks()).toEqual([]);
    expect(console.warn).toHaveBeenCalled();
  });
});

describe('storage helpers stay in sync', () => {
  it('uses the documented key and ISO dates', () => {
    expect(STORAGE_KEY).toBe('cute-planner:v1');
    expect(isValidIso(deadline().date)).toBe(true);
  });
});
