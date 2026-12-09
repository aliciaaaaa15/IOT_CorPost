// src/components/history/InsightsSummaryRow.tsx
import React from 'react';
import { Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface InsightsSummaryRowProps {
  dailyTrendPct: string;
  dailyTrendProgress: number;
  challengingWindow: string;
  slouchRateText: string;
}

export function InsightsSummaryRow({
  dailyTrendPct,
  dailyTrendProgress,
  challengingWindow,
  slouchRateText,
}: InsightsSummaryRowProps) {
  return (
    <View className="flex-row gap-3 mb-4">
      {/* Daily Trend */}
      <View className="flex-1 bg-white rounded-2xl p-4 border border-[#E2E8F0] shadow-sm justify-between">
        <View className="flex-row justify-between items-center mb-3">
          <Text className="text-xs font-semibold text-[#64748B]">Daily Trend</Text>
          <Ionicons name="trending-up" size={16} color="#2563EB" />
        </View>
        <View>
          <Text className="text-3xl font-extrabold text-[#0754D8]">{dailyTrendPct}</Text>
          <Text className="text-[11px] text-[#64748B] mt-0.5">vs. yesterday average</Text>
        </View>
        <View className="h-1.5 bg-[#E2E8F0] rounded-full mt-4 overflow-hidden">
          <View style={{ width: `${dailyTrendProgress}%` }} className="h-full bg-[#2563EB] rounded-full" />
        </View>
      </View>

      {/* Challenging Window */}
      <View className="flex-1 bg-white rounded-2xl p-4 border border-[#E2E8F0] shadow-sm justify-between">
        <View className="flex-row justify-between items-center mb-2">
          <Text className="text-xs font-semibold text-[#64748B]">Challenging Window</Text>
          <Ionicons name="warning-outline" size={16} color="#B91C1C" />
        </View>
        <Text className="text-lg font-extrabold text-[#101D35] leading-6">
          {challengingWindow}
        </Text>
        <Text className="text-[11px] font-medium text-[#B91C1C] mt-1">
          Late afternoon fatigue detected
        </Text>
        <Text className="text-[10px] font-semibold text-[#64748B] mt-2">
          • {slouchRateText}
        </Text>
      </View>
    </View>
  );
}