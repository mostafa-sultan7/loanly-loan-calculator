import { router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import React, { useMemo, useState } from 'react';
import { View } from 'react-native';

import { AppText, Button, Card, Divider, DonutChart, EmptyState, Legend, Row, Screen, SectionHeader, Sheet, StatCard, TextField } from '@/components/ui';
import { saveCalculation } from '@/db/repositories';
import { calculateLoan, extraPaymentSavings, FREQUENCY_LABEL } from '@/features/loan';
import { decodeLoan } from '@/features/params';
import { notify } from '@/lib/confirm';
import { formatDate } from '@/lib/date';
import { formatMoney, formatPercent } from '@/lib/money';
import { useTheme } from '@/theme/ThemeProvider';

export default function Results() {
  const db = useSQLiteContext();
  const { colors, spacing } = useTheme();
  const { q, savedId, savedName } = useLocalSearchParams<{ q: string; savedId?: string; savedName?: string }>();
  const input = useMemo(() => decodeLoan(q), [q]);
  const result = useMemo(() => (input ? calculateLoan(input) : null), [input]);
  const savings = useMemo(() => (input ? extraPaymentSavings(input) : null), [input]);
  const [saveOpen, setSaveOpen] = useState(false);
  const [name, setName] = useState(savedName || '');
  const [nameError, setNameError] = useState<string>();

  if (!input || !result) return <Screen><EmptyState icon="alert-circle-outline" title="Nothing to show" message="Go back and enter the loan details." actionLabel="Back" onAction={() => router.back()} /></Screen>;
  const cur = input.currency;
  const per = FREQUENCY_LABEL[input.frequency].toLowerCase();
  const principalShare = result.totalRepayment ? result.financed / result.totalRepayment : 1;

  const save = async () => {
    if (!name.trim()) return setNameError('Give this scenario a name.');
    try {
      await saveCalculation(db, name, cur, input, savedId || undefined);
      setSaveOpen(false);
      notify(savedId ? 'Calculation updated' : 'Calculation saved', 'Find it in the Saved tab.');
    } catch (e) {
      notify('Could not save', e instanceof Error ? e.message : String(e));
    }
  };

  return (
    <Screen>
      <Card tone="primary">
        <AppText variant="label" tone="onPrimary" style={{ opacity: 0.85 }}>
          {FREQUENCY_LABEL[input.frequency]} installment
        </AppText>
        <AppText variant="display" tone="onPrimary">
          {formatMoney(result.installment, cur)}
        </AppText>
        <AppText variant="label" tone="onPrimary" style={{ opacity: 0.9 }}>
          {result.periods} payments · paid off {formatDate(result.payoffDate)}
        </AppText>
      </Card>

      <Row>
        <StatCard label="Total interest" value={formatMoney(result.totalInterest, cur)} tone="danger" />
        <StatCard label="Total repayment" value={formatMoney(result.totalRepayment, cur)} />
      </Row>
      <Row>
        <StatCard label="Total loan cost" value={formatMoney(result.totalCost, cur)} hint={input.downPayment ? 'incl. down payment' : undefined} />
        <StatCard label={input.interestType === 'flat' ? 'Effective rate (APR)' : 'Interest rate'} value={`${result.effectiveAnnualRate.toFixed(2)}%`} hint={input.interestType === 'flat' ? `quoted ${input.annualRate}% flat` : 'reducing balance'} tone={input.interestType === 'flat' ? 'warning' : 'default'} />
      </Row>

      {savings ? (
        <Card tone="alt">
          <AppText variant="subheading" tone="success">
            Extra payments save {formatMoney(savings.interestSaved, cur)}
          </AppText>
          <AppText variant="caption" tone="muted">
            and finish {savings.periodsSaved} payment{savings.periodsSaved === 1 ? '' : 's'} early.
          </AppText>
        </Card>
      ) : null}

      <SectionHeader title="Principal vs interest" />
      <Card>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.lg }}>
          <DonutChart
            size={130}
            slices={[
              { label: 'Principal', value: result.financed, color: colors.primary },
              { label: 'Interest', value: result.totalInterest, color: colors.danger },
            ]}
            centerValue={formatPercent(principalShare)}
            centerLabel="principal"
            accessibilityLabel={`Principal ${formatMoney(result.financed, cur)}, interest ${formatMoney(result.totalInterest, cur)}`}
          />
          <Legend
            items={[
              { label: 'Principal (financed)', color: colors.primary, value: formatMoney(result.financed, cur) },
              { label: 'Interest', color: colors.danger, value: formatMoney(result.totalInterest, cur) },
              ...(input.downPayment ? [{ label: 'Down payment', color: colors.textSubtle, value: formatMoney(input.downPayment, cur) }] : []),
            ]}
          />
        </View>
      </Card>

      <SectionHeader title="First payments" actionLabel="Full schedule" onAction={() => router.push({ pathname: '/schedule', params: { q } })} />
      <Card>
        {result.schedule.slice(0, 4).map((r, i) => (
          <View key={r.number}>
            {i ? <Divider /> : null}
            <View style={{ flexDirection: 'row', paddingVertical: 10, gap: 8 }}>
              <AppText variant="label" style={{ width: 28 }}>
                {r.number}
              </AppText>
              <View style={{ flex: 1 }}>
                <AppText variant="label">{formatMoney(r.payment, cur)}</AppText>
                <AppText variant="caption" tone="muted">
                  {formatDate(r.date)} · principal {formatMoney(r.principal + r.extra, cur)} · interest {formatMoney(r.interest, cur)}
                </AppText>
              </View>
            </View>
          </View>
        ))}
      </Card>

      <Button title={savedId ? 'Update saved calculation' : 'Save calculation'} icon="bookmark-outline" onPress={() => setSaveOpen(true)} />
      <Button title="View full schedule" variant="secondary" icon="list-outline" onPress={() => router.push({ pathname: '/schedule', params: { q } })} />
      <AppText variant="caption" tone="subtle" align="center">
        Estimates for planning only. This is not an offer from any lender. Real loans may include fees, insurance and different rounding. Payments are {per}.
      </AppText>

      <Sheet visible={saveOpen} onClose={() => setSaveOpen(false)} title="Save calculation">
        <View style={{ padding: 16, gap: 12 }}>
          <TextField label="Name" value={name} onChangeText={(t) => { setName(t); setNameError(undefined); }} placeholder="e.g. Car loan, Bank A" error={nameError} maxLength={40} autoFocus />
          <Button title="Save" onPress={save} />
        </View>
      </Sheet>
    </Screen>
  );
}
