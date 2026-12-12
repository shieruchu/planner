import { useEffect, useMemo, useState } from 'react';
import { fetchHolidays, findHoliday } from '../lib/holidays';
import type { PublicHoliday } from '../lib/holidays';
import { fetchForecast } from '../lib/weather';
import type { DayWeather } from '../lib/weather';

export interface DayExtras {
  holiday: PublicHoliday | null;
  weather: DayWeather | null;
}

/**
 * Внешний контекст выбранного дня: праздник (Nager.Date) и погода (Open-Meteo).
 * Сеть только на чтение; пока данных нет или они недоступны, оба поля `null` и
 * интерфейс ничего не показывает. Кеш — в модулях `lib/holidays` и `lib/weather`,
 * поэтому переключение дней не повторяет запросы.
 */
export function useDayExtras(day: string): DayExtras {
  const year = Number(day.slice(0, 4));
  const [holidays, setHolidays] = useState<PublicHoliday[]>([]);
  const [forecast, setForecast] = useState<Map<string, DayWeather> | null>(null);

  useEffect(() => {
    let alive = true;
    fetchHolidays(year).then((list) => {
      if (alive) setHolidays(list);
    });
    return () => {
      alive = false;
    };
  }, [year]);

  useEffect(() => {
    let alive = true;
    fetchForecast().then((map) => {
      if (alive) setForecast(map);
    });
    return () => {
      alive = false;
    };
  }, []);

  const holiday = useMemo(() => findHoliday(holidays, day), [holidays, day]);

  return { holiday, weather: forecast?.get(day) ?? null };
}
