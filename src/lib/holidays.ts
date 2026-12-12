// Государственные праздники России из публичного API Nager.Date (без ключа).
// Данные не сохраняются: праздник — внешний факт, а не запись планера.

import { isValidIso } from './dates';
import { requestJson } from './publicApi';

export const HOLIDAY_COUNTRY = 'RU';
export const HOLIDAY_SOURCE = 'date.nager.at';

const ENDPOINT = 'https://date.nager.at/api/v3/PublicHolidays';

export interface PublicHoliday {
  date: string;
  name: string;
}

/** Год → список праздников; кеш живёт в памяти до перезагрузки страницы. */
const byYear = new Map<number, PublicHoliday[]>();
const inFlight = new Map<number, Promise<PublicHoliday[]>>();

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

/**
 * Оставляет только общенациональные праздники с валидной датой и именем:
 * региональные (`global: false`) не показываем, чип должен читаться однозначно.
 */
export function parseHolidays(payload: unknown): PublicHoliday[] | null {
  if (!Array.isArray(payload)) return null;
  const holidays: PublicHoliday[] = [];
  for (const item of payload) {
    if (!isRecord(item)) continue;
    if (item.global === false) continue;
    const { date, name } = item;
    if (typeof date !== 'string' || typeof name !== 'string') continue;
    if (!isValidIso(date) || name.trim().length === 0) continue;
    holidays.push({ date, name: name.trim() });
  }
  return holidays;
}

/**
 * Праздники года. Сбой сети не бросает исключение: пустой список означает
 * «показывать нечего», и строка праздника просто не появляется.
 */
export function fetchHolidays(year: number): Promise<PublicHoliday[]> {
  const cached = byYear.get(year);
  if (cached) return Promise.resolve(cached);

  const pending = inFlight.get(year);
  if (pending) return pending;

  const request = requestJson(`${ENDPOINT}/${year}/${HOLIDAY_COUNTRY}`, 'public holidays').then(
    (payload) => {
      const holidays = parseHolidays(payload) ?? [];
      byYear.set(year, holidays);
      inFlight.delete(year);
      return holidays;
    },
  );

  inFlight.set(year, request);
  return request;
}

export function findHoliday(holidays: readonly PublicHoliday[], day: string): PublicHoliday | null {
  return holidays.find((holiday) => holiday.date === day) ?? null;
}
