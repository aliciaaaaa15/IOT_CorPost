// src/screens/WeeklyReportScreen.tsx
import React from 'react';
import { Alert, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { MOCK_WEEKLY_REPORT } from '@/services/ai/aiReportService';
import { SlouchBreakdownCard } from '@/components/ai-coach/SlouchBreakdownCard';
import { RecommendationsCard } from '@/components/ai-coach/RecommendationsCard';

interface WeeklyReportScreenProps {
  onBack: () => void;
}

export function WeeklyReportScreen({ onBack }: WeeklyReportScreenProps) {
  const report = MOCK_WEEKLY_REPORT;

  return (
    <SafeAreaView className="flex-1 bg-[#F4F7FD]">
      {/* Header */}
      <View className="flex-row items-center justify-between px-4 py-3 bg-white border-b border-[#E2E8F0]">
        <Pressable onPress={onBack} className="flex-row items-center py-1 pr-2">
          <Ionicons name="arrow-back" size={20} color="#173B82" />
          <Text className="text-xs font-bold text-[#173B82] ml-1">Back</Text>
        </Pressable>
        <Text className="text-sm font-extrabold text-[#101D35]" numberOfLines={1}>
          Weekly Wellness Report
        </Text>
        <Pressable
          onPress={() => Alert.alert('Share', 'Exporting summary coming soon.')}
          className="p-1.5"
        >
          <Ionicons name="share-social-outline" size={20} color="#173B82" />
        </Pressable>
      </View>

      <ScrollView
        className="flex-1 px-5 pt-4"
        contentContainerClassName="pb-10"
        showsVerticalScrollIndicator={false}
      >
        {/* Badges de fecha e IA */}
        <View className="flex-row items-center justify-between mb-4">
          <View className="flex-row items-center bg-white border border-[#E2E8F0] px-3 py-1.5 rounded-full">
            <Ionicons name="calendar-outline" size={13} color="#173B82" />
            <Text className="text-xs font-semibold text-[#101D35] ml-1.5">{report.dateRange}</Text>
          </View>
          <View className="bg-[#EEF3FF] px-3 py-1.5 rounded-full">
            <Text className="text-xs font-bold text-[#2563EB]">• AI Generated Report</Text>
          </View>
        </View>

        {/* Executive Summary */}
        <View className="bg-white rounded-2xl p-4 mb-5 border border-[#E2E8F0] shadow-sm">
          <View className="flex-row items-center justify-between mb-3">
            <Text className="text-xs font-bold text-[#2563EB]">
              Personalized Clinical AI Summary
            </Text>
            <Text className="text-[10px] font-medium text-[#64748B]">{report.modelVersion}</Text>
          </View>
          <Text className="text-xs text-[#334155] leading-5 mb-3">{report.summaryText}</Text>
          <View className="flex-row items-center pt-2 border-t border-[#F1F5F9]">
            <Ionicons name="analytics-outline" size={14} color="#64748B" />
            <Text className="text-[11px] text-[#64748B] ml-1.5">
              Detected pattern: {report.detectedPattern}
            </Text>
          </View>
        </View>


        <RecommendationsCard items={report.recommendations} />

      </ScrollView>
    </SafeAreaView>
  );
}