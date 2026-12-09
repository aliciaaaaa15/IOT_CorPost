// src/screens/AiCoachScreen.tsx
import React from 'react';
import { Alert, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useBle } from '@/context/BleContext';
import { useAiCoach } from '@/hooks/useAiCoach';
import { WeeklyCheckInCard } from '@/components/ai-coach/WeeklyCheckInCard';

interface AiCoachScreenProps {
  onOpenReport: () => void;
}

export function AiCoachScreen({ onOpenReport }: AiCoachScreenProps) {
  const { status, latestReading } = useBle();
  const { reflection, setReflection, isGenerating, handleVoiceMock, handleGenerateReport } =
    useAiCoach(onOpenReport);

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
          <View className="bg-[#F1F5F9] px-3 py-1 rounded-full">
            <Text className="text-xs font-bold text-[#101D35]">{batteryText}</Text>
          </View>
          <Ionicons name="bluetooth" size={18} color={isConnected ? '#2563EB' : '#94A3B8'} />
        </View>
      </View>

      <ScrollView
        className="flex-1 px-5 pt-5"
        contentContainerClassName="pb-10"
        showsVerticalScrollIndicator={false}
      >
        <View className="self-start bg-[#E2ECFF] px-3 py-1 rounded-full mb-2">
          <Text className="text-[10px] font-bold tracking-wider text-[#173B82]">
            ERGONOMIC INTELLIGENCE
          </Text>
        </View>

        <Text className="text-2xl font-extrabold text-[#101D35]">Insights & AI Coach</Text>
        <Text className="text-xs text-[#64748B] mt-1 mb-5">
          Data-driven ergonomic guidance and personalized weekly coaching.
        </Text>

        {/* Daily Smart Suggestions */}
        <View className="flex-row items-center justify-between mb-3">
          <View className="flex-row items-center">
            <Ionicons name="bulb-outline" size={18} color="#2563EB" />
            <Text className="text-base font-extrabold text-[#101D35] ml-2">
              Daily Smart{'\n'}Suggestions
            </Text>
          </View>
          <View className="bg-[#EEF3FF] px-3 py-1 rounded-full">
            <Text className="text-[10px] font-bold text-[#2563EB]">Real-Time Heuristics</Text>
          </View>
        </View>

        {/* Card 1: Afternoon Fatigue */}
        <View className="bg-white rounded-2xl p-4 mb-3 border border-[#E2E8F0] shadow-sm">
          <View className="flex-row items-center justify-between mb-2">
            <View className="flex-row items-center flex-1">
              <View className="w-9 h-9 rounded-xl bg-[#EEF3FF] items-center justify-center mr-3">
                <Ionicons name="cafe-outline" size={18} color="#173B82" />
              </View>
              <View>
                <Text className="text-[10px] text-[#64748B]">Circadian Dip Pattern</Text>
                <Text className="text-sm font-extrabold text-[#101D35]">
                  Afternoon Fatigue Alert
                </Text>
              </View>
            </View>
            <View className="bg-[#EEF3FF] px-2.5 py-1 rounded-full">
              <Text className="text-[10px] font-bold text-[#2563EB]">3:00 PM Trigger</Text>
            </View>
          </View>
          <Text className="text-xs text-[#475569] leading-5 mb-3">
            Your posture tends to dip after 3:00 PM. Try taking a 2-minute stretch break before
            starting your next study block.
          </Text>
          <Pressable
            onPress={() => Alert.alert('2-min Stretch', 'Guided stretch timer coming soon.')}
            className="self-start bg-[#EEF3FF] px-4 py-2 rounded-xl active:opacity-80"
          >
            <Text className="text-xs font-bold text-[#0754D8]">Start 2-min Stretch →</Text>
          </Pressable>
        </View>
        {/* Card 1: Afternoon Fatigue */}
        <View className="bg-white rounded-2xl p-4 mb-3 border border-[#E2E8F0] shadow-sm">
          <View className="flex-row items-center justify-between mb-2">
            <View className="flex-row items-center flex-1">
              <View className="w-9 h-9 rounded-xl bg-[#EEF3FF] items-center justify-center mr-3">
                <Ionicons name="cafe-outline" size={18} color="#173B82" />
              </View>
              <View>
                <Text className="text-[10px] text-[#64748B]">Circadian Dip Pattern</Text>
                <Text className="text-sm font-extrabold text-[#101D35]">
                  Afternoon Fatigue Alert
                </Text>
              </View>
            </View>
            <View className="bg-[#EEF3FF] px-2.5 py-1 rounded-full">
              <Text className="text-[10px] font-bold text-[#2563EB]">3:00 PM Trigger</Text>
            </View>
          </View>
          <Text className="text-xs text-[#475569] leading-5 mb-3">
            Your posture tends to dip after 3:00 PM. Try taking a 2-minute stretch break before
            starting your next study block.
          </Text>
          <Pressable
            onPress={() => Alert.alert('2-min Stretch', 'Guided stretch timer coming soon.')}
            className="self-start bg-[#EEF3FF] px-4 py-2 rounded-xl active:opacity-80"
          >
            <Text className="text-xs font-bold text-[#0754D8]">Start 2-min Stretch →</Text>
          </Pressable>
        </View>

        {/* Weekly AI Check-in Header */}
        <View className="flex-row items-center justify-between mb-3">
          <View className="flex-row items-center">
            <Ionicons name="sparkles-outline" size={18} color="#173B82" />
            <Text className="text-base font-extrabold text-[#101D35] ml-2">
              Weekly AI{'\n'}Check-in
            </Text>
          </View>
          <View className="flex-row items-center gap-2">
            <View className="bg-[#173B82] px-3 py-1 rounded-full">
              <Text className="text-[10px] font-bold text-white">PREMIUM</Text>
            </View>
            <Text className="text-[10px] font-medium text-[#64748B]">Nov 9 –{'\n'}Nov 16</Text>
          </View>
        </View>

        <WeeklyCheckInCard
          reflection={reflection}
          onChangeReflection={setReflection}
          isGenerating={isGenerating}
          onVoicePress={handleVoiceMock}
          onGeneratePress={handleGenerateReport}
        />
      </ScrollView>
    </SafeAreaView>
  );
}