import { describe, expect, it } from 'vitest';
import {
  addDays,
  cookedAgoLabel,
  diffDays,
  formatQuantity,
  lastCookedLabel,
  mealDateLabel,
  shortDate,
} from './format';

describe('format helpers', () => {
  it('adds days without timezone drift', () => {
    expect(addDays('2026-02-28', 2)).toBe('2026-03-02');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
  });

  it('calculates day differences', () => {
    expect(diffDays('2026-12-10', '2026-12-04')).toBe(6);
  });

  it('labels meal dates relative to today', () => {
    expect(mealDateLabel('2026-12-04', '2026-12-04')).toBe('今天');
    expect(mealDateLabel('2026-12-05', '2026-12-04')).toBe('明天');
    expect(mealDateLabel('2026-12-20', '2026-12-04')).toBe('12月20日');
    expect(shortDate('2026-12-04')).toBe('12月4日');
  });

  it('describes the last cooked time', () => {
    expect(cookedAgoLabel(null, null)).toBe('还没做过');
    expect(cookedAgoLabel(0, '2026-12-04')).toBe('今天刚做过');
    expect(cookedAgoLabel(1, '2026-12-03')).toBe('昨天做过');
    expect(cookedAgoLabel(42, '2026-10-23')).toBe('42 天没吃了');
    expect(lastCookedLabel(42, '2026-10-23')).toBe('42 天前');
  });

  it('formats ingredient quantities', () => {
    expect(formatQuantity(500, '克')).toBe('500克');
    expect(formatQuantity(2.5, '个')).toBe('2.5个');
    expect(formatQuantity(null, '克')).toBe('适量克');
    expect(formatQuantity(null, null)).toBe('适量');
  });
});
