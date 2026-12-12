import {
  Cloud,
  CloudDrizzle,
  CloudFog,
  CloudLightning,
  CloudRain,
  CloudSnow,
  CloudSun,
  Sun,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { DayExtras } from '@/hooks/useDayExtras';
import { WEATHER_PLACE } from '@/lib/weather';
import type { WeatherKind } from '@/lib/weather';

const WEATHER_ICONS: Record<WeatherKind, LucideIcon> = {
  clear: Sun,
  partly: CloudSun,
  cloudy: Cloud,
  fog: CloudFog,
  drizzle: CloudDrizzle,
  rain: CloudRain,
  snow: CloudSnow,
  thunder: CloudLightning,
};

interface DayContextProps {
  extras: DayExtras;
  className?: string;
}

/**
 * Строка внешнего контекста дня: праздник (бирюзовая пастель) и погода
 * (иконка в эспрессо, подпись в `muted`). Строка не интерактивна и не анимируется;
 * пока данных нет, её нет вовсе.
 */
export function DayContext({ extras, className }: DayContextProps) {
  const { holiday, weather } = extras;
  if (!holiday && !weather) return null;
  const Icon = weather ? WEATHER_ICONS[weather.kind] : null;

  return (
    <div
      className={['flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 px-0.5', className]
        .filter(Boolean)
        .join(' ')}
    >
      {holiday && (
        <span
          className="min-w-0 max-w-full truncate rounded-full bg-chip-turquoise px-2.5 py-1 text-[12px] font-semibold leading-none text-foreground"
          title={holiday.name}
        >
          {holiday.name}
        </span>
      )}
      {weather && Icon && (
        <span
          className="flex min-w-0 items-center gap-1.5"
          title={`${weather.label} · ${WEATHER_PLACE}`}
        >
          <Icon
            size={18}
            strokeWidth={1.5}
            aria-hidden="true"
            className="shrink-0 text-primary"
          />
          <span className="min-w-0 truncate text-[11px] tabular-nums text-muted-foreground">
            {weather.label} · {weather.min}…{weather.max}°
          </span>
        </span>
      )}
    </div>
  );
}
