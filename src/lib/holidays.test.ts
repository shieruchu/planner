import { describe, expect, it } from 'vitest';
import { findHoliday, parseHolidays } from './holidays';

describe('parseHolidays', () => {
  it('keeps national holidays with a valid date and a non-empty name', () => {
    const parsed = parseHolidays([
      { date: '2026-11-04', name: 'Unity Day', global: true },
      { date: '2026-11-04', name: 'Regional day', global: false },
      { date: '2026-02-30', name: 'Broken date', global: true },
      { date: '2026-12-31', name: '   ', global: true },
      'nope',
    ]);
    expect(parsed).toEqual([{ date: '2026-11-04', name: 'Unity Day' }]);
  });

  it('returns null for a non-array payload', () => {
    expect(parseHolidays(null)).toBeNull();
    expect(parseHolidays({})).toBeNull();
  });

  it('returns an empty list when nothing valid is left', () => {
    expect(parseHolidays([{ date: 'bad', name: 'x', global: true }])).toEqual([]);
  });
});

describe('findHoliday', () => {
  it('finds a holiday by its ISO date', () => {
    const holidays = [{ date: '2026-11-04', name: 'Unity Day' }];
    expect(findHoliday(holidays, '2026-11-04')?.name).toBe('Unity Day');
    expect(findHoliday(holidays, '2026-11-05')).toBeNull();
  });
});
