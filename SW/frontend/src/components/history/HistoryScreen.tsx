// src/screens/HistoryScreen.tsx
import React from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useBle } from '@/context/BleContext';
import { useHistoryAnalytics } from '@/hooks/useHistoryAnalytics';
import { PeriodSelector } from '@/components/history/PeriodSelector';
import { HourlyBreakdownCard } from '@/components/history/HourlyBreakdownCard';
import { InsightsSummaryRow } from '@/components/history/InsightsSummaryRow';
import { ActivityTimelineCard } from '@/components/history/ActivityTimelineCard';

export function HistoryScreen() {
  const { status, latestReading } = useBle();
  const analytics = useHistoryAnalytics();

  const isConnected = status === 'connected';
  const batteryText = latestReading?.batt_pct != null ? `${latestReading.batt_pct}%` : 'USB';

  return (
    <SafeAreaView className="flex-1 bg-[#F4F7FD]" edges={['top']}>
      {/* Top Bar */}
      <View className="flex-row items-center justify-between px-5 py-3 bg-white border-b border-[#E2E8F0]">
        <View className="flex-row items-center">
          <Ionicons name="pulse" size={20} color="#173B82" />
          <Text className="text-lg font-extrabold text-[#173B82] ml-2">CorPost</Text>
        </View>
        <View className="flex-row items-center gap-2">
          <View className="bg-[#EEF3FF] px-3 py-1 rounded-full">
            <Text className="text-xs font-bold text-[#2563EB]">
              • {isConnected ? `Connected • ${batteryText}` : 'Offline'}
            </Text>
          </View>
          <Pressable className="p-1.5">
            <Ionicons name="share-outline" size={20} color="#475569" />
          </Pressable>
        </View>
      </View>

      <ScrollView
        className="flex-1 px-5 pt-5"
        contentContainerClassName="pb-8"
        showsVerticalScrollIndicator={false}
      >
        {/* Título y selector de fecha */}
        <View className="flex-row items-center justify-between mb-4">
          <View>
            <Text className="text-2xl font-extrabold text-[#101D35]">Posture Analytics</Text>
            <Text className="text-xs text-[#64748B]">Real-time biomechanical tracking</Text>
          </View>
          <Pressable className="flex-row items-center bg-white border border-[#E2E8F0] px-3 py-1.5 rounded-full">
            <Ionicons name="calendar-outline" size={14} color="#173B82" />
            <Text className="text-xs font-semibold text-[#101D35] mx-1.5">
              {analytics.dateLabel}
            </Text>
            <Ionicons name="chevron-down" size={12} color="#64748B" />
          </Pressable>
        </View>

        <PeriodSelector selected={analytics.period} onSelect={analytics.setPeriod} />

        <HourlyBreakdownCard
          totalActiveHours={analytics.totalActiveHours}
          bars={analytics.hourlyBars}
        />

        <InsightsSummaryRow
          dailyTrendPct={analytics.dailyTrendPct}
          dailyTrendProgress={analytics.dailyTrendProgress}
          challengingWindow={analytics.challengingWindow}
          slouchRateText={analytics.slouchRateText}
        />

        <ActivityTimelineCard events={analytics.timeline} />
      </ScrollView>
    </SafeAreaView>
  );
}