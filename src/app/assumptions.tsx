import React from 'react';
import { View } from 'react-native';

import { AppText, Card, Screen } from '@/components/ui';

const SECTIONS: { title: string; body: string[] }[] = [
  {
    title: 'Reducing balance (amortizing)',
    body: [
      'Periodic rate r = annual rate ÷ payments per year. Number of payments n = months × payments per year ÷ 12.',
      'Installment = P × r ÷ (1 − (1 + r)^−n), rounded to the nearest cent. With 0% interest it is simply P ÷ n.',
      'Each period, interest = remaining balance × r (rounded) and the rest of the installment repays principal. The last payment is adjusted so the balance ends at exactly zero.',
      'Extra payments go entirely to principal. They don’t change the installment, but the loan ends sooner and costs less interest.',
    ],
  },
  {
    title: 'Flat rate',
    body: [
      'Total interest = amount financed × annual rate × years, charged on the original amount for the whole term even as you repay.',
      'Interest and principal are spread evenly over all payments. Leftover cents go to the first payments so totals are exact.',
      'Because you pay interest on money you’ve already repaid, the effective annual rate (APR) is much higher than the quoted flat rate. For example, 10% flat over 2 years is about 18% APR. The app solves for this equivalent rate.',
      'Extra payments are not modelled for flat-rate loans, since lenders handle early repayment of flat loans in different ways.',
    ],
  },
  {
    title: 'Other assumptions',
    body: [
      'Down payment is subtracted from the loan amount before interest is calculated. “Total loan cost” adds it back.',
      'The first payment is one period after the start date. Monthly payments keep the same day of month, using the last day in shorter months.',
      'Bi-weekly means 26 payments per year and weekly means 52.',
      'Fees, insurance, taxes, variable rates and promotional periods are not included.',
    ],
  },
];

export default function Assumptions() {
  return (
    <Screen bottomInset>
      {SECTIONS.map((s) => (
        <Card key={s.title}>
          <AppText variant="heading" accessibilityRole="header" style={{ marginBottom: 8 }}>
            {s.title}
          </AppText>
          <View style={{ gap: 8 }}>
            {s.body.map((b) => (
              <AppText key={b} tone="muted">
                • {b}
              </AppText>
            ))}
          </View>
        </Card>
      ))}
      <AppText variant="caption" tone="subtle" align="center">
        Results are estimates for comparison and planning. They are not official offers from a bank or lender.
      </AppText>
    </Screen>
  );
}
