const pad2 = (value: number): string => String(value).padStart(2, '0');

export function toIso(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function fromIso(iso: string): Date {
  const [year, month, day] = iso.split('-').map(Number);
  return new Date(year, month - 1, day);
}

export function todayIso(): string {
  return toIso(new Date());
}

export function addDays(iso: string, days: number): string {
  const date = fromIso(iso);
  date.setDate(date.getDate() + days);
  return toIso(date);
}

export function diffDays(from: string, to: string): number {
  return Math.round((fromIso(to).getTime() - fromIso(from).getTime()) / 86_400_000);
}

export function isValidIso(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && toIso(fromIso(value)) === value;
}

/** `HH:MM` in 24-hour local time, the only time format the planner stores. */
export function isValidTime(value: string): boolean {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}

export function startOfMonth(iso: string): string {
  return `${iso.slice(0, 7)}-01`;
}

export function addMonths(iso: string, months: number): string {
  const date = fromIso(startOfMonth(iso));
  date.setMonth(date.getMonth() + months);
  return toIso(date);
}

export function isSameMonth(a: string, b: string): boolean {
  return a.slice(0, 7) === b.slice(0, 7);
}

export function monthLabel(iso: string): string {
  return fromIso(startOfMonth(iso)).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });
}

export function monthName(iso: string): string {
  return fromIso(startOfMonth(iso)).toLocaleDateString('en-US', { month: 'long' });
}

export function yearLabel(iso: string): string {
  return String(fromIso(startOfMonth(iso)).getFullYear());
}

export function dayLabel(iso: string): string {
  return fromIso(iso).toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

export function shortDayLabel(iso: string): string {
  return fromIso(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function weekdayShort(iso: string): string {
  return fromIso(iso).toLocaleDateString('en-US', { weekday: 'short' });
}

export const WEEKDAY_LETTERS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

export function monthWeeks(monthIso: string): string[][] {
  const first = fromIso(startOfMonth(monthIso));
  const offset = (first.getDay() + 6) % 7;
  const gridStart = addDays(toIso(first), -offset);
  const weeks: string[][] = [];
  for (let index = 0; index < 6; index += 1) {
    weeks.push(Array.from({ length: 7 }, (_, day) => addDays(gridStart, index * 7 + day)));
  }
  const lastWeek = weeks[weeks.length - 1];
  if (lastWeek.every((day) => !isSameMonth(day, monthIso))) {
    weeks.pop();
  }
  return weeks;
}

export function relativeDayLabel(iso: string, today: string): string {
  const delta = diffDays(today, iso);
  if (delta === 0) return 'Today';
  if (delta === 1) return 'Tomorrow';
  if (delta === -1) return 'Yesterday';
  return delta > 0 ? `In ${delta} days` : `${Math.abs(delta)} days ago`;
}
