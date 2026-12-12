import type { InterestType, PaymentFrequency } from '@/features/loan';

export interface LoanCalculation {
  id: string;
  name: string;
  currency: string;
  principal: number;
  annualInterestRate: number;
  durationMonths: number;
  interestType: InterestType;
  paymentFrequency: PaymentFrequency;
  downPayment: number;
  extraPayment: number;
  startDate: string;
  createdAt: string;
}
