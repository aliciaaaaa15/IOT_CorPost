import React from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { PlanSelectionScreen } from '@/screens/PlanSelectionScreen';

export default function SelectPlanRoute() {
  const router = useRouter();
  const { returnTo } = useLocalSearchParams<{ returnTo?: string }>();

  return (
    <PlanSelectionScreen
      onPlanConfirmed={() => {
        if (returnTo) {
          router.replace(returnTo as never);
          return;
        }
        router.replace('/setup-ble');
      }}
    />
  );
}