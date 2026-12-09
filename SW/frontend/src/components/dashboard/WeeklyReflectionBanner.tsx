// src/components/dashboard/WeeklyReflectionBanner.tsx
import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

export function WeeklyReflectionBanner({ onPress }: { onPress: () => void }) {
  return (
    <View className="bg-[#E8F0FE] rounded-2xl p-5 mt-4 border border-[#D2E3FC]">
      <View className="flex-row items-start">
        <View className="w-10 h-10 rounded-xl bg-[#173B82] items-center justify-center mr-3">
          <Ionicons name="sparkles" size={20} color="#FFFFFF" />
        </View>
        <View className="flex-1">
          <Text className="text-base font-extrabold text-[#173B82]">
            Your Weekly AI Reflection is ready
          </Text>
          <Text className="text-xs text-[#475569] mt-1 leading-5">
            Share your week's context for a personalized report to help identify afternoon fatigue
            patterns.
          </Text>
        </View>
      </View>

      <Pressable
        onPress={onPress}
        className="mt-4 bg-[#0B2A6B] rounded-xl py-3 items-center active:opacity-80"
      >
        <Text className="text-white font-bold text-sm">Start Weekly Reflection →</Text>
      </Pressable>
    </View>
  );
}