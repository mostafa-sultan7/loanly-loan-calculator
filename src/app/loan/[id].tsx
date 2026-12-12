import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import React, { useState } from 'react';
import { View } from 'react-native';

import { AppText, Button, Card, Divider, EmptyState, IconButton, LoadingView, Row, Screen, Sheet, StatCard, TextField } from '@/components/ui';
import { deleteCalculation, getCalculation, renameCalculation, toLoanInput } from '@/db/repositories';
import { calculateLoan, FREQUENCY_LABEL } from '@/features/loan';
import { encodeLoan } from '@/features/params';
import { useFocusData } from '@/hooks/useAsync';
import { confirmDestructive } from '@/lib/confirm';
import { formatDate, formatDateTime } from '@/lib/date';
import { formatMoney } from '@/lib/money';

function Field({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 10 }}>
      <AppText tone="muted">{label}</AppText>
      <AppText>{value}</AppText>
    </View>
  );
}

export default function LoanDetails() {
  const db = useSQLiteContext();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: c, loading, reload } = useFocusData(() => getCalculation(db, id), [db, id]);
  const [renaming, setRenaming] = useState<string | null>(null);
  if (loading) return <LoadingView />;
  if (!c) return <Screen><EmptyState icon="alert-circle-outline" title="Calculation not found" actionLabel="Back" onAction={() => router.back()} /></Screen>;
  const input = toLoanInput(c);
  const r = calculateLoan(input);
  const q = encodeLoan(input, c.currency);
  const fields: [string, string][] = [
    ['Loan amount', formatMoney(c.principal, c.currency)],
    ['Down payment', formatMoney(c.downPayment, c.currency)],
    ['Financed', formatMoney(r.financed, c.currency)],
    ['Annual rate', `${c.annualInterestRate}% ${c.interestType === 'flat' ? 'flat' : 'reducing'}`],
    ['Duration', c.durationMonths % 12 === 0 ? `${c.durationMonths / 12} years` : `${c.durationMonths} months`],
    ['Payments', `${FREQUENCY_LABEL[c.paymentFrequency]} × ${r.periods}`],
    ...(c.extraPayment ? ([['Extra per payment', formatMoney(c.extraPayment, c.currency)]] as [string, string][]) : []),
    ['Start date', formatDate(c.startDate)],
    ['Payoff date', formatDate(r.payoffDate)],
  ];

  return (
    <>
      <Stack.Screen options={{ title: c.name, headerRight: () => <IconButton icon="pencil" accessibilityLabel="Rename" onPress={() => setRenaming(c.name)} /> }} />
      <Screen>
        <Row>
          <StatCard label="Installment" value={formatMoney(r.installment, c.currency)} />
          <StatCard label="Total interest" value={formatMoney(r.totalInterest, c.currency)} tone="danger" />
        </Row>
        <Row>
          <StatCard label="Total repayment" value={formatMoney(r.totalRepayment, c.currency)} />
          <StatCard label="Total cost" value={formatMoney(r.totalCost, c.currency)} />
        </Row>
        <Card>
          {fields.map(([l, v], i) => (
            <View key={l}>
              {i ? <Divider /> : null}
              <Field label={l} value={v} />
            </View>
          ))}
        </Card>
        <AppText variant="caption" tone="subtle">
          Saved {formatDateTime(c.createdAt)}
        </AppText>
        <Button title="View results" icon="analytics-outline" onPress={() => router.push({ pathname: '/results', params: { q, savedId: c.id, savedName: c.name } })} />
        <Button title="Amortization schedule" variant="secondary" icon="list-outline" onPress={() => router.push({ pathname: '/schedule', params: { q } })} />
        <Button title="Edit in calculator" variant="secondary" icon="create-outline" onPress={() => router.navigate({ pathname: '/', params: { loadId: c.id } })} />
        <Button
          title="Delete"
          variant="danger"
          icon="trash-outline"
          onPress={async () => {
            if (await confirmDestructive('Delete calculation?', `“${c.name}” will be removed.`)) {
              await deleteCalculation(db, c.id);
              router.back();
            }
          }}
        />
      </Screen>
      <Sheet visible={renaming !== null} onClose={() => setRenaming(null)} title="Rename">
        <View style={{ padding: 16, gap: 12 }}>
          <TextField label="Name" value={renaming ?? ''} onChangeText={setRenaming} maxLength={40} autoFocus />
          <Button
            title="Save"
            disabled={!renaming?.trim()}
            onPress={async () => {
              await renameCalculation(db, c.id, renaming!);
              setRenaming(null);
              await reload();
            }}
          />
        </View>
      </Sheet>
    </>
  );
}
