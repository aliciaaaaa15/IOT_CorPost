import React from 'react';
import { useRouter } from 'expo-router';
import { GuidedSetupScreen } from '@/screens/GuidedSetupScreen';

export default function SetupBleRoute() {
  const router = useRouter();
  return (
  <GuidedSetupScreen onFinish={() => router.replace('/(tabs)/dashboard')} />
);
}