import React from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { GuidedSetupScreen } from '@/screens/GuidedSetupScreen';

export default function SetupBleRoute() {
  const router = useRouter();
  const { returnTo } = useLocalSearchParams<{ returnTo?: string }>();

  return (
    <GuidedSetupScreen
      onFinish={() => {
        if (returnTo) {
          router.replace(returnTo as never);
          return;
        }
        router.replace('/(tabs)/dashboard');
      }}
    />
  );
}