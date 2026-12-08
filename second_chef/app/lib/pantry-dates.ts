import type { PantryItem } from './demo-data';

/** Items that expire within this many days are shown as "soon". */
export const expiringSoonDays = 3;

const dayMs = 24 * 60 * 60 * 1000;

/** Today's date in local time as 'YYYY-MM-DD'. */
export function localIsoDate(now = new Date()) {
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/** Whole days from `today` to `date` (both 'YYYY-MM-DD'); negative once it has passed. */
export function daysUntil(date: string, today: string) {
  return Math.round((Date.parse(`${date}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / dayMs);
}

export type ExpiryStatus = 'expired' | 'soon' | 'ok';

/** Null when the item has no date or is used up (qty 0). */
export function expiryStatus(item: Pick<PantryItem, 'expires' | 'qty'>, today: string): ExpiryStatus | null {
  if (!item.expires || item.qty === 0) return null;
  const days = daysUntil(item.expires, today);
  return days < 0 ? 'expired' : days <= expiringSoonDays ? 'soon' : 'ok';
}

/** Expired and soon-expiring items that are still in stock, earliest first. */
export function expiringItems<T extends Pick<PantryItem, 'expires' | 'qty' | 'name'>>(items: T[], today: string) {
  return items
    .filter(item => { const status = expiryStatus(item, today); return status === 'expired' || status === 'soon'; })
    .sort((a, b) => a.expires!.localeCompare(b.expires!) || a.name.localeCompare(b.name, 'hu'));
}

/** Short Hungarian label, e.g. "ma lejár", "holnap lejár", "2 napja lejárt". */
export function expiryLabel(date: string, today: string) {
  const days = daysUntil(date, today);
  if (days < -1) return `${-days} napja lejárt`;
  if (days === -1) return 'tegnap lejárt';
  if (days === 0) return 'ma lejár';
  if (days === 1) return 'holnap lejár';
  return `${days} nap múlva lejár`;
}
