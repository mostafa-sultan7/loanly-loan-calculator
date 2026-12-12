import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import React, { useState } from 'react';
import { Pressable, View } from 'react-native';

import { AppText, Badge, Button, Card, EmptyState, LoadingView, Screen } from '@/components/ui';
import { listCalculations, toLoanInput } from '@/db/repositories';
import { calculateLoan, FREQUENCY_LABEL } from '@/features/loan';
import { useFocusData } from '@/hooks/useAsync';
import { formatMoney } from '@/lib/money';
import { useTheme } from '@/theme/ThemeProvider';

export default function Saved() {
  const db = useSQLiteContext();
  const { colors } = useTheme();
  const [selected, setSelected] = useState<string[]>([]);
  const { data, loading } = useFocusData(() => listCalculations(db), [db]);
  if (loading || !data) return <LoadingView />;

  const toggle = (id: string) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : s.length >= 3 ? s : [...s, id]));

  return (
    <Screen
      footer={
        data.length >= 2 ? (
          <Button
            title={selected.length >= 2 ? `Compare ${selected.length} scenarios` : 'Select 2–3 to compare'}
            icon="git-compare-outline"
            disabled={selected.length < 2}
            onPress={() => router.push({ pathname: '/compare', params: { ids: selected.join(',') } })}
          />
        ) : undefined
      }
    >
      {data.length === 0 ? (
        <EmptyState icon="bookmark-outline" title="No saved calculations" message="Run a calculation and tap “Save” to keep it here and compare scenarios." actionLabel="New calculation" onAction={() => router.navigate('/')} />
      ) : (
        data.map((c) => {
          const r = calculateLoan(toLoanInput(c));
          const on = selected.includes(c.id);
          return (
            <Card key={c.id} onPress={() => router.push({ pathname: '/loan/[id]', params: { id: c.id } })} accessibilityLabel={`${c.name}, installment ${formatMoney(r.installment, c.currency)}`}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <Pressable onPress={() => toggle(c.id)} accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={`Select ${c.name} for comparison`} hitSlop={10} style={{ padding: 4 }}>
                  <Ionicons name={on ? 'checkbox' : 'square-outline'} size={24} color={on ? colors.primary : colors.textSubtle} />
                </Pressable>
                <View style={{ flex: 1, gap: 2 }}>
                  <AppText variant="subheading">{c.name}</AppText>
                  <AppText variant="caption" tone="muted">
                    {formatMoney(c.principal - c.downPayment, c.currency)} · {c.annualInterestRate}% · {c.durationMonths % 12 === 0 ? `${c.durationMonths / 12} yr` : `${c.durationMonths} mo`}
                  </AppText>
                  <View style={{ flexDirection: 'row', gap: 6, marginTop: 4 }}>
                    <Badge label={c.interestType === 'flat' ? 'Flat' : 'Reducing'} tone={c.interestType === 'flat' ? 'warning' : 'primary'} />
                    <Badge label={FREQUENCY_LABEL[c.paymentFrequency]} tone="muted" />
                  </View>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <AppText variant="subheading">{formatMoney(r.installment, c.currency)}</AppText>
                  <AppText variant="caption" tone="muted">
                    interest {formatMoney(r.totalInterest, c.currency, { compact: true })}
                  </AppText>
                </View>
              </View>
            </Card>
          );
        })
      )}
    </Screen>
  );
}
