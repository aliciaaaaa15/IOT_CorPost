// src/screens/PlanSelectionScreen.tsx
import React from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CORPOST_PLANS } from '@/constants/plan';
import { ProfileStatus } from '@/components/ui/ProfileStatus';
import { PlanCard } from '@/components/onboarding/PlanCard';
import { usePlanSelection } from '@/hooks/usePlanSelection';
import { PlanId } from '@/types/plan';

interface PlanSelectionScreenProps {
  onPlanConfirmed: (planId: PlanId) => void;
}

export function PlanSelectionScreen({ onPlanConfirmed }: PlanSelectionScreenProps) {
  const {
    isProfileReady,
    loadFailed,
    reload,
    currentPlan,
    selectedPlan,
    setSelectedPlan,
    handleConfirm,
    isSaving,
  } = usePlanSelection(onPlanConfirmed);

  if (!isProfileReady) {
    return <ProfileStatus failed={loadFailed} onRetry={reload} />;
  }

  return (
    <SafeAreaView className="flex-1 bg-[#F4F7FD]">
      <ScrollView
        className="flex-1 px-5 pt-6"
        contentContainerClassName="pb-10"
        showsVerticalScrollIndicator={false}
      >
        <View className="flex-row items-center justify-between mb-5">
          <Text className="text-xl font-extrabold text-[#0F172A]">Choose Your Path</Text>
          <Text className="text-xs font-bold text-[#2563EB]">Flexible Upgrades</Text>
        </View>

        {CORPOST_PLANS.map((plan) => (
          <PlanCard
            key={plan.id}
            plan={plan}
            selected={selectedPlan === plan.id}
            isCurrent={currentPlan === plan.id}
            onSelect={setSelectedPlan}
          />
        ))}

        <Pressable
          onPress={handleConfirm}
          disabled={isSaving}
          className="bg-[#23458F] rounded-xl py-4 items-center mt-2 active:opacity-80"
        >
          <Text className="text-white font-bold text-base">{isSaving ? 'Saving...' : 'Continue with Selected Plan →'}</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}