export const APP_TIME_ZONE = 'Asia/Shanghai';

export function dateInAppTimeZone(date: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: APP_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);

  const values: Record<string, string> = {};
  for (const part of parts) {
    if (part.type !== 'literal') values[part.type] = part.value;
  }
  return `${values.year}-${values.month}-${values.day}`;
}

export function isIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

export function addDays(isoDate: string, days: number): string {
  const [year, month, day] = isoDate.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day + days));
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
}

export function diffDays(later: string, earlier: string): number {
  const laterDate = Date.UTC(
    ...(later.split('-').map(Number) as [number, number, number]),
  );
  const earlierDate = Date.UTC(
    ...(earlier.split('-').map(Number) as [number, number, number]),
  );
  return Math.round((laterDate - earlierDate) / 86_400_000);
}

export function daysSince(isoDate: string, today = dateInAppTimeZone()): number {
  return Math.max(0, diffDays(today, isoDate));
}

export function firstDayOfMonth(isoDate: string): string {
  return `${isoDate.slice(0, 7)}-01`;
}

export function formatMealDateLabel(isoDate: string, today = dateInAppTimeZone()): string {
  const diff = diffDays(isoDate, today);
  if (diff === 0) return '今天';
  if (diff === 1) return '明天';
  if (diff === 2) return '后天';
  if (diff === -1) return '昨天';
  return isoDate.slice(5).replace('-', '月') + '日';
}
