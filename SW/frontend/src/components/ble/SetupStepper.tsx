import React from 'react';
import { Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SetupStep } from '@/hooks/useGuidedSetup';

const STEPS = ['Connect', 'Wear', 'Calibrate'] as const;

export function SetupStepper({ currentStep }: { currentStep: SetupStep }) {
  return (
    <View className="bg-white rounded-2xl p-4 mb-4 border border-[#E5EAF3] shadow-sm flex-row items-center justify-between">
      {STEPS.map((label, idx) => {
        const stepNum = idx + 1;
        const isDone = currentStep > stepNum;
        const isCurrent = currentStep === stepNum;

        return (
          <View key={label} className="items-center flex-1">
            <View
              className={`w-8 h-8 rounded-full items-center justify-center mb-1 ${
                isDone || isCurrent ? 'bg-[#173B82]' : 'bg-[#E2E8F0]'
              }`}
            >
              {isDone ? (
                <Ionicons name="checkmark" size={16} color="#FFFFFF" />
              ) : (
                <Text className={`text-xs font-bold ${isCurrent ? 'text-white' : 'text-[#64748B]'}`}>
                  {stepNum}
                </Text>
              )}
            </View>
            <Text
              className={`text-xs ${
                isDone || isCurrent ? 'font-bold text-[#101D35]' : 'text-[#94A3B8]'
              }`}
            >
              {label}
            </Text>
          </View>
        );
      })}
    </View>
  );
}