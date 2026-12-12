import { Tabs } from 'expo-router';
import React from 'react';
import { FloatingTabBar } from '@/components/FloatingTabBar';

export default function TabsLayout() {
  return (
    <Tabs
      tabBar={(props) => <FloatingTabBar {...props} />}
      screenOptions={{ headerShown: false }}
    >
      <Tabs.Screen name="index" options={{ title: 'Nhập vào' }} />
      <Tabs.Screen name="calendar" options={{ title: 'Lịch' }} />
      <Tabs.Screen name="reports" options={{ title: 'Báo cáo' }} />
      <Tabs.Screen name="budget" options={{ title: 'Ngân sách' }} />
      <Tabs.Screen name="more" options={{ title: 'Khác' }} />
    </Tabs>
  );
}
