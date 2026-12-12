// Погода дня в Москве из Open-Meteo (без ключа и без геолокации — город
// фиксирован). Данные только для чтения и не попадают в `cute-planner:v1`.

import { isValidIso } from './dates';
import { requestJson } from './publicApi';

export const WEATHER_SOURCE = 'api.open-meteo.com';
export const WEATHER_PLACE = 'Moscow';
/** Open-Meteo отдаёт прогноз на 16 дней вперёд; дальше строка погоды скрыта. */
export const FORECAST_DAYS = 16;

const ENDPOINT = 'https://api.open-meteo.com/v1/forecast';
const MOSCOW = { latitude: 55.7558, longitude: 37.6173 } as const;

export type WeatherKind =
  | 'clear'
  | 'partly'
  | 'cloudy'
  | 'fog'
  | 'drizzle'
  | 'rain'
  | 'snow'
  | 'thunder';

export interface DayWeather {
  code: number;
  kind: WeatherKind;
  label: string;
  min: number;
  max: number;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

/** WMO-код → короткая подпись на английском (интерфейс продукта — English). */
export function describeWeather(code: number): { kind: WeatherKind; label: string } {
  if (code === 0) return { kind: 'clear', label: 'Clear' };
  if (code === 1) return { kind: 'partly', label: 'Mainly clear' };
  if (code === 2) return { kind: 'partly', label: 'Partly cloudy' };
  if (code === 3) return { kind: 'cloudy', label: 'Overcast' };
  if (code === 45 || code === 48) return { kind: 'fog', label: 'Fog' };
  if (code === 51 || code === 53 || code === 55) return { kind: 'drizzle', label: 'Drizzle' };
  if (code === 56 || code === 57) return { kind: 'drizzle', label: 'Freezing drizzle' };
  if (code === 61 || code === 63 || code === 65) return { kind: 'rain', label: 'Rain' };
  if (code === 66 || code === 67) return { kind: 'rain', label: 'Freezing rain' };
  if (code === 71 || code === 73 || code === 75) return { kind: 'snow', label: 'Snow' };
  if (code === 77) return { kind: 'snow', label: 'Snow grains' };
  if (code === 80 || code === 81 || code === 82) return { kind: 'rain', label: 'Showers' };
  if (code === 85 || code === 86) return { kind: 'snow', label: 'Snow showers' };
  if (code === 95 || code === 96 || code === 99) return { kind: 'thunder', label: 'Thunderstorm' };
  return { kind: 'cloudy', label: 'Cloudy' };
}

/** Ответ Open-Meteo → «день → погода». В массивах бывают дырки (`null`), их пропускаем. */
export function parseForecast(payload: unknown): Map<string, DayWeather> | null {
  if (!isRecord(payload) || !isRecord(payload.daily)) return null;
  const { time, weather_code: codes, temperature_2m_max: max, temperature_2m_min: min } = payload.daily;
  if (!Array.isArray(time) || !Array.isArray(codes) || !Array.isArray(max) || !Array.isArray(min)) {
    return null;
  }

  const forecast = new Map<string, DayWeather>();
  for (let index = 0; index < time.length; index += 1) {
    const day = time[index];
    const code = codes[index];
    const maxValue = max[index];
    const minValue = min[index];
    if (typeof day !== 'string' || !isValidIso(day)) continue;
    if (
      typeof code !== 'number' ||
      typeof maxValue !== 'number' ||
      typeof minValue !== 'number' ||
      !Number.isFinite(code) ||
      !Number.isFinite(maxValue) ||
      !Number.isFinite(minValue)
    ) {
      continue;
    }
    const condition = describeWeather(code);
    forecast.set(day, {
      code,
      kind: condition.kind,
      label: condition.label,
      min: Math.round(minValue),
      max: Math.round(maxValue),
    });
  }

  return forecast.size > 0 ? forecast : null;
}

function forecastUrl(): string {
  const url = new URL(ENDPOINT);
  url.searchParams.set('latitude', String(MOSCOW.latitude));
  url.searchParams.set('longitude', String(MOSCOW.longitude));
  url.searchParams.set('daily', 'weather_code,temperature_2m_max,temperature_2m_min');
  url.searchParams.set('timezone', 'Europe/Moscow');
  url.searchParams.set('forecast_days', String(FORECAST_DAYS));
  return url.toString();
}

let cache: Map<string, DayWeather> | null = null;
let inFlight: Promise<Map<string, DayWeather>> | null = null;

/** Прогноз на 16 дней; сбой сети даёт пустую карту и скрытую строку погоды. */
export function fetchForecast(): Promise<Map<string, DayWeather>> {
  if (cache) return Promise.resolve(cache);
  if (inFlight) return inFlight;

  inFlight = requestJson(forecastUrl(), 'weather forecast').then((payload) => {
    cache = parseForecast(payload) ?? new Map<string, DayWeather>();
    inFlight = null;
    return cache;
  });

  return inFlight;
}
