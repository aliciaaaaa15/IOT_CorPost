import React from 'react';
import { useRouter } from 'expo-router';
import { SettingsScreen } from '@/screens/SettingsScreen';

export default function SettingsTabRoute() {
  const router = useRouter();
  return (
    <SettingsScreen
      onOpenAccountSettings={() => router.push('/account-settings')}
      onOpenDeviceSettings={() => router.push('/device-settings')}
    />
  );
}