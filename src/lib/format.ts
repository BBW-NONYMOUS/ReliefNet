/**
 * Formatters for Philippine currency and dates. All times render in Asia/Manila
 * regardless of device timezone, so a resident and a barangay official always
 * see the same timestamp for the same event.
 */

const TZ = 'Asia/Manila';

const php = new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP' });
const phpWhole = new Intl.NumberFormat('en-PH', {
  style: 'currency',
  currency: 'PHP',
  maximumFractionDigits: 0,
  minimumFractionDigits: 0,
});

/** ₱1,000.00 */
export function formatPHP(amount: number): string {
  return php.format(amount);
}

/** ₱18,400 — for campaign totals where centavos are noise. */
export function formatPHPWhole(amount: number): string {
  return phpWhole.format(Math.round(amount));
}

/** ₱9.5k, ₱1.2M — for stat tiles. */
export function formatPHPCompact(amount: number): string {
  if (amount >= 1_000_000) return `₱${trim(amount / 1_000_000)}M`;
  if (amount >= 1_000) return `₱${trim(amount / 1_000)}k`;
  return `₱${Math.round(amount)}`;
}

function trim(n: number): string {
  return n.toFixed(1).replace(/\.0$/, '');
}

function toDate(iso: string | Date): Date {
  return typeof iso === 'string' ? new Date(iso) : iso;
}

function fmt(iso: string | Date, opts: Intl.DateTimeFormatOptions): string {
  return new Intl.DateTimeFormat('en-US', { timeZone: TZ, ...opts }).format(toDate(iso));
}

/** Oct 14 */
export function formatShortDate(iso: string | Date): string {
  return fmt(iso, { month: 'short', day: 'numeric' });
}

/** 8:12 AM */
export function formatTime(iso: string | Date): string {
  return fmt(iso, { hour: 'numeric', minute: '2-digit', hour12: true });
}

/** Oct 14, 8:12 AM */
export function formatDateTime(iso: string | Date): string {
  return `${formatShortDate(iso)}, ${formatTime(iso)}`;
}

/** Thu Oct 16 */
export function formatDayDate(iso: string | Date): string {
  return `${fmt(iso, { weekday: 'short' })} ${formatShortDate(iso)}`;
}

/** Calendar day key in Manila time, e.g. 2026-10-16. */
export function manilaDayKey(iso: string | Date): string {
  // en-CA formats as YYYY-MM-DD
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(toDate(iso));
}

/** "2m ago", "3h ago", "Oct 14" — for feeds and notifications. */
export function formatRelative(iso: string | Date, now: Date = new Date()): string {
  const sec = Math.max(0, Math.round((now.getTime() - toDate(iso).getTime()) / 1000));
  if (sec < 60) return 'just now';
  const min = Math.floor(sec / 60);
  if (min < 60) return `${min}m ago`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr}h ago`;
  const days = Math.floor(hr / 24);
  if (days < 7) return `${days}d ago`;
  return formatShortDate(iso);
}

/** today / yesterday / earlier relative to Manila calendar days. */
export function dayBucket(iso: string, now: Date = new Date()): 'today' | 'yesterday' | 'earlier' {
  const key = manilaDayKey(iso);
  if (key === manilaDayKey(now)) return 'today';
  if (key === manilaDayKey(new Date(now.getTime() - 24 * 3600 * 1000))) return 'yesterday';
  return 'earlier';
}

/** Hour 0–23 in Manila, used for the time-of-day greeting. */
export function manilaHour(now: Date = new Date()): number {
  return Number(fmt(now, { hour: 'numeric', hourCycle: 'h23' })) % 24;
}

/** 1.4k, 38k */
export function formatCount(n: number): string {
  return n >= 1000 ? `${trim(n / 1000)}k` : String(n);
}
