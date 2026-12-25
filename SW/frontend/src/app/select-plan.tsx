import React from 'react';
import { useRouter } from 'expo-router';
import { useAuth } from '@/context/AuthContext';
import { PlanSelectionScreen } from '@/screens/PlanSelectionScreen';

export default function SelectPlanRoute() {
  const router = useRouter();
  const { isNewAccount, finishOnboarding } = useAuth();

  return (
    <PlanSelectionScreen
      onPlanConfirmed={() => {
        // After registering, continue to device setup. From settings, just go back
        if (isNewAccount) {
          finishOnboarding();
          router.replace('/setup-ble');
        } else {
          router.back();
        }
      }}
    />
  );
}
