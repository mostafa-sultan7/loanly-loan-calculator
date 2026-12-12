import { addDays, addMonths, parts, type DateKey } from '@/lib/date';
import { splitEvenly } from '@/lib/money';

export type InterestType = 'reducing' | 'flat';
export type PaymentFrequency = 'monthly' | 'biweekly' | 'weekly' | 'quarterly';

export const PERIODS_PER_YEAR: Record<PaymentFrequency, number> = { monthly: 12, quarterly: 4, biweekly: 26, weekly: 52 };

export const FREQUENCY_LABEL: Record<PaymentFrequency, string> = {
  monthly: 'Monthly',
  quarterly: 'Quarterly',
  biweekly: 'Every 2 weeks',
  weekly: 'Weekly',
};

export interface LoanInput {
  /** Price / loan amount before down payment, minor units. */
  principal: number;
  downPayment: number;
  /** Annual nominal interest rate in percent, e.g. 7.5 */
  annualRate: number;
  durationMonths: number;
  interestType: InterestType;
  frequency: PaymentFrequency;
  /** Extra amount paid toward principal each period (reducing balance only), minor units. */
  extraPayment: number;
  startDate: DateKey;
}

export interface ScheduleRow {
  number: number;
  date: DateKey;
  payment: number;
  principal: number;
  interest: number;
  extra: number;
  balance: number;
}

export interface LoanResult {
  financed: number;
  periods: number;
  /** Regular installment (excluding extra payments), minor units. */
  installment: number;
  totalInterest: number;
  /** Sum of all payments including extras. */
  totalRepayment: number;
  /** Total repayment plus down payment. */
  totalCost: number;
  schedule: ScheduleRow[];
  payoffDate: DateKey;
  /** Equivalent reducing-balance annual rate (APR) for the cash flows, percent. */
  effectiveAnnualRate: number;
}

export type ValidationErrors = Partial<Record<'principal' | 'downPayment' | 'annualRate' | 'durationMonths' | 'extraPayment', string>>;

export function validateLoan(input: LoanInput): ValidationErrors {
  const e: ValidationErrors = {};
  if (!Number.isSafeInteger(input.principal) || input.principal <= 0) e.principal = 'Enter a loan amount greater than zero.';
  if (!Number.isSafeInteger(input.downPayment) || input.downPayment < 0) e.downPayment = 'Down payment can’t be negative.';
  else if (input.downPayment >= input.principal && input.principal > 0) e.downPayment = 'Down payment must be less than the loan amount.';
  if (!Number.isFinite(input.annualRate) || input.annualRate < 0) e.annualRate = 'Enter a rate of 0% or more.';
  else if (input.annualRate > 100) e.annualRate = 'Rate must be 100% or less.';
  if (!Number.isInteger(input.durationMonths) || input.durationMonths < 1) e.durationMonths = 'Duration must be at least 1 month.';
  else if (input.durationMonths > 600) e.durationMonths = 'Duration must be 50 years or less.';
  if (!Number.isSafeInteger(input.extraPayment) || input.extraPayment < 0) e.extraPayment = 'Extra payment can’t be negative.';
  return e;
}

export function numberOfPeriods(durationMonths: number, f: PaymentFrequency): number {
  return Math.max(1, Math.round((durationMonths * PERIODS_PER_YEAR[f]) / 12));
}

export function paymentDate(start: DateKey, f: PaymentFrequency, k: number): DateKey {
  const anchor = parts(start).day;
  switch (f) {
    case 'monthly':
      return addMonths(start, k, anchor);
    case 'quarterly':
      return addMonths(start, 3 * k, anchor);
    case 'biweekly':
      return addDays(start, 14 * k);
    case 'weekly':
      return addDays(start, 7 * k);
  }
}

/** Standard annuity payment (unrounded) for principal P, periodic rate r and n periods. */
export function annuityPayment(P: number, r: number, n: number): number {
  if (n <= 0) return P;
  if (r === 0) return P / n;
  return (P * r) / (1 - Math.pow(1 + r, -n));
}

/** Solves the periodic rate that makes an annuity of `payment` over n periods worth P (bisection). */
export function solvePeriodicRate(P: number, payment: number, n: number): number {
  if (payment * n <= P + 1e-9) return 0;
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 200; i++) {
    const mid = (lo + hi) / 2;
    if (annuityPayment(P, mid, n) > payment) hi = mid;
    else lo = mid;
  }
  return (lo + hi) / 2;
}

/**
 * Builds the full amortization schedule.
 *
 * Reducing balance: interest each period = round(balance × r), the regular
 * installment is the annuity payment rounded to the nearest minor unit, and
 * the final payment is adjusted so the balance ends at exactly zero.
 * Extra payments go straight to principal and shorten the loan.
 *
 * Flat: interest = financed × annual rate × years, charged on the original
 * amount for the whole term and spread evenly over every period. Principal is
 * also spread evenly. Rounding remainders are distributed so totals are exact.
 */
export function calculateLoan(input: LoanInput): LoanResult {
  const ppy = PERIODS_PER_YEAR[input.frequency];
  const financed = input.principal - input.downPayment;
  const n = numberOfPeriods(input.durationMonths, input.frequency);
  const schedule: ScheduleRow[] = [];

  if (input.interestType === 'flat') {
    const years = input.durationMonths / 12;
    const totalInterest = Math.round((financed * input.annualRate * years) / 100);
    const principalParts = splitEvenly(financed, n);
    const interestParts = splitEvenly(totalInterest, n);
    let balance = financed;
    for (let k = 0; k < n; k++) {
      const p = principalParts[k]!;
      const i = interestParts[k]!;
      balance -= p;
      schedule.push({ number: k + 1, date: paymentDate(input.startDate, input.frequency, k + 1), payment: p + i, principal: p, interest: i, extra: 0, balance });
    }
    const installment = schedule[0]?.payment ?? 0;
    const totalRepayment = financed + totalInterest;
    return {
      financed,
      periods: n,
      installment,
      totalInterest,
      totalRepayment,
      totalCost: totalRepayment + input.downPayment,
      schedule,
      payoffDate: schedule[schedule.length - 1]?.date ?? input.startDate,
      effectiveAnnualRate: solvePeriodicRate(financed, totalRepayment / n, n) * ppy * 100,
    };
  }

  const r = input.annualRate / 100 / ppy;
  const installment = Math.round(annuityPayment(financed, r, n));
  let balance = financed;
  let totalInterest = 0;
  let totalRepayment = 0;
  for (let k = 0; k < n && balance > 0; k++) {
    const interest = Math.round(balance * r);
    let principal = installment - interest;
    let extra = input.extraPayment;
    const isLast = k === n - 1;
    if (principal >= balance || isLast) {
      principal = balance;
      extra = 0;
    } else if (principal + extra >= balance) {
      extra = balance - principal;
    }
    if (principal < 0) principal = 0; // payment can't cover interest (shouldn't happen with annuity maths)
    balance -= principal + extra;
    const payment = principal + interest + extra;
    totalInterest += interest;
    totalRepayment += payment;
    schedule.push({ number: k + 1, date: paymentDate(input.startDate, input.frequency, k + 1), payment, principal, interest, extra, balance });
  }
  return {
    financed,
    periods: schedule.length,
    installment,
    totalInterest,
    totalRepayment,
    totalCost: totalRepayment + input.downPayment,
    schedule,
    payoffDate: schedule[schedule.length - 1]?.date ?? input.startDate,
    effectiveAnnualRate: input.annualRate,
  };
}

/** Savings from extra payments compared with the same loan without them. */
export function extraPaymentSavings(input: LoanInput): { interestSaved: number; periodsSaved: number } | null {
  if (input.interestType !== 'reducing' || input.extraPayment <= 0) return null;
  const base = calculateLoan({ ...input, extraPayment: 0 });
  const withExtra = calculateLoan(input);
  return { interestSaved: base.totalInterest - withExtra.totalInterest, periodsSaved: base.periods - withExtra.periods };
}

/** Parses a percent like "7.25" (max 3 decimals). */
export function parseRate(input: string): number | null {
  const s = input.trim().replace('%', '').replace(',', '.');
  if (!/^\d{1,3}(\.\d{0,3})?$/.test(s)) return null;
  return Number(s);
}
