// src/components/onboarding/PlanCard.tsx
import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { PlanOption } from '@/types/plan';

interface PlanCardProps {
  plan: PlanOption;
  selected: boolean;
  isCurrent: boolean;
  onSelect: (id: PlanOption['id']) => void;
}

export function PlanCard({ plan, selected, isCurrent, onSelect }: PlanCardProps) {
  const isHighlighted = selected || plan.isRecommended;

  return (
    <Pressable
      onPress={() => onSelect(plan.id)}
      className={`bg-white rounded-2xl p-5 mb-4 border-2 shadow-sm overflow-hidden ${
        selected
          ? 'border-[#2563EB]'
          : plan.isRecommended
          ? 'border-[#93C5FD]'
          : 'border-[#E2E8F0]'
      }`}
    >
      {/* Badge superior derecho */}
      {plan.isRecommended ? (
        <View className="absolute top-0 right-0 bg-[#1764D8] px-4 py-1.5 rounded-bl-xl">
          <Text className="text-white text-xs font-bold">{plan.badgeText}</Text>
        </View>
      ) : (
        <View className="absolute top-4 right-4 bg-[#EEF3FF] px-3 py-1 rounded-full">
          <Text className="text-[#1E3A8A] text-xs font-semibold">{plan.badgeText}</Text>
        </View>
      )}

      <Text
        className={`text-xs font-bold tracking-wider mb-1 ${
          plan.isRecommended ? 'text-[#2563EB]' : 'text-[#475569]'
        }`}
      >
        {plan.tierLabel}
      </Text>

      <Text
        className={`text-2xl font-extrabold mb-2 ${
          plan.isRecommended ? 'text-[#173B82]' : 'text-[#0F172A]'
        }`}
      >
        {plan.title}
      </Text>

      {isCurrent && (
        <Text className="text-xs font-bold text-[#16A34A] mb-2">✓ Your current plan</Text>
      )}

      <Text className="text-sm text-[#475569] leading-5 mb-4">{plan.description}</Text>

      <View className="border-t border-[#F1F5F9] pt-3 gap-2.5">
        {plan.features.map((feature) => (
          <View key={feature} className="flex-row items-center">
            <Ionicons name="checkmark-circle-outline" size={18} color="#2563EB" />
            <Text className="text-sm text-[#334155] ml-2">{feature}</Text>
          </View>
        ))}
      </View>

      {isHighlighted && selected && (
        <View className="mt-4 self-start flex-row items-center bg-[#EEF3FF] px-2.5 py-1 rounded-full">
          <View className="w-2 h-2 rounded-full bg-[#2563EB] mr-1.5" />
          <Text className="text-[11px] font-bold text-[#173B82]">Selected</Text>
        </View>
      )}
    </Pressable>
  );
}