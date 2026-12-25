// src/components/dashboard/PostureScoreCard.tsx
import React from 'react';
import { Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface PostureScoreCardProps {
  scorePct: number | null; // null when there are no readings today
  trendText: string;
  goalPct: number;
  coveragePct: number;
}

export function PostureScoreCard({
  scorePct,
  trendText,
  goalPct,
  coveragePct,
}: PostureScoreCardProps) {
  return (
    <View className="bg-white rounded-2xl p-5 mt-4 border border-[#E2E8F0] shadow-sm items-center">
      <View className="w-full flex-row items-center justify-between mb-4">
        <View className="flex-row items-center">
          <Ionicons name="pie-chart-outline" size={18} color="#173B82" />
          <Text className="text-[#101D35] font-bold text-sm ml-2">
            Good Posture Time{'\n'}Today
          </Text>
        </View>
        <View className="bg-emerald-50 px-3 py-1 rounded-full">
          <Text className="text-emerald-700 text-[11px] font-bold">{trendText}</Text>
        </View>
      </View>

      {/* Gauge circular */}
      <View className="w-40 h-40 rounded-full border-[10px] border-emerald-500 items-center justify-center my-2">
        <Text className="text-4xl font-extrabold text-[#173B82]">{scorePct === null ? '--' : `${scorePct}%`}</Text>
        <Text className="text-[11px] font-bold text-emerald-600 mt-1">{scorePct === null ? 'NO DATA' : '• ALIGNED'}</Text>
      </View>

      <Text className="text-xs text-[#64748B] mt-3">
        Daily Goal: <Text className="font-bold text-[#101D35]">{goalPct}%</Text>
      </Text>

      <View className="mt-2 bg-[#EEF3FF] px-3 py-1 rounded-full flex-row items-center">
        <Ionicons name="radio-outline" size={13} color="#2563EB" />
        <Text className="text-[11px] font-semibold text-[#173B82] ml-1.5">
          {coveragePct}% Active Tracking Coverage
        </Text>
      </View>
    </View>
  );
}