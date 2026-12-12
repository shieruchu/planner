import { describe, expect, it } from 'vitest';
import {
  addDays,
  diffDays,
  isValidIso,
  isValidTime,
  monthWeeks,
  relativeDayLabel,
} from './dates';

describe('isValidIso', () => {
  it('accepts real ISO dates and rejects impossible ones', () => {
    expect(isValidIso('2026-11-20')).toBe(true);
    expect(isValidIso('2026-13-01')).toBe(false);
    expect(isValidIso('2026-02-30')).toBe(false);
    expect(isValidIso('26-01-01')).toBe(false);
    expect(isValidIso('')).toBe(false);
  });
});

describe('isValidTime', () => {
  it('accepts 24-hour HH:MM in the range 00:00–23:59', () => {
    expect(isValidTime('00:00')).toBe(true);
    expect(isValidTime('09:05')).toBe(true);
    expect(isValidTime('23:59')).toBe(true);
  });

  it('rejects anything else', () => {
    expect(isValidTime('24:00')).toBe(false);
    expect(isValidTime('9:00')).toBe(false);
    expect(isValidTime('09:60')).toBe(false);
    expect(isValidTime('09:00:00')).toBe(false);
    expect(isValidTime('')).toBe(false);
  });
});

describe('addDays and diffDays', () => {
  it('crosses month and year boundaries without UTC shifts', () => {
    expect(addDays('2026-11-30', 1)).toBe('2026-12-01');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-11-10', 9)).toBe('2026-11-19');
  });

  it('counts whole calendar days', () => {
    expect(diffDays('2026-11-10', '2026-11-19')).toBe(9);
    expect(diffDays('2026-11-19', '2026-11-10')).toBe(-9);
    expect(diffDays('2026-11-10', '2026-11-10')).toBe(0);
  });
});

describe('monthWeeks', () => {
  it('starts every grid on Monday', () => {
    const weeks = monthWeeks('2026-11-01');
    expect(weeks[0][0]).toBe('2026-10-26');
    expect(weeks[0][6]).toBe('2026-11-01');
  });

  it('returns six weeks when the month needs the trailing week', () => {
    expect(monthWeeks('2026-11-01')).toHaveLength(6);
  });

  it('drops the unused sixth week', () => {
    // February 2027 starts on Monday and fits in four rows, so the empty sixth row goes away.
    const weeks = monthWeeks('2027-02-01');
    expect(weeks).toHaveLength(5);
    expect(weeks.every((week) => week.length === 7)).toBe(true);
  });
});

describe('relativeDayLabel', () => {
  it('describes today, tomorrow and the past', () => {
    expect(relativeDayLabel('2026-11-20', '2026-11-20')).toBe('Today');
    expect(relativeDayLabel('2026-11-21', '2026-11-20')).toBe('Tomorrow');
    expect(relativeDayLabel('2026-11-19', '2026-11-20')).toBe('Yesterday');
    expect(relativeDayLabel('2026-11-23', '2026-11-20')).toBe('In 3 days');
    expect(relativeDayLabel('2026-11-18', '2026-11-20')).toBe('2 days ago');
  });
});
