// src/hooks/usePlanSelection.ts
import { useState } from 'react';
import { PlanId } from '@/types/plan';

export function usePlanSelection(
  onPlanConfirmed: (planId: PlanId) => void,
  onSkip?: () => void
) {
  const [selectedPlan, setSelectedPlan] = useState<PlanId>('premium');

  const handleConfirm = () => {
    // Aquí irá la llamada a tu authService/userService para guardar el plan
    onPlanConfirmed(selectedPlan);
  };

  const handleSkip = () => {
    if (onSkip) {
      onSkip();
      return;
    }
    onPlanConfirmed('free' as PlanId);
  };

  return {
    selectedPlan,
    setSelectedPlan,
    handleConfirm,
    handleSkip,
  };
}