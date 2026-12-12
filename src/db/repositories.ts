import type { SQLiteDatabase } from 'expo-sqlite';

import type { InterestType, LoanInput, PaymentFrequency } from '@/features/loan';
import { createId, nowISO } from '@/lib/id';
import type { LoanCalculation } from '@/types/models';

interface Row {
  id: string;
  name: string;
  currency: string;
  principal: number;
  annual_interest_rate: number;
  duration_months: number;
  interest_type: InterestType;
  payment_frequency: PaymentFrequency;
  down_payment: number;
  extra_payment: number;
  start_date: string;
  created_at: string;
}

const toCalc = (r: Row): LoanCalculation => ({
  id: r.id,
  name: r.name,
  currency: r.currency,
  principal: r.principal,
  annualInterestRate: r.annual_interest_rate,
  durationMonths: r.duration_months,
  interestType: r.interest_type,
  paymentFrequency: r.payment_frequency,
  downPayment: r.down_payment,
  extraPayment: r.extra_payment,
  startDate: r.start_date,
  createdAt: r.created_at,
});

export function toLoanInput(c: LoanCalculation): LoanInput {
  return {
    principal: c.principal,
    downPayment: c.downPayment,
    annualRate: c.annualInterestRate,
    durationMonths: c.durationMonths,
    interestType: c.interestType,
    frequency: c.paymentFrequency,
    extraPayment: c.extraPayment,
    startDate: c.startDate,
  };
}

export async function listCalculations(db: SQLiteDatabase): Promise<LoanCalculation[]> {
  return (await db.getAllAsync<Row>('SELECT * FROM loan_calculations ORDER BY created_at DESC')).map(toCalc);
}

export async function getCalculation(db: SQLiteDatabase, id: string): Promise<LoanCalculation | null> {
  const r = await db.getFirstAsync<Row>('SELECT * FROM loan_calculations WHERE id = ?', id);
  return r ? toCalc(r) : null;
}

export async function saveCalculation(db: SQLiteDatabase, name: string, currency: string, input: LoanInput, id?: string): Promise<string> {
  const vals = [name.trim(), currency, input.principal, input.annualRate, input.durationMonths, input.interestType, input.frequency, input.downPayment, input.extraPayment, input.startDate] as const;
  if (id) {
    await db.runAsync(
      `UPDATE loan_calculations SET name = ?, currency = ?, principal = ?, annual_interest_rate = ?, duration_months = ?, interest_type = ?,
       payment_frequency = ?, down_payment = ?, extra_payment = ?, start_date = ? WHERE id = ?`,
      ...vals, id,
    );
    return id;
  }
  const newId = createId();
  await db.runAsync(
    `INSERT INTO loan_calculations (name, currency, principal, annual_interest_rate, duration_months, interest_type, payment_frequency,
     down_payment, extra_payment, start_date, id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ...vals, newId, nowISO(),
  );
  return newId;
}

export async function renameCalculation(db: SQLiteDatabase, id: string, name: string): Promise<void> {
  await db.runAsync('UPDATE loan_calculations SET name = ? WHERE id = ?', name.trim(), id);
}

export async function deleteCalculation(db: SQLiteDatabase, id: string): Promise<void> {
  await db.runAsync('DELETE FROM loan_calculations WHERE id = ?', id);
}
