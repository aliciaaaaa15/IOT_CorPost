// src/app/select-plan.tsx
import React from 'react';
import { useRouter } from 'expo-router';
import { PlanSelectionScreen } from '@/screens/PlanSelectionScreen';

export default function SelectPlanRoute() {
  const router = useRouter();

  return (
    <PlanSelectionScreen
      onPlanConfirmed={() => {
        router.replace('/setup-ble');
      }}
    />
  );
}