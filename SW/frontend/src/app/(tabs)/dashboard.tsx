// src/app/(tabs)/dashboard.tsx
import React from 'react';
import { useRouter } from 'expo-router';
import { HomeScreen } from '@/screens/HomeScreen';

export default function DashboardRoute() {
  const router = useRouter();
  return (
    <HomeScreen
      onPairDevice={() => router.push('/setup-ble')}
      onOpenAiCoach={() => router.push('/ai-coach')}
    />
  );
}