import type { DeadlineTask, LongTask, Step, Task } from '../types';
import { isValidIso, isValidTime } from './dates';

export const STORAGE_KEY = 'cute-planner:v1';
const STORAGE_VERSION = 1;

interface StoreShape {
  version: number;
  tasks: Task[];
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

const isText = (value: unknown): value is string => typeof value === 'string' && value.length > 0;

const isStep = (value: unknown): value is Step => {
  if (!isRecord(value)) return false;
  return (
    isText(value.id) &&
    isText(value.title) &&
    typeof value.date === 'string' &&
    isValidIso(value.date) &&
    typeof value.done === 'boolean'
  );
};

const isDeadline = (value: unknown): value is DeadlineTask => {
  if (!isRecord(value) || value.kind !== 'deadline') return false;
  const time = value.time;
  return (
    isText(value.id) &&
    isText(value.title) &&
    typeof value.date === 'string' &&
    isValidIso(value.date) &&
    (time === undefined || (typeof time === 'string' && isValidTime(time))) &&
    typeof value.done === 'boolean' &&
    typeof value.createdAt === 'string'
  );
};

const isLong = (value: unknown): value is LongTask => {
  if (!isRecord(value) || value.kind !== 'long') return false;
  if (
    !isText(value.id) ||
    !isText(value.title) ||
    typeof value.start !== 'string' ||
    typeof value.end !== 'string' ||
    typeof value.createdAt !== 'string'
  ) {
    return false;
  }
  if (!isValidIso(value.start) || !isValidIso(value.end) || value.end < value.start) return false;
  if (!Array.isArray(value.steps)) return false;
  return value.steps.every(isStep);
};

const isTask = (value: unknown): value is Task => isDeadline(value) || isLong(value);

/** Validates a bare task array (local storage or a cloud document). */
export function parseTaskList(value: unknown): Task[] | null {
  if (!Array.isArray(value)) return null;
  return value.every(isTask) ? (value as Task[]) : null;
}

export function parseTasks(raw: string | null): Task[] | null {
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed) || parsed.version !== STORAGE_VERSION) return null;
    return parseTaskList(parsed.tasks);
  } catch {
    return null;
  }
}

/**
 * Демо-набор, который приложение создавало до 2026-11-20. Ровно этот состав
 * (не больше и не меньше) при загрузке отбрасывается: после обновления календарь
 * должен открываться пустым. Всё, что отличается хотя бы одной записью, —
 * пользовательские данные и сохраняется как есть.
 */
const LEGACY_DEMO_SIGNATURE = [
  'deadline:Return library books',
  'deadline:Submit essay',
  "long:Plan sister's birthday",
  'long:Deep clean flat',
].sort();

function isLegacyDemoTasks(tasks: Task[]): boolean {
  if (tasks.length !== LEGACY_DEMO_SIGNATURE.length) return false;
  const actual = tasks.map((task) => `${task.kind}:${task.title}`).sort();
  return actual.every((item, index) => item === LEGACY_DEMO_SIGNATURE[index]);
}

/**
 * Читает набор задач. Первого запуска с демо-данными больше нет: отсутствие
 * ключа, битый JSON, чужая версия и старый демо-набор дают пустой список.
 */
export function loadTasks(): Task[] {
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(STORAGE_KEY);
  } catch (error) {
    console.warn('Planner: cannot read localStorage, starting empty.', error);
    return [];
  }

  const parsed = parseTasks(raw);
  if (!parsed) {
    if (raw) console.warn('Planner: stored data is unreadable, starting empty.');
    return [];
  }
  if (isLegacyDemoTasks(parsed)) {
    console.info('Planner: legacy demo tasks removed, starting empty.');
    return [];
  }
  return parsed;
}

export function saveTasks(tasks: Task[]): void {
  const payload: StoreShape = { version: STORAGE_VERSION, tasks };
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch (error) {
    console.warn('Planner: cannot save to localStorage.', error);
  }
}
