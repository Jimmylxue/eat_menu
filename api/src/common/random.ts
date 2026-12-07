export function weightedPick<T>(
  items: T[],
  weightOf: (item: T) => number,
  count: number,
  random: () => number = Math.random,
): T[] {
  const pool = [...items];
  const picked: T[] = [];
  const target = Math.max(0, Math.min(count, pool.length));

  while (picked.length < target && pool.length > 0) {
    const weights = pool.map((item) => Math.max(0, weightOf(item)));
    const total = weights.reduce((sum, weight) => sum + weight, 0);

    if (total <= 0) {
      const index = Math.floor(random() * pool.length);
      picked.push(pool.splice(index, 1)[0]);
      continue;
    }

    let cursor = random() * total;
    let index = 0;
    for (; index < pool.length; index += 1) {
      cursor -= weights[index];
      if (cursor <= 0) break;
    }
    if (index >= pool.length) index = pool.length - 1;
    picked.push(pool.splice(index, 1)[0]);
  }

  return picked;
}
