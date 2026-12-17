// Pure validation for the filing demo. No DOM here.

export type Severity = 'error' | 'warning';
export type FieldKey = 'bankName' | 'ifsc' | 'bought' | 'sold' | 'interest';
export type SectionKey = 'bank' | 'gains' | 'house';

export interface Values {
  bankName: string;
  ifsc: string;
  bought: string;
  sold: string;
  interest: string;
}

export interface Issue {
  field: FieldKey;
  section: SectionKey;
  severity: Severity;
  message: string;
}

export const SAMPLE: Values = {
  bankName: 'Sample Bank',
  ifsc: 'SMPL123456',
  bought: '2025-06-10',
  sold: '2025-03-02',
  interest: '250000',
};

export const INTEREST_LIMIT = 200000;
const IFSC = /^[A-Z]{4}0[A-Z0-9]{6}$/;
const rupees = new Intl.NumberFormat('en-IN');

export function inr(n: number): string {
  return `₹${rupees.format(n)}`;
}

/** Whole rupees from what was typed, or null when it is not a whole number. */
export function parseRupees(text: string): number | null {
  const cleaned = text.replace(/[,\s]/g, '');
  if (!/^\d+$/.test(cleaned)) return null;
  return Number(cleaned);
}

/** At most one issue per field. Errors come before warnings. */
export function validate(v: Values): Issue[] {
  const out: Issue[] = [];
  const ifsc = v.ifsc.trim().toUpperCase();
  if (ifsc === '') {
    out.push({ field: 'ifsc', section: 'bank', severity: 'error', message: 'IFSC code is empty. It needs 11 characters, with 0 as the fifth.' });
  } else if (!IFSC.test(ifsc)) {
    out.push({ field: 'ifsc', section: 'bank', severity: 'error', message: 'IFSC code needs 11 characters, with 0 as the fifth.' });
  }

  if (v.bought === '') {
    out.push({ field: 'bought', section: 'gains', severity: 'error', message: 'Enter the purchase date.' });
  }
  if (v.sold === '') {
    out.push({ field: 'sold', section: 'gains', severity: 'error', message: 'Enter the sale date.' });
  } else if (v.bought !== '' && v.sold < v.bought) {
    out.push({ field: 'sold', section: 'gains', severity: 'error', message: 'The sale date is before the purchase date.' });
  }

  const interest = parseRupees(v.interest);
  if (v.interest.trim() === '') {
    out.push({ field: 'interest', section: 'house', severity: 'error', message: 'Enter the home loan interest, or 0 if there is none.' });
  } else if (interest === null) {
    out.push({ field: 'interest', section: 'house', severity: 'error', message: 'Home loan interest must be a whole number of rupees.' });
  } else if (interest > INTEREST_LIMIT) {
    out.push({
      field: 'interest',
      section: 'house',
      severity: 'warning',
      message: `Home loan interest is above ${inr(INTEREST_LIMIT)}. Only ${inr(INTEREST_LIMIT)} will count.`,
    });
  }

  return [...out.filter((i) => i.severity === 'error'), ...out.filter((i) => i.severity === 'warning')];
}

export function countText(errors: number, warnings: number): string {
  const parts: string[] = [];
  if (errors > 0) parts.push(`${errors} ${errors === 1 ? 'error' : 'errors'}`);
  if (warnings > 0) parts.push(`${warnings} ${warnings === 1 ? 'warning' : 'warnings'}`);
  return parts.length > 0 ? parts.join(', ') : 'No issues';
}
