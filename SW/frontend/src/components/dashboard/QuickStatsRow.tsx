// src/components/dashboard/QuickStatsRow.tsx
import React from 'react';
import { Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface QuickStatsRowProps {
  trackedSession: string;
  gentleReminders: number;
}

export function QuickStatsRow({ trackedSession, gentleReminders }: QuickStatsRowProps) {
  return (
    <View className="flex-row gap-3 mt-4">
      <View className="flex-1 bg-white rounded-2xl p-4 border border-[#E2E8F0] shadow-sm">
        <View className="flex-row justify-between items-center mb-2">
          <Text className="text-xs text-[#64748B]">Tracked Session</Text>
          <Ionicons name="time-outline" size={16} color="#2563EB" />
        </View>
        <Text className="text-2xl font-extrabold text-[#101D35]">{trackedSession}</Text>
        <Text className="text-[11px] text-[#64748B] mt-1">Active desk tracking</Text>
      </View>

      <View className="flex-1 bg-white rounded-2xl p-4 border border-[#E2E8F0] shadow-sm">
        <View className="flex-row justify-between items-center mb-2">
          <Text className="text-xs text-[#64748B]">Gentle Reminders</Text>
          <Ionicons name="notifications-outline" size={16} color="#2563EB" />
        </View>
        <Text className="text-2xl font-extrabold text-[#101D35]">{gentleReminders} buzzes</Text>
        <Text className="text-[11px] text-[#64748B] mt-1">Silent (Library Safe)</Text>
      </View>
    </View>
  );
}