import type { DeadlineTask, LongTask, Step, Task } from '../types';
import { addDays, diffDays } from './dates';

export interface PlannedStep {
  title: string;
  date: string;
}

/**
 * Spreads `titles` over the inclusive day range [start, end].
 * First step lands on the start date, last step on the end date.
 */
export function distributeSteps(start: string, end: string, titles: string[]): PlannedStep[] {
  const count = titles.length;
  if (count === 0) return [];
  const totalDays = Math.max(1, diffDays(start, end) + 1);
  return titles.map((title, index) => {
    if (count === 1) return { title, date: end };
    if (totalDays === 1) return { title, date: start };
    const offset = Math.round((index * (totalDays - 1)) / (count - 1));
    return { title, date: addDays(start, offset) };
  });
}

export function taskProgress(task: Task): { done: number; total: number } {
  if (task.kind === 'deadline') {
    return { done: task.done ? 1 : 0, total: 1 };
  }
  return {
    done: task.steps.filter((step) => step.done).length,
    total: task.steps.length,
  };
}

export function isTaskComplete(task: Task): boolean {
  const { done, total } = taskProgress(task);
  return total > 0 && done === total;
}

export interface StepWithTask {
  task: LongTask;
  step: Step;
}

export interface DayEntry {
  deadlines: DeadlineTask[];
  steps: StepWithTask[];
  spans: LongTask[];
}

export interface StepGroup {
  task: LongTask;
  steps: Step[];
}

export type OverdueItem =
  | { kind: 'deadline'; date: string; task: DeadlineTask }
  | { kind: 'step'; date: string; task: LongTask; step: Step };

export const EMPTY_DAY: DayEntry = { deadlines: [], steps: [], spans: [] };

export function buildDayIndex(tasks: Task[]): Map<string, DayEntry> {
  const index = new Map<string, DayEntry>();
  const entryFor = (day: string): DayEntry => {
    let entry = index.get(day);
    if (!entry) {
      entry = { deadlines: [], steps: [], spans: [] };
      index.set(day, entry);
    }
    return entry;
  };

  for (const task of tasks) {
    if (task.kind === 'deadline') {
      entryFor(task.date).deadlines.push(task);
      continue;
    }
    const spanDays = Math.max(1, diffDays(task.start, task.end) + 1);
    for (let offset = 0; offset < spanDays; offset += 1) {
      entryFor(addDays(task.start, offset)).spans.push(task);
    }
    for (const step of task.steps) {
      entryFor(step.date).steps.push({ task, step });
    }
  }

  return index;
}

export function groupStepsByTask(entries: StepWithTask[]): StepGroup[] {
  const groups = new Map<string, StepGroup>();
  for (const entry of entries) {
    const group = groups.get(entry.task.id);
    if (group) {
      group.steps.push(entry.step);
    } else {
      groups.set(entry.task.id, { task: entry.task, steps: [entry.step] });
    }
  }
  return [...groups.values()];
}

export type DayLoadLevel = 'free' | 'light' | 'busy' | 'heavy';

/** How full a day is: deadlines plus steps, independent of whether they are done. */
export interface DayLoad {
  total: number;
  open: number;
  done: number;
  timed: number;
  level: DayLoadLevel;
}

export const EMPTY_LOAD: DayLoad = { total: 0, open: 0, done: 0, timed: 0, level: 'free' };

/** 0 → free, 1–2 → light, 3–5 → busy, 6+ → heavy. */
export function loadLevel(total: number): DayLoadLevel {
  if (total <= 0) return 'free';
  if (total <= 2) return 'light';
  if (total <= 5) return 'busy';
  return 'heavy';
}

/**
 * Load uses the planned volume, not the remaining one: a finished busy day stays
 * visible on the calendar. Long-task spans, holidays and overdue items are not
 * planned on this day and are not counted.
 */
export function dayLoad(entry: DayEntry): DayLoad {
  const total = entry.deadlines.length + entry.steps.length;
  const done =
    entry.deadlines.filter((task) => task.done).length +
    entry.steps.filter(({ step }) => step.done).length;
  const timed = entry.deadlines.filter((task) => Boolean(task.time)).length;
  return { total, open: total - done, done, timed, level: loadLevel(total) };
}

export function dayLoadLabel(level: DayLoadLevel): string {
  switch (level) {
    case 'free':
      return 'Free day';
    case 'light':
      return 'Light day';
    case 'busy':
      return 'Busy day';
    case 'heavy':
      return 'Heavy day';
  }
}

/** All-day tasks first, then by clock time, then by title. */
export function sortDeadlines(deadlines: DeadlineTask[]): DeadlineTask[] {
  return [...deadlines].sort((a, b) => {
    const aTime = a.time ?? '';
    const bTime = b.time ?? '';
    if (aTime !== bTime) return aTime < bTime ? -1 : 1;
    return a.title.localeCompare(b.title);
  });
}

export interface WeekBand {
  task: LongTask;
  startIndex: number;
  endIndex: number;
  continuesLeft: boolean;
  continuesRight: boolean;
}

export function buildWeekBands(week: string[], tasks: Task[]): WeekBand[] {
  const bands: WeekBand[] = [];
  for (const task of tasks) {
    if (task.kind !== 'long') continue;
    const indexes: number[] = [];
    week.forEach((day, index) => {
      if (day >= task.start && day <= task.end) indexes.push(index);
    });
    if (indexes.length === 0) continue;
    const startIndex = indexes[0];
    const endIndex = indexes[indexes.length - 1];
    bands.push({
      task,
      startIndex,
      endIndex,
      continuesLeft: task.start < week[startIndex],
      continuesRight: task.end > week[endIndex],
    });
  }
  return bands.sort(
    (a, b) => a.task.start.localeCompare(b.task.start) || a.task.title.localeCompare(b.task.title),
  );
}

export function collectOverdueDays(tasks: Task[], today: string): Set<string> {
  const days = new Set<string>();
  for (const task of tasks) {
    if (task.kind === 'deadline') {
      if (!task.done && task.date < today) days.add(task.date);
      continue;
    }
    for (const step of task.steps) {
      if (!step.done && step.date < today) days.add(step.date);
    }
  }
  return days;
}

export interface DaySnapshot {
  deadlines: DeadlineTask[];
  longs: LongTask[];
}

export function tasksForDay(tasks: Task[], day: string): DaySnapshot {
  const snapshot: DaySnapshot = { deadlines: [], longs: [] };
  for (const task of tasks) {
    if (task.kind === 'deadline') {
      if (task.date === day) snapshot.deadlines.push(task);
      continue;
    }
    if (day >= task.start && day <= task.end) snapshot.longs.push(task);
  }
  return snapshot;
}

export function collectOverdue(tasks: Task[], day: string): OverdueItem[] {
  const items: OverdueItem[] = [];
  for (const task of tasks) {
    if (task.kind === 'deadline') {
      if (!task.done && task.date < day) {
        items.push({ kind: 'deadline', date: task.date, task });
      }
      continue;
    }
    for (const step of task.steps) {
      if (!step.done && step.date < day) {
        items.push({ kind: 'step', date: step.date, task, step });
      }
    }
  }
  return items.sort((a, b) => a.date.localeCompare(b.date));
}
