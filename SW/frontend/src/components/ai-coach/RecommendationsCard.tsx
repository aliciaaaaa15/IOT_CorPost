// src/components/ai-coach/RecommendationsCard.tsx
import React from 'react';
import { Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { WeeklyReportData } from '@/types/aiCoach';

export function RecommendationsCard({
  items,
}: {
  items: WeeklyReportData['recommendations'];
}) {
  return (
    <View className="bg-white rounded-2xl p-4 mb-5 border border-[#E2E8F0] shadow-sm">
      <View className="flex-row items-center mb-1.5">
        <Ionicons name="list-outline" size={18} color="#2563EB" />
        <Text className="text-sm font-extrabold text-[#101D35] ml-2">
          Ergonomic Recommendations for{'\n'}Next Week
        </Text>
      </View>
      <Text className="text-[11px] text-[#64748B] mb-4">
        Clinically prioritized behavioral adjustments based on your active biomechanical trends.
      </Text>

      <View className="gap-4">
        {items.map((rec) => (
          <View key={rec.id} className="flex-row items-start">
            <View className="w-6 h-6 rounded-md bg-[#EEF3FF] items-center justify-center mr-3 mt-0.5">
              <Text className="text-xs font-bold text-[#2563EB]">{rec.id}</Text>
            </View>
            <View className="flex-1">
              <Text className="text-xs text-[#101D35] leading-5">{rec.text}</Text>
              <View className="self-start bg-[#EEF3FF] px-2.5 py-0.5 rounded-full mt-1.5">
                <Text className="text-[10px] font-semibold text-[#173B82]">{rec.tag}</Text>
              </View>
            </View>
          </View>
        ))}
      </View>
    </View>
  );
}