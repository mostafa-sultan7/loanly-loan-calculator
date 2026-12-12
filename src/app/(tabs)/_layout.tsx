import { Tabs } from 'expo-router';
import React from 'react';

import { tabIcon, useTabOptions } from '@/components/AppProviders';

export default function TabsLayout() {
  const options = useTabOptions();
  return (
    <Tabs screenOptions={options}>
      <Tabs.Screen name="index" options={{ title: 'Loan calculator', tabBarLabel: 'Calculator', tabBarIcon: tabIcon('calculator') }} />
      <Tabs.Screen name="saved" options={{ title: 'Saved calculations', tabBarLabel: 'Saved', tabBarIcon: tabIcon('bookmark') }} />
      <Tabs.Screen name="settings" options={{ title: 'Settings', tabBarIcon: tabIcon('settings') }} />
    </Tabs>
  );
}
