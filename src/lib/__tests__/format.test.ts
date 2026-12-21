import {
  dayBucket,
  formatDateTime,
  formatPHP,
  formatPHPCompact,
  formatPHPWhole,
  formatRelative,
  manilaHour,
} from '../format';
import { formatPhMobile, isPhMobile, toE164 } from '../phone';

describe('currency', () => {
  it('formats PHP with centavos', () => {
    expect(formatPHP(1000)).toBe('₱1,000.00');
  });
  it('formats whole pesos', () => {
    expect(formatPHPWhole(18400)).toBe('₱18,400');
  });
  it('compacts large totals', () => {
    expect(formatPHPCompact(9500)).toBe('₱9.5k');
    expect(formatPHPCompact(2000)).toBe('₱2k');
    expect(formatPHPCompact(1_250_000)).toBe('₱1.3M');
    expect(formatPHPCompact(500)).toBe('₱500');
  });
});

describe('dates (Asia/Manila)', () => {
  it('renders Manila wall time regardless of device tz', () => {
    // 00:12 UTC = 08:12 Manila
    expect(formatDateTime('2026-10-14T00:12:00Z')).toBe('Oct 14, 8:12 AM');
  });
  it('relative times', () => {
    const now = new Date('2026-10-16T10:00:00Z');
    expect(formatRelative('2026-10-16T09:58:00Z', now)).toBe('2m ago');
    expect(formatRelative('2026-10-16T07:00:00Z', now)).toBe('3h ago');
    expect(formatRelative('2026-10-16T09:59:50Z', now)).toBe('just now');
  });
  it('buckets by Manila calendar day', () => {
    const now = new Date('2026-10-16T04:00:00Z'); // 12:00 Manila on the 16th
    expect(dayBucket('2026-10-15T17:00:00Z', now)).toBe('today'); // 01:00 Manila on the 16th
    expect(dayBucket('2026-10-15T03:00:00Z', now)).toBe('yesterday');
    expect(dayBucket('2026-10-10T03:00:00Z', now)).toBe('earlier');
  });
  it('manila hour', () => {
    expect(manilaHour(new Date('2026-10-16T00:30:00Z'))).toBe(8);
    expect(manilaHour(new Date('2026-10-16T16:30:00Z'))).toBe(0);
  });
});

describe('PH mobile numbers', () => {
  it.each(['09171234567', '0917 123 4567', '+639171234567', '+63 917 123 4567', '0917-123-4567'])(
    'accepts %s',
    (v) => expect(isPhMobile(v)).toBe(true),
  );
  it.each(['9171234567', '08171234567', '+6391712345', '0917123456a', ''])('rejects %s', (v) =>
    expect(isPhMobile(v)).toBe(false),
  );
  it('normalises', () => {
    expect(toE164('0917 123 4567')).toBe('+639171234567');
    expect(formatPhMobile('09175550142')).toBe('+63 917 555 0142');
  });
});
