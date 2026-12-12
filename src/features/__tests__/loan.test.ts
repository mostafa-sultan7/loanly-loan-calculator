import { calculateLoan, extraPaymentSavings, numberOfPeriods, parseRate, paymentDate, solvePeriodicRate, validateLoan, type LoanInput } from '../loan';

const base: LoanInput = {
  principal: 10_000_00,
  downPayment: 0,
  annualRate: 6,
  durationMonths: 12,
  interestType: 'reducing',
  frequency: 'monthly',
  extraPayment: 0,
  startDate: '2025-01-15',
};

const sumOf = (rows: { principal: number; extra: number }[]) => rows.reduce((a, r) => a + r.principal + r.extra, 0);

describe('reducing balance', () => {
  it('matches the standard annuity formula', () => {
    const r = calculateLoan(base);
    // 10,000 at 6% over 12 months → 860.66 per month (well-known reference value)
    expect(r.installment).toBe(86066);
    expect(r.periods).toBe(12);
    expect(r.totalInterest).toBe(r.totalRepayment - 10_000_00);
    expect(r.totalInterest).toBeGreaterThan(32700);
    expect(r.totalInterest).toBeLessThan(32850);
  });

  it('amortizes to exactly zero', () => {
    const r = calculateLoan({ ...base, principal: 250_000_00, annualRate: 4.5, durationMonths: 360 });
    expect(r.schedule[r.schedule.length - 1]!.balance).toBe(0);
    expect(sumOf(r.schedule)).toBe(250_000_00);
    expect(r.installment).toBe(126671); // 1,266.71 reference
  });

  it('handles zero-interest loans', () => {
    const r = calculateLoan({ ...base, principal: 1000_00, annualRate: 0, durationMonths: 3 });
    expect(r.totalInterest).toBe(0);
    expect(r.schedule.map((s) => s.payment)).toEqual([33333, 33333, 33334]);
    expect(r.totalRepayment).toBe(1000_00);
  });

  it('applies the down payment', () => {
    const r = calculateLoan({ ...base, downPayment: 2_000_00 });
    expect(r.financed).toBe(8_000_00);
    expect(r.totalCost).toBe(r.totalRepayment + 2_000_00);
  });

  it('extra payments shorten the loan and save interest', () => {
    const input = { ...base, principal: 20_000_00, durationMonths: 60, extraPayment: 200_00 };
    const r = calculateLoan(input);
    expect(r.periods).toBeLessThan(60);
    expect(r.schedule[r.schedule.length - 1]!.balance).toBe(0);
    expect(sumOf(r.schedule)).toBe(20_000_00);
    const s = extraPaymentSavings(input)!;
    expect(s.interestSaved).toBeGreaterThan(0);
    expect(s.periodsSaved).toBe(60 - r.periods);
  });
});

describe('flat interest', () => {
  it('charges interest on the original amount for the whole term', () => {
    const r = calculateLoan({ ...base, interestType: 'flat', principal: 12_000_00, annualRate: 10, durationMonths: 24 });
    expect(r.totalInterest).toBe(2_400_00);
    expect(r.installment).toBe(600_00);
    expect(r.schedule.every((s) => s.interest === 100_00)).toBe(true);
    expect(r.schedule[r.schedule.length - 1]!.balance).toBe(0);
  });
  it('has a higher effective rate than its nominal rate', () => {
    const r = calculateLoan({ ...base, interestType: 'flat', annualRate: 10, durationMonths: 24 });
    expect(r.effectiveAnnualRate).toBeGreaterThan(17);
    expect(r.effectiveAnnualRate).toBeLessThan(19);
  });
  it('distributes rounding so totals are exact', () => {
    const r = calculateLoan({ ...base, interestType: 'flat', principal: 1000_01, annualRate: 7, durationMonths: 7 });
    expect(r.schedule.reduce((a, s) => a + s.payment, 0)).toBe(r.totalRepayment);
  });
});

describe('helpers', () => {
  it('counts periods per frequency', () => {
    expect(numberOfPeriods(12, 'monthly')).toBe(12);
    expect(numberOfPeriods(12, 'biweekly')).toBe(26);
    expect(numberOfPeriods(12, 'weekly')).toBe(52);
    expect(numberOfPeriods(12, 'quarterly')).toBe(4);
  });
  it('computes payment dates', () => {
    expect(paymentDate('2025-01-31', 'monthly', 1)).toBe('2025-02-28');
    expect(paymentDate('2025-01-31', 'monthly', 2)).toBe('2025-03-31');
    expect(paymentDate('2025-01-01', 'biweekly', 2)).toBe('2025-01-29');
  });
  it('solves the periodic rate', () => {
    expect(solvePeriodicRate(1000000, 86066, 12) * 12 * 100).toBeCloseTo(6, 2);
    expect(solvePeriodicRate(1000, 100, 10)).toBe(0);
  });
  it('validates inputs', () => {
    expect(validateLoan(base)).toEqual({});
    const e = validateLoan({ ...base, principal: 0, annualRate: 120, durationMonths: 0, downPayment: -1 });
    expect(Object.keys(e).sort()).toEqual(['annualRate', 'downPayment', 'durationMonths', 'principal']);
    expect(validateLoan({ ...base, downPayment: base.principal }).downPayment).toBeDefined();
  });
  it('parses rates', () => {
    expect(parseRate('7.125')).toBe(7.125);
    expect(parseRate('7,5')).toBe(7.5);
    expect(parseRate('x')).toBeNull();
  });
});
