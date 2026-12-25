import React from 'react';
import { useRouter } from 'expo-router';
import { AccountSettingsScreen } from '@/screens/AccountSettingsScreen';

export default function AccountSettingsRoute() {
  const router = useRouter();
  return (
    <AccountSettingsScreen
      onBack={() => router.back()}
      onChangePlan={() => router.push('/select-plan')}
    />
  );
}