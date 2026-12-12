import { useLocalSearchParams } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { FlatList, View } from 'react-native';

import { AppText, Button, EmptyState, SegmentedControl } from '@/components/ui';
import { calculateLoan, type ScheduleRow } from '@/features/loan';
import { decodeLoan } from '@/features/params';
import { toCsv } from '@/lib/csv';
import { notify } from '@/lib/confirm';
import { formatDate, todayKey } from '@/lib/date';
import { getCurrency, toInputString } from '@/lib/money';
import { shareTextFile } from '@/services/share';
import { formatMoney } from '@/lib/money';
import { useTheme } from '@/theme/ThemeProvider';

type View_ = 'payments' | 'yearly';

interface YearRow {
  year: string;
  payment: number;
  principal: number;
  interest: number;
  balance: number;
}

function byYear(rows: readonly ScheduleRow[]): YearRow[] {
  const map = new Map<string, YearRow>();
  for (const r of rows) {
    const y = r.date.slice(0, 4);
    const row = map.get(y) ?? { year: y, payment: 0, principal: 0, interest: 0, balance: 0 };
    row.payment += r.payment;
    row.principal += r.principal + r.extra;
    row.interest += r.interest;
    row.balance = r.balance;
    map.set(y, row);
  }
  return [...map.values()];
}

export default function Schedule() {
  const { colors, spacing } = useTheme();
  const { q } = useLocalSearchParams<{ q: string }>();
  const input = useMemo(() => decodeLoan(q), [q]);
  const result = useMemo(() => (input ? calculateLoan(input) : null), [input]);
  const [view, setView] = useState<View_>('payments');
  if (!input || !result) return <EmptyState icon="alert-circle-outline" title="Nothing to show" />;
  const cur = input.currency;
  const cell = { flex: 1, textAlign: 'right' as const };

  const header = (cols: string[]) => (
    <View style={{ flexDirection: 'row', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: colors.border, backgroundColor: colors.background }}>
      {cols.map((c, i) => (
        <AppText key={c} variant="caption" tone="muted" weight="600" style={i === 0 ? { width: view === 'payments' ? 74 : 48 } : cell}>
          {c}
        </AppText>
      ))}
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <View style={{ padding: spacing.lg, paddingBottom: 0, gap: spacing.sm }}>
        <SegmentedControl value={view} onChange={setView} options={[{ value: 'payments', label: `All ${result.periods} payments` }, { value: 'yearly', label: 'By year' }]} />
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          <AppText variant="caption" tone="muted" style={{ flex: 1 }}>
            Amounts in {cur}. “Principal” includes any extra payment.
          </AppText>
          <Button
            title="Export CSV"
            size="sm"
            variant="secondary"
            icon="share-outline"
            onPress={async () => {
              const d = getCurrency(cur).decimals;
              const csv = toCsv(
                ['Payment', 'Date', 'Payment amount', 'Principal', 'Extra', 'Interest', 'Remaining balance'],
                result.schedule.map((r) => [r.number, r.date, toInputString(r.payment, d), toInputString(r.principal, d), toInputString(r.extra, d), toInputString(r.interest, d), toInputString(r.balance, d)]),
              );
              try {
                await shareTextFile(`amortization-${todayKey()}.csv`, csv, 'text/csv');
              } catch (e) {
                notify('Export failed', e instanceof Error ? e.message : String(e));
              }
            }}
          />
        </View>
      </View>
      {view === 'payments' ? (
        <FlatList
          data={result.schedule}
          keyExtractor={(r) => String(r.number)}
          stickyHeaderIndices={[0]}
          ListHeaderComponent={header(['#  Date', 'Principal', 'Interest', 'Balance'])}
          contentContainerStyle={{ paddingHorizontal: spacing.lg, paddingBottom: 40 }}
          initialNumToRender={30}
          renderItem={({ item }) => (
            <View
              accessible
              accessibilityLabel={`Payment ${item.number} on ${formatDate(item.date)}: principal ${formatMoney(item.principal + item.extra, cur)}, interest ${formatMoney(item.interest, cur)}, remaining ${formatMoney(item.balance, cur)}`}
              style={{ flexDirection: 'row', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: colors.border }}
            >
              <View style={{ width: 74 }}>
                <AppText variant="caption" weight="600">
                  {item.number}
                </AppText>
                <AppText variant="caption" tone="muted">
                  {formatDate(item.date, 'short')} ’{item.date.slice(2, 4)}
                </AppText>
              </View>
              <AppText variant="caption" style={cell}>
                {formatMoney(item.principal + item.extra, cur)}
              </AppText>
              <AppText variant="caption" tone="danger" style={cell}>
                {formatMoney(item.interest, cur)}
              </AppText>
              <AppText variant="caption" weight="600" style={cell}>
                {formatMoney(item.balance, cur)}
              </AppText>
            </View>
          )}
        />
      ) : (
        <FlatList
          data={byYear(result.schedule)}
          keyExtractor={(r) => r.year}
          stickyHeaderIndices={[0]}
          ListHeaderComponent={header(['Year', 'Principal', 'Interest', 'Balance'])}
          contentContainerStyle={{ paddingHorizontal: spacing.lg, paddingBottom: 40 }}
          renderItem={({ item }) => (
            <View style={{ flexDirection: 'row', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.border }}>
              <AppText variant="caption" weight="600" style={{ width: 48 }}>
                {item.year}
              </AppText>
              <AppText variant="caption" style={cell}>
                {formatMoney(item.principal, cur)}
              </AppText>
              <AppText variant="caption" tone="danger" style={cell}>
                {formatMoney(item.interest, cur)}
              </AppText>
              <AppText variant="caption" weight="600" style={cell}>
                {formatMoney(item.balance, cur)}
              </AppText>
            </View>
          )}
        />
      )}
    </View>
  );
}
