// src/app/(tabs)/dashboard.tsx
import React from 'react';
import { useRouter } from 'expo-router';
import { HomeScreen } from '@/screens/HomeScreen';

export default function DashboardRoute() {
  const router = useRouter();
  return (
    <HomeScreen
      onOpenNotifications={() => router.push('/notifications')}
      onPairDevice={() => router.push('/setup-ble')}
    />
  );
}