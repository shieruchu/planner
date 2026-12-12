import { describe, expect, it } from 'vitest';
import type { LongTask, Task } from '../types';
import {
  addDeadlineTask,
  addLongTask,
  deleteTaskById,
  moveStepById,
  shiftLongById,
  toggleDeadlineById,
  toggleStepById,
  updateLongTask,
} from './taskOps';

const CREATED = '2026-11-20T07:14:05.512Z';

const longTask = (): LongTask => ({
  id: 'l1',
  kind: 'long',
  title: 'Birthday prep',
  start: '2026-11-10',
  end: '2026-11-12',
  steps: [
    { id: 's1', title: 'Book venue', date: '2026-11-10', done: false },
    { id: 's2', title: 'Send invites', date: '2026-11-11', done: false },
    { id: 's3', title: 'Buy cake', date: '2026-11-12', done: false },
  ],
  createdAt: CREATED,
});

describe('taskOps', () => {
  it('adds a deadline with and without a time', () => {
    const plain = addDeadlineTask([], 'Call mom', '2026-12-12');
    expect(plain).toHaveLength(1);
    expect(plain[0]).not.toHaveProperty('time');

    const timed = addDeadlineTask([], 'Dentist', '2026-12-12', '09:00');
    expect(timed[0]).toMatchObject({ kind: 'deadline', time: '09:00' });
  });

  it('adds a long task and keeps the finished step on the end date when empty', () => {
    const tasks = addLongTask([], 'Trip', '2026-12-12', '2026-12-14', []);
    const [task] = tasks as LongTask[];
    expect(task.steps).toHaveLength(1);
    expect(task.steps[0].title).toBe('Finish Trip');
    expect(task.steps[0].date).toBe('2026-12-14');
  });

  it('toggles deadlines and steps without touching other tasks', () => {
    const tasks: Task[] = [longTask(), addDeadlineTask([], 'Dentist', '2026-12-12')[0]];
    const afterToggle = toggleDeadlineById(tasks, tasks[1].id);
    expect(afterToggle[1]).toMatchObject({ done: true });

    const afterStep = toggleStepById(tasks, 'l1', 's2');
    const long = afterStep[0] as LongTask;
    expect(long.steps.filter((step) => step.done)).toHaveLength(1);
    expect(long.steps[1].done).toBe(true);
  });

  it('keeps done flags by index when the step count is unchanged', () => {
    const task = longTask();
    task.steps[1].done = true;
    const updated = updateLongTask(
      [task],
      'l1',
      'Birthday prep',
      '2026-11-10',
      '2026-11-12',
      ['Book venue', 'Send invites', 'Buy cake'],
    );
    const next = updated[0] as LongTask;
    expect(next.steps.map((step) => step.done)).toEqual([false, true, false]);
    expect(next.steps.map((step) => step.id)).toEqual(['s1', 's2', 's3']);
  });

  it('clamps nothing itself: moveStepById writes the date the dnd layer passed', () => {
    const moved = moveStepById([longTask()], 'l1', 's2', '2026-11-12');
    const step = (moved[0] as LongTask).steps.find((item) => item.id === 's2');
    expect(step?.date).toBe('2026-11-12');
  });

  it('shifts a long task and all its steps together', () => {
    const shifted = shiftLongById([longTask()], 'l1', 2)[0] as LongTask;
    expect(shifted.start).toBe('2026-11-12');
    expect(shifted.end).toBe('2026-11-14');
    expect(shifted.steps[0].date).toBe('2026-11-12');
  });

  it('deletes by id', () => {
    const tasks = addLongTask([], 'Trip', '2026-12-12', '2026-12-14', []);
    expect(deleteTaskById(tasks, tasks[0].id)).toEqual([]);
  });
});
