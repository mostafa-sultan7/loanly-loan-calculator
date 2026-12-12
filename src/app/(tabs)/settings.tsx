import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import React from 'react';
import { View } from 'react-native';

import { AppText, Button, Card, ListRow, Screen, SectionHeader, SelectField, ThemeModePicker } from '@/components/ui';
import { AboutSection } from '@/components/AboutSection';
import { APP_CONFIG } from '@/constants/app';
import { useCurrency } from '@/hooks/useSettings';
import { confirmDestructive, notify } from '@/lib/confirm';
import { CURRENCIES } from '@/lib/money';

export default function Settings() {
  const db = useSQLiteContext();
  const { code, setCode } = useCurrency();
  return (
    <Screen>
      <SectionHeader title="Preferences" />
      <Card>
        <View style={{ gap: 16 }}>
          <SelectField label="Currency for new calculations" value={code} searchable onChange={setCode} options={CURRENCIES.map((c) => ({ value: c.code, label: `${c.code} · ${c.name}`, description: c.symbol }))} />
          <AppText variant="caption" tone="muted">
            Saved calculations keep the currency they were made in.
          </AppText>
          <ThemeModePicker />
        </View>
      </Card>
      <SectionHeader title="About" />
      <Card>
        <ListRow title="How it’s calculated" subtitle="Formulas and assumptions" icon="school-outline" chevron onPress={() => router.push('/assumptions')} />
      </Card>
      <SectionHeader title="Data" />
      <Card>
        <Button
          title="Delete saved calculations"
          variant="danger"
          icon="trash-outline"
          onPress={async () => {
            if (await confirmDestructive('Delete all saved calculations?', 'This cannot be undone.', 'Delete')) {
              await db.runAsync('DELETE FROM loan_calculations');
              notify('Deleted');
            }
          }}
        />
      </Card>
      <AppText variant="caption" tone="subtle" align="center">
        {APP_CONFIG.name} gives estimates only, not official offers from a bank. Everything is calculated on this device.
      </AppText>
      <AboutSection />
    </Screen>
  );
}
