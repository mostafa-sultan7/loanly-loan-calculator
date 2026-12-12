import { isValidDateKey, todayKey } from '@/lib/date';

import type { LoanInput } from './loan';

/** Encodes loan inputs for a route param. */
export function encodeLoan(input: LoanInput, currency: string): string {
  return JSON.stringify({ ...input, currency });
}

/** Decodes and sanity-checks a route param; returns null if malformed. */
export function decodeLoan(q: string | undefined): (LoanInput & { currency: string }) | null {
  if (!q) return null;
  try {
    const v = JSON.parse(q) as Partial<LoanInput & { currency: string }>;
    if (typeof v.principal !== 'number' || typeof v.annualRate !== 'number' || typeof v.durationMonths !== 'number') return null;
    return {
      principal: v.principal,
      downPayment: v.downPayment ?? 0,
      annualRate: v.annualRate,
      durationMonths: v.durationMonths,
      interestType: v.interestType === 'flat' ? 'flat' : 'reducing',
      frequency: v.frequency ?? 'monthly',
      extraPayment: v.extraPayment ?? 0,
      startDate: v.startDate && isValidDateKey(v.startDate) ? v.startDate : todayKey(),
      currency: v.currency ?? 'USD',
    };
  } catch {
    return null;
  }
}
