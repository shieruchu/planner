import { describe, expect, it } from 'vitest';
import { describeWeather, parseForecast } from './weather';

const payload = (over: Record<string, unknown> = {}) => ({
  daily: {
    time: ['2026-11-20', '2026-11-21'],
    weather_code: [3, 61],
    temperature_2m_max: [6.4, 8.1],
    temperature_2m_min: [4.2, 5.9],
    ...over,
  },
});

describe('describeWeather', () => {
  it('maps WMO codes to a short English label', () => {
    expect(describeWeather(0)).toEqual({ kind: 'clear', label: 'Clear' });
    expect(describeWeather(3)).toEqual({ kind: 'cloudy', label: 'Overcast' });
    expect(describeWeather(61)).toEqual({ kind: 'rain', label: 'Rain' });
    expect(describeWeather(95)).toEqual({ kind: 'thunder', label: 'Thunderstorm' });
    expect(describeWeather(999)).toEqual({ kind: 'cloudy', label: 'Cloudy' });
  });
});

describe('parseForecast', () => {
  it('builds a date map with rounded temperatures', () => {
    const forecast = parseForecast(payload());
    expect(forecast?.get('2026-11-20')).toEqual({
      code: 3,
      kind: 'cloudy',
      label: 'Overcast',
      min: 4,
      max: 6,
    });
    expect(forecast?.size).toBe(2);
  });

  it('skips holes and malformed rows instead of failing the whole forecast', () => {
    const forecast = parseForecast(
      payload({
        weather_code: [3, null],
        temperature_2m_max: [6.4, 8.1],
      }),
    );
    expect(forecast?.size).toBe(1);
    expect(forecast?.has('2026-11-20')).toBe(true);
  });

  it('returns null for an empty or malformed payload', () => {
    expect(parseForecast(null)).toBeNull();
    expect(parseForecast({})).toBeNull();
    expect(
      parseForecast(payload({ time: [], weather_code: [], temperature_2m_max: [], temperature_2m_min: [] })),
    ).toBeNull();
  });
});
