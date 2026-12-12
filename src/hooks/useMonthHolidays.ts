import { useEffect, useState } from 'react';
import { monthWeeks } from '../lib/dates';
import { fetchHolidays } from '../lib/holidays';

/**
 * Праздники всех видимых дней сетки месяца: `YYYY-MM-DD` → название.
 * Сетка захватывает дни соседних месяцев, поэтому на стыке лет грузится до двух
 * годов; `fetchHolidays` кеширует их в памяти, и возврат в уже открытый год
 * повторного запроса не делает. Сбой сети даёт пустую карту — чипов просто нет.
 */
export function useMonthHolidays(month: string): ReadonlyMap<string, string> {
  const [holidays, setHolidays] = useState<ReadonlyMap<string, string>>(() => new Map());

  useEffect(() => {
    let alive = true;
    const years = [...new Set(monthWeeks(month).flat().map((day) => Number(day.slice(0, 4))))];
    Promise.all(years.map((year) => fetchHolidays(year))).then((lists) => {
      if (!alive) return;
      const next = new Map<string, string>();
      for (const list of lists) {
        for (const holiday of list) next.set(holiday.date, holiday.name);
      }
      setHolidays(next);
    });
    return () => {
      alive = false;
    };
  }, [month]);

  return holidays;
}
