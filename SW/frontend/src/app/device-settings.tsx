import React from 'react';
import { useRouter } from 'expo-router';
import { DeviceSettingsScreen } from '@/screens/DeviceSettingsScreen';

export default function DeviceSettingsRoute() {
  const router = useRouter();
  return (
    <DeviceSettingsScreen
      onBack={() => router.back()}
      onPairDevice={() => router.push('/setup-ble')}
    />
  );
}
