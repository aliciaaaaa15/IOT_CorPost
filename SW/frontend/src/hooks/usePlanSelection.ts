// src/hooks/usePlanSelection.ts
import { useState } from 'react';
import { PlanId } from '@/types/plan';

export function usePlanSelection(onPlanConfirmed: (planId: PlanId) => void) {
  const [selectedPlan, setSelectedPlan] = useState<PlanId>('premium');

  const handleConfirm = () => {
    // Aquí irá la llamada a tu authService/userService para guardar el plan
    onPlanConfirmed(selectedPlan);
  };

  return {
    selectedPlan,
    setSelectedPlan,
    handleConfirm,
  };
}