import { describe, expect, it } from 'vitest';
import { weightedPick } from './random.js';

describe('weightedPick', () => {
  const items = ['a', 'b', 'c', 'd'];

  it('picks the requested number without replacement', () => {
    const picked = weightedPick(items, () => 1, 2);
    expect(picked).toHaveLength(2);
    expect(new Set(picked).size).toBe(2);
    for (const item of picked) expect(items).toContain(item);
  });

  it('returns everything when count exceeds item count', () => {
    const picked = weightedPick(items, () => 1, 10);
    expect(picked).toHaveLength(items.length);
    expect(new Set(picked)).toEqual(new Set(items));
  });

  it('returns an empty array for a non-positive count', () => {
    expect(weightedPick(items, () => 1, 0)).toEqual([]);
    expect(weightedPick(items, () => 1, -2)).toEqual([]);
  });

  it('favours heavier items with deterministic randomness', () => {
    const picked = weightedPick(
      [
        { name: 'heavy', weight: 100 },
        { name: 'light', weight: 1 },
      ],
      (item) => item.weight,
      1,
      () => 0.01,
    );
    expect(picked[0]?.name).toBe('heavy');
  });

  it('still picks when all weights are zero', () => {
    const picked = weightedPick(items, () => 0, 3, () => 0.5);
    expect(picked).toHaveLength(3);
    expect(new Set(picked).size).toBe(3);
  });
});
