/** Philippine mobile numbers: +63 9XX XXX XXXX or 09XX XXX XXXX (spaces/dashes allowed). */
export const PH_MOBILE_RE = /^(?:\+63[\s-]?|0)9\d{2}[\s-]?\d{3}[\s-]?\d{4}$/;

export function isPhMobile(value: string): boolean {
  return PH_MOBILE_RE.test(value.trim());
}

/** Normalise to E.164 (+639XXXXXXXXX) for the API and tel: links. */
export function toE164(value: string): string {
  const digits = value.replace(/\D/g, '');
  if (digits.startsWith('63')) return `+${digits}`;
  if (digits.startsWith('0')) return `+63${digits.slice(1)}`;
  return `+63${digits}`;
}

/** +63 917 555 0142 */
export function formatPhMobile(value: string): string {
  const e = toE164(value);
  const m = e.match(/^\+63(\d{3})(\d{3})(\d{4})$/);
  return m ? `+63 ${m[1]} ${m[2]} ${m[3]}` : value;
}
