import { useState } from 'react';
import { Alert } from 'react-native';
import { useUserProfile } from '@/context/UserProfileContext';
import { PlanId } from '@/types/plan';

export function usePlanSelection(onPlanConfirmed: (planId: PlanId) => void) {
  const { user, loadFailed, reload, updateProfile } = useUserProfile();
  const [choice, setChoice] = useState<PlanId | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const currentPlan: PlanId = user?.premium ? 'premium' : 'free';
  const selectedPlan = choice ?? currentPlan;

  const handleConfirm = async () => {
    if (isSaving) return;
    setIsSaving(true);
    try {
      // No request if the user keeps the current plan
      if (selectedPlan !== currentPlan) {
        await updateProfile({ premium: selectedPlan === 'premium' });
      }
      onPlanConfirmed(selectedPlan);
    } catch (error) {
      Alert.alert('Plan not saved', error instanceof Error ? error.message : 'Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  return {
    isProfileReady: user !== null,
    loadFailed,
    reload,
    currentPlan,
    selectedPlan,
    setSelectedPlan: setChoice,
    handleConfirm,
    isSaving,
  };
}
