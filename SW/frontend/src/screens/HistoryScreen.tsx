// src/screens/HistoryScreen.tsx
import React from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useHistoryAnalytics } from '@/hooks/useHistoryAnalytics';
import { PeriodSelector } from '@/components/history/PeriodSelector';
import { HourlyBreakdownCard } from '@/components/history/HourlyBreakdownCard';
import { AppHeader } from '@/components/ui/AppHeader';
import { DeviceStatusPills } from '@/components/ui/DeviceStatusPills';
import { ActivityTimelineCard } from '@/components/history/ActivityTimelineCard';

export function HistoryScreen() {
  const analytics = useHistoryAnalytics();

  return (
    <SafeAreaView className="flex-1 bg-[#F4F7FD]" edges={['top']}>
      <AppHeader>
        <DeviceStatusPills />
      </AppHeader>

      <ScrollView
        className="flex-1 px-5 pt-5"
        contentContainerClassName="pb-8"
        showsVerticalScrollIndicator={false}
      >
        {/* Title and date selector */}
        <View className="flex-row items-center justify-between mb-4">
          <View>
            <Text className="text-2xl font-extrabold text-[#101D35]">Posture Analytics</Text>
            <Text className="text-xs text-[#64748B]">Real-time biomechanical tracking</Text>
          </View>
          <View className="flex-row items-center bg-white border border-[#E2E8F0] rounded-full px-1 py-1">
            <Pressable
              onPress={analytics.goPrev}
              disabled={!analytics.canGoPrev}
              className="p-1 rounded-full active:opacity-70"
            >
              <Ionicons
                name="chevron-back"
                size={14}
                color={analytics.canGoPrev ? '#173B82' : '#CBD5E1'}
              />
            </Pressable>

            <View className="flex-row items-center mx-1">
              <Ionicons name="calendar-outline" size={13} color="#173B82" />
              <Text className="text-xs font-semibold text-[#101D35] ml-1">
                {analytics.dateLabel}
              </Text>
            </View>

            <Pressable
              onPress={analytics.goNext}
              disabled={!analytics.canGoNext}
              className="p-1 rounded-full active:opacity-70"
            >
              <Ionicons
                name="chevron-forward"
                size={14}
                color={analytics.canGoNext ? '#173B82' : '#CBD5E1'}
              />
            </Pressable>
          </View>
        </View>

        <PeriodSelector selected={analytics.period} onSelect={analytics.setPeriod} />

        <HourlyBreakdownCard
          title={analytics.chartTitle}
          totalReadings={analytics.totalReadings}
          bars={analytics.bars}
          period={analytics.period}
          message={
            analytics.isLoading
              ? 'Loading...'
              : analytics.error ?? (analytics.totalReadings ? null : 'No readings in this period.')
          }
        />

        {analytics.period === 'day' && !analytics.isLoading && (
          <ActivityTimelineCard events={analytics.timeline} />
        )}
      </ScrollView>
    </SafeAreaView>
  );
}