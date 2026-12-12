import { useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import React from 'react';
import { ScrollView, View } from 'react-native';

import { AppText, BarChart, Card, LoadingView, Screen, SectionHeader } from '@/components/ui';
import { getCalculation, toLoanInput } from '@/db/repositories';
import { calculateLoan, FREQUENCY_LABEL } from '@/features/loan';
import { useFocusData } from '@/hooks/useAsync';
import { formatDate } from '@/lib/date';
import { formatMoney } from '@/lib/money';
import { useTheme } from '@/theme/ThemeProvider';
import { SWATCHES } from '@/theme/tokens';
import type { LoanCalculation } from '@/types/models';

export default function Compare() {
  const db = useSQLiteContext();
  const { colors, spacing } = useTheme();
  const { ids } = useLocalSearchParams<{ ids: string }>();
  const { data, loading } = useFocusData(async () => {
    const list = await Promise.all((ids ?? '').split(',').filter(Boolean).map((id) => getCalculation(db, id)));
    return list.filter((c): c is LoanCalculation => !!c).map((c) => ({ c, r: calculateLoan(toLoanInput(c)) }));
  }, [db, ids]);
  if (loading || !data) return <LoadingView />;

  type Item = { c: LoanCalculation; r: ReturnType<typeof calculateLoan> };
  const metric = (label: string, get: (x: Item) => number | string, lowerIsBetter = true, money = true) => {
    const values = data.map(get);
    const nums = values.filter((v): v is number => typeof v === 'number');
    const best = nums.length ? (lowerIsBetter ? Math.min(...nums) : Math.max(...nums)) : null;
    return (
      <View key={label} style={{ flexDirection: 'row', paddingVertical: 10, borderTopWidth: 1, borderTopColor: colors.border }}>
        <AppText variant="caption" tone="muted" style={{ width: 110 }}>
          {label}
        </AppText>
        {data.map((x, i) => {
          const v = values[i]!;
          const isBest = typeof v === 'number' && v === best && data.length > 1 && new Set(nums).size > 1;
          return (
            <AppText key={x.c.id} variant="caption" weight={isBest ? '700' : '400'} tone={isBest ? 'success' : 'default'} style={{ width: 120, textAlign: 'right' }}>
              {typeof v === 'number' ? (money ? formatMoney(v, x.c.currency) : String(v)) : v}
            </AppText>
          );
        })}
      </View>
    );
  };

  return (
    <Screen>
      <AppText variant="caption" tone="muted">
        The best value in each row is highlighted. Scenarios in different currencies aren’t converted.
      </AppText>
      <Card padded={false}>
        <ScrollView horizontal contentContainerStyle={{ padding: spacing.lg }}>
          <View>
            <View style={{ flexDirection: 'row', paddingBottom: 8 }}>
              <View style={{ width: 110 }} />
              {data.map((x, i) => (
                <View key={x.c.id} style={{ width: 120, alignItems: 'flex-end', gap: 4 }}>
                  <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: SWATCHES[(i * 6 + 10) % SWATCHES.length] }} />
                  <AppText variant="label" numberOfLines={2} style={{ textAlign: 'right' }}>
                    {x.c.name}
                  </AppText>
                </View>
              ))}
            </View>
            {metric('Installment', (x) => x.r.installment)}
            {metric('Total interest', (x) => x.r.totalInterest)}
            {metric('Total repayment', (x) => x.r.totalRepayment)}
            {metric('Total cost', (x) => x.r.totalCost)}
            {metric('Rate', (x) => `${x.c.annualInterestRate}% ${x.c.interestType === 'flat' ? 'flat' : 'red.'}`, true, false)}
            {metric('Effective APR', (x) => `${x.r.effectiveAnnualRate.toFixed(2)}%`, true, false)}
            {metric('Payments', (x) => `${x.r.periods} ${FREQUENCY_LABEL[x.c.paymentFrequency].toLowerCase()}`, true, false)}
            {metric('Payoff', (x) => formatDate(x.r.payoffDate, 'short') + ' ' + x.r.payoffDate.slice(0, 4), true, false)}
          </View>
        </ScrollView>
      </Card>
      <SectionHeader title="Total interest" />
      <Card>
        <BarChart
          data={data.map((x, i) => ({ label: x.c.name.slice(0, 10), value: x.r.totalInterest, color: SWATCHES[(i * 6 + 10) % SWATCHES.length] }))}
          showValues
          formatValue={(v) => formatMoney(v, data[0]?.c.currency ?? 'USD', { compact: true })}
          accessibilityLabel={`Total interest: ${data.map((x) => `${x.c.name} ${formatMoney(x.r.totalInterest, x.c.currency)}`).join(', ')}`}
        />
      </Card>
    </Screen>
  );
}
