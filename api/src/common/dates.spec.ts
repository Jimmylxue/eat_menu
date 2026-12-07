import { describe, expect, it } from 'vitest';
import {
  addDays,
  dateInAppTimeZone,
  diffDays,
  firstDayOfMonth,
  formatMealDateLabel,
  isIsoDate,
} from './dates.js';

describe('date helpers', () => {
  it('uses Asia/Shanghai for the current date', () => {
    expect(dateInAppTimeZone(new Date('2026-12-04T16:30:00Z'))).toBe(
      '2026-12-05',
    );
  });

  it('adds days across month boundaries', () => {
    expect(addDays('2026-02-28', 2)).toBe('2026-03-02');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-12-04', -1)).toBe('2026-12-03');
  });

  it('validates real ISO dates', () => {
    expect(isIsoDate('2026-12-04')).toBe(true);
    expect(isIsoDate('2026-02-30')).toBe(false);
    expect(isIsoDate('2026-13-01')).toBe(false);
    expect(isIsoDate('26-12-04')).toBe(false);
  });

  it('calculates differences between dates', () => {
    expect(diffDays('2026-12-10', '2026-12-04')).toBe(6);
    expect(diffDays('2026-12-04', '2026-12-04')).toBe(0);
  });

  it('formats meal dates for nearby days', () => {
    expect(formatMealDateLabel('2026-12-04', '2026-12-04')).toBe('今天');
    expect(formatMealDateLabel('2026-12-05', '2026-12-04')).toBe('明天');
    expect(formatMealDateLabel('2026-12-06', '2026-12-04')).toBe('后天');
    expect(formatMealDateLabel('2026-12-03', '2026-12-04')).toBe('昨天');
    expect(formatMealDateLabel('2026-12-20', '2026-12-04')).toBe('12月20日');
  });

  it('returns the first day of the month', () => {
    expect(firstDayOfMonth('2026-12-04')).toBe('2026-12-01');
  });
});
