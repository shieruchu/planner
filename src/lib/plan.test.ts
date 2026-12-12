import { describe, expect, it } from 'vitest';
import type { DeadlineTask, LongTask, Task } from '../types';
import {
  buildDayIndex,
  buildWeekBands,
  collectOverdue,
  collectOverdueDays,
  distributeSteps,
  groupStepsByTask,
  taskProgress,
} from './plan';

const CREATED = '2026-11-20T07:14:05.512Z';

function deadline(id: string, date: string, title: string, extra: Partial<DeadlineTask> = {}): DeadlineTask {
  return { id, kind: 'deadline', title, date, done: false, createdAt: CREATED, ...extra };
}

function longTask(id: string, start: string, end: string, title: string, dates: string[]): LongTask {
  return {
    id,
    kind: 'long',
    title,
    start,
    end,
    steps: dates.map((date, index) => ({
      id: `${id}-step-${index}`,
      title: `Step ${index + 1}`,
      date,
      done: false,
    })),
    createdAt: CREATED,
  };
}

describe('distributeSteps', () => {
  it('spreads five steps over ten days to the ends of the range', () => {
    const titles = ['Book venue', 'Send invites', 'Buy cake', 'Order flowers', 'Confirm guests'];
    expect(distributeSteps('2026-11-10', '2026-11-19', titles)).toEqual([
      { title: 'Book venue', date: '2026-11-10' },
      { title: 'Send invites', date: '2026-11-12' },
      { title: 'Buy cake', date: '2026-11-15' },
      { title: 'Order flowers', date: '2026-11-17' },
      { title: 'Confirm guests', date: '2026-11-19' },
    ]);
  });

  it('puts every step on the same day when the range is one day', () => {
    const steps = distributeSteps('2026-11-10', '2026-11-10', ['A', 'B', 'C']);
    expect(steps.every((step) => step.date === '2026-11-10')).toBe(true);
  });

  it('puts a single step on the end date', () => {
    expect(distributeSteps('2026-11-10', '2026-11-19', ['Finish'])).toEqual([
      { title: 'Finish', date: '2026-11-19' },
    ]);
  });

  it('keeps the first and last steps on the range edges when steps outnumber days', () => {
    const steps = distributeSteps('2026-11-10', '2026-11-14', Array.from({ length: 12 }, (_, i) => `S${i}`));
    expect(steps[0].date).toBe('2026-11-10');
    expect(steps[steps.length - 1].date).toBe('2026-11-14');
  });

  it('returns no steps for an empty list', () => {
    expect(distributeSteps('2026-11-10', '2026-11-19', [])).toEqual([]);
  });
});

describe('taskProgress', () => {
  it('treats an open deadline as 0/1 and a done one as 1/1', () => {
    expect(taskProgress(deadline('d1', '2026-11-12', 'Dentist'))).toEqual({ done: 0, total: 1 });
    expect(taskProgress(deadline('d1', '2026-11-12', 'Dentist', { done: true }))).toEqual({
      done: 1,
      total: 1,
    });
  });

  it('counts done steps of a long task', () => {
    const task = longTask('l1', '2026-11-10', '2026-11-14', 'Birthday', ['2026-11-10', '2026-11-12']);
    task.steps[0].done = true;
    expect(taskProgress(task)).toEqual({ done: 1, total: 2 });
  });
});

describe('buildDayIndex', () => {
  it('places deadlines, long spans and steps on their days', () => {
    const tasks: Task[] = [
      deadline('d1', '2026-11-12', 'Dentist'),
      longTask('l1', '2026-11-10', '2026-11-13', 'Birthday', ['2026-11-10', '2026-11-13']),
    ];
    const index = buildDayIndex(tasks);

    expect(index.get('2026-11-12')?.deadlines.map((task) => task.id)).toEqual(['d1']);
    expect(index.get('2026-11-11')?.spans.map((task) => task.id)).toEqual(['l1']);
    expect(index.get('2026-11-10')?.steps).toHaveLength(1);
    expect(index.get('2026-11-13')?.steps).toHaveLength(1);
    expect(index.get('2026-11-14')).toBeUndefined();
  });
});

describe('groupStepsByTask', () => {
  it('keeps step order and groups by the parent task', () => {
    const task = longTask('l1', '2026-11-10', '2026-11-12', 'Birthday', [
      '2026-11-10',
      '2026-11-11',
      '2026-11-12',
    ]);
    const entry = buildDayIndex([task]).get('2026-11-11');
    expect(entry).toBeDefined();
    const groups = groupStepsByTask(entry?.steps ?? []);
    expect(groups).toHaveLength(1);
    expect(groups[0].steps[0].id).toBe('l1-step-1');
  });
});

describe('collectOverdue', () => {
  it('lists unfinished past deadlines and steps, oldest first', () => {
    const task = longTask('l1', '2026-11-10', '2026-11-13', 'Birthday', [
      '2026-11-10',
      '2026-11-11',
    ]);
    task.steps[0].done = true;
    const tasks: Task[] = [deadline('d1', '2026-11-09', 'Old bill'), task];

    const overdue = collectOverdue(tasks, '2026-11-20');
    expect(overdue).toHaveLength(2);
    expect(overdue[0].kind).toBe('deadline');
    expect(overdue[0].date).toBe('2026-11-09');
    expect(overdue[1].kind).toBe('step');
    expect(overdue[1].date).toBe('2026-11-11');
  });

  it('does not mark the current or future days as overdue', () => {
    const tasks: Task[] = [deadline('d1', '2026-11-20', 'Today'), deadline('d2', '2026-11-21', 'Tomorrow')];
    expect(collectOverdue(tasks, '2026-11-20')).toEqual([]);
    expect([...collectOverdueDays(tasks, '2026-11-20')]).toEqual([]);
  });
});

describe('buildWeekBands', () => {
  it('marks a long task that continues beyond the visible week', () => {
    const task = longTask('l1', '2026-10-20', '2026-11-05', 'Trip', []);
    const week = ['2026-10-26', '2026-10-27', '2026-10-28', '2026-10-29', '2026-10-30', '2026-10-31', '2026-11-01'];
    const [band] = buildWeekBands(week, [task]);
    expect(band.startIndex).toBe(0);
    expect(band.endIndex).toBe(6);
    expect(band.continuesLeft).toBe(true);
    expect(band.continuesRight).toBe(true);
  });
});

