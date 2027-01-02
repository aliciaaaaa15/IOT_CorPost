// src/screens/WeeklyReportScreen.tsx
import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { recommendationsApiService } from '@/services/ai/aiReportService';
import { WeeklyReportApiResponse } from '@/types/aiCoach';
import { RecommendationsCard } from '@/components/ai-coach/RecommendationsCard';
import { AppHeader } from '@/components/ui/AppHeader';
import { DeviceStatusPills } from '@/components/ui/DeviceStatusPills';
import { HeaderIconButton } from '@/components/ui/HeaderIconButton';

interface WeeklyReportScreenProps {
  onBack: () => void;
}

export function WeeklyReportScreen({ onBack }: WeeklyReportScreenProps) {
  const [data, setData] = useState<WeeklyReportApiResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchReport = useCallback(async () => {
    try {
      const res = await recommendationsApiService.getWeeklyReport();
      setData(res);
      setError(null);
      return res.status;
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load weekly report.');
      return 'failed';
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | null = null;
    let active = true;

    const poll = async () => {
      const status = await fetchReport();
      if (active && status === 'pending') {
        timer = setTimeout(poll, 3000);
      }
    };

    poll();
    return () => {
      active = false;
      if (timer) clearTimeout(timer);
    };
  }, [fetchReport]);

  const report = data?.report ?? null;

  return (
    <SafeAreaView className="flex-1 bg-[#F4F7FD]">
      <AppHeader title="Weekly Report" onBack={onBack}>
        <DeviceStatusPills />
      </AppHeader>

      <ScrollView
        className="flex-1 px-5 pt-4"
        contentContainerClassName="pb-10"
        showsVerticalScrollIndicator={false}
      >
        {isLoading || data?.status === 'pending' ? (
          <View className="bg-white rounded-2xl p-8 border border-[#E2E8F0] items-center mt-6">
            <ActivityIndicator size="large" color="#173B82" />
            <Text className="text-sm font-bold text-[#101D35] mt-4">
              Generating your AI Weekly Report...
            </Text>
            <Text className="text-xs text-[#64748B] text-center mt-1">
              This usually takes a few seconds. It will appear automatically when ready.
            </Text>
          </View>
        ) : error || data?.status === 'failed' || !report ? (
          <View className="bg-white rounded-2xl p-6 border border-[#FECACA] mt-6">
            <Text className="text-sm font-bold text-[#B91C1C]">Report unavailable</Text>
            <Text className="text-xs text-[#475569] mt-1">
              {error ?? 'We could not generate your weekly report this time.'}
            </Text>
          </View>
        ) : (
          <>
            {/* Summary */}
            <View className="bg-white rounded-2xl p-4 mb-4 border border-[#E2E8F0] shadow-sm">
              <View className="flex-row items-center mb-2">
                <Ionicons name="document-text-outline" size={18} color="#2563EB" />
                <Text className="text-sm font-extrabold text-[#101D35] ml-2 flex-1">Personalized AI Summary</Text>
                <View className="bg-[#EEF3FF] px-2.5 py-1 rounded-full">
                  <Text className="text-[10px] font-bold text-[#2563EB]">AI Generated</Text>
                </View>
              </View>
              <Text className="text-xs text-[#334155] leading-5">{report.summary}</Text>
            </View>

            {/* Highlights */}
            {report.highlights?.length > 0 && (
              <View className="bg-white rounded-2xl p-4 mb-4 border border-[#E2E8F0] shadow-sm">
                <View className="flex-row items-center mb-2">
                  <Ionicons name="star-outline" size={18} color="#047857" />
                  <Text className="text-sm font-extrabold text-[#101D35] ml-2">Highlights</Text>
                </View>
                {report.highlights.map((item, idx) => (
                  <View key={idx} className="mb-2">
                    <Text className="text-xs font-bold text-[#101D35]">{item.title}</Text>
                    <Text className="text-xs text-[#475569]">{item.detail}</Text>
                  </View>
                ))}
              </View>
            )}

            {/* Patterns */}
            {report.patterns?.length > 0 && (
              <View className="bg-white rounded-2xl p-4 mb-4 border border-[#E2E8F0] shadow-sm">
                <View className="flex-row items-center mb-2">
                  <Ionicons name="analytics-outline" size={18} color="#2563EB" />
                  <Text className="text-sm font-extrabold text-[#101D35] ml-2">Detected Patterns</Text>
                </View>
                {report.patterns.map((item, idx) => (
                  <View key={idx} className="mb-2">
                    <Text className="text-xs font-bold text-[#101D35]">{item.title}</Text>
                    <Text className="text-xs text-[#475569]">{item.detail}</Text>
                  </View>
                ))}
              </View>
            )}

            {/* Recommendations */}
            <RecommendationsCard
              items={report.recommendations.map((r, idx) => ({
                id: idx + 1,
                text: `${r.title}: ${r.detail}`,
                tag: r.category,
              }))}
            />
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}