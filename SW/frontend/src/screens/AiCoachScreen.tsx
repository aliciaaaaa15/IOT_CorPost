// src/screens/AiCoachScreen.tsx
import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAiCoach } from '@/hooks/useAiCoach';
import { useUserProfile } from '@/context/UserProfileContext';
import { WeeklyCheckInCard } from '@/components/ai-coach/WeeklyCheckInCard';
import { AppHeader } from '@/components/ui/AppHeader';

interface AiCoachScreenProps {
  onOpenReport: () => void;
}

export function AiCoachScreen({ onOpenReport }: AiCoachScreenProps) {
  const { user } = useUserProfile();
  const isPremium = user?.premium === true;

  const {
    dailyRecs,
    isLoadingDaily,
    dailyError,
    weeklyReportStatus,
    questions,
    isLoadingQuestionnaire,
    questionnaireError,
    choiceAnswers,
    selectChoice,
    reflection,
    setReflection,
    isGenerating,
    handleVoiceMock,
    freeTextQuestion,
    handleGenerateReport,
  } = useAiCoach(onOpenReport);

  return (
    <SafeAreaView className="flex-1 bg-[#F4F7FD]" edges={['top']}>
      <AppHeader />

      <ScrollView
        className="flex-1 px-5 pt-5"
        contentContainerClassName="pb-10"
        showsVerticalScrollIndicator={false}
      >
        <Text className="text-2xl font-extrabold text-[#101D35]">Insights</Text>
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

        {isLoadingDaily ? (
          <View className="bg-white rounded-2xl p-6 mb-4 border border-[#E2E8F0] items-center">
            <ActivityIndicator color="#173B82" />
            <Text className="text-xs text-[#64748B] mt-2">Loading daily suggestions...</Text>
          </View>
        ) : dailyError ? (
          <View className="bg-white rounded-2xl p-4 mb-4 border border-[#FECACA]">
            <Text className="text-xs text-[#B91C1C]">{dailyError}</Text>
          </View>
        ) : dailyRecs.length === 0 ? (
          <View className="bg-white rounded-2xl p-4 mb-4 border border-[#E2E8F0]">
            <Text className="text-xs text-[#64748B]">
              No daily recommendations yet. Keep wearing your clip to collect readings.
            </Text>
          </View>
        ) : (
          dailyRecs.map((rec) => (
            <View
              key={rec.code}
              className="bg-white rounded-2xl p-4 mb-3 border border-[#E2E8F0] shadow-sm"
            >
              <View className="flex-row items-center mb-2">
                <View className="w-9 h-9 rounded-xl bg-[#EEF3FF] items-center justify-center mr-3">
                  <Ionicons name="sparkles-outline" size={18} color="#173B82" />
                </View>
                <Text className="text-xs font-bold text-[#2563EB] flex-1">
                  {rec.code.replace(/_/g, ' ')}
                </Text>
              </View>
              <Text className="text-xs text-[#475569] leading-5">{rec.message}</Text>
            </View>
          ))
        )}

        {/* Weekly AI Check-in Header */}
        <View className="flex-row items-center justify-between mb-3 mt-2">
          <View className="flex-row items-center">
            <Ionicons name="sparkles-outline" size={18} color="#173B82" />
            <Text className="text-base font-extrabold text-[#101D35] ml-2">
              Weekly AI{'\n'}Check-in
            </Text>
          </View>
          <View className="bg-[#173B82] px-3 py-1 rounded-full">
            <Text className="text-[10px] font-bold text-white">PREMIUM</Text>
          </View>
        </View>

        {!isPremium ? (
          <View className="bg-white rounded-2xl p-5 border border-[#E2E8F0] items-center shadow-sm">
            <View className="w-12 h-12 rounded-full bg-[#EEF3FF] items-center justify-center mb-3">
              <Ionicons name="lock-closed-outline" size={22} color="#173B82" />
            </View>
            <Text className="text-sm font-extrabold text-[#101D35] text-center mb-1">
              Premium Feature
            </Text>
            <Text className="text-xs text-[#64748B] text-center leading-5">
              Upgrade to a Premium account to answer the weekly check-in and generate your
              personalized AI posture report.
            </Text>
          </View>
        ) : isLoadingQuestionnaire ? (
          <View className="bg-white rounded-2xl p-6 mb-4 border border-[#E2E8F0] items-center">
            <ActivityIndicator color="#173B82" />
            <Text className="text-xs text-[#64748B] mt-2">Loading weekly check-in...</Text>
          </View>
        ) : weeklyReportStatus === 'ready' || weeklyReportStatus === 'pending' ? (
          <View className="bg-white rounded-2xl p-5 border border-[#E2E8F0]">
            <View className="flex-row items-center mb-2">
              <View className="w-10 h-10 rounded-full bg-[#EEF3FF] items-center justify-center mr-3">
                <Ionicons
                  name={weeklyReportStatus === 'ready' ? 'checkmark-circle-outline' : 'time-outline'}
                  size={22}
                  color="#173B82"
                />
              </View>
              <Text className="text-sm font-extrabold text-[#101D35] flex-1">
                {weeklyReportStatus === 'ready'
                  ? 'Weekly report already generated'
                  : 'Generating your weekly report...'}
              </Text>
            </View>
            <Text className="text-xs text-[#64748B] leading-5 mb-4">
              {weeklyReportStatus === 'ready'
                ? 'You have already generated your AI posture report for this week. Tap below to view it.'
                : 'Your report is currently being prepared by the AI. Tap below to check its progress.'}
            </Text>
            <Pressable
              onPress={onOpenReport}
              style={({ pressed }) => ({ opacity: pressed ? 0.8 : 1 })}
              className="w-full bg-[#0754D8] rounded-xl py-3.5 items-center"
            >
              <Text className="text-white font-bold text-sm">
                {weeklyReportStatus === 'ready' ? 'View Weekly Report →' : 'Open Report Status →'}
              </Text>
            </Pressable>
          </View>
        ) : questionnaireError ? (
          <View className="bg-white rounded-2xl p-4 mb-4 border border-[#E2E8F0]">
            <Text className="text-xs text-[#475569] mb-3">{questionnaireError}</Text>
            <Pressable
              onPress={onOpenReport}
              className="self-start bg-[#EEF3FF] px-4 py-2 rounded-xl active:opacity-80"
            >
              <Text className="text-xs font-bold text-[#0754D8]">View Weekly Report →</Text>
            </Pressable>
          </View>
        ) : (
          <>
            {questions
              .filter((q) => q.type === 'choice')
              .map((q) => (
                <View
                  key={q.id}
                  className="bg-white rounded-2xl p-4 mb-3 border border-[#E2E8F0] shadow-sm"
                >
                  <Text className="text-xs font-bold text-[#101D35] mb-2">{q.text}</Text>
                  <View className="flex-row flex-wrap gap-2">
                    {q.options.map((opt) => {
                      const selected = choiceAnswers[q.id] === opt.id;
                      return (
                        <Pressable
                          key={opt.id}
                          onPress={() => selectChoice(q.id, opt.id)}
                          className={`px-3 py-1.5 rounded-full border ${
                            selected
                              ? 'bg-[#173B82] border-[#173B82]'
                              : 'bg-[#F8FAFC] border-[#E2E8F0]'
                          }`}
                        >
                          <Text
                            className={`text-xs font-semibold ${
                              selected ? 'text-white' : 'text-[#334155]'
                            }`}
                          >
                            {opt.text}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>
              ))}

            {freeTextQuestion && (
              <View className="bg-white rounded-2xl p-4 mb-3 border border-[#E2E8F0] shadow-sm">
                <Text className="text-xs font-bold text-[#101D35] mb-2">
                  {freeTextQuestion.text}
                </Text>
                <TextInput
                  value={reflection}
                  onChangeText={setReflection}
                  placeholder="Write your answer here..."
                  placeholderTextColor="#94A3B8"
                  multiline
                  maxLength={500}
                  textAlignVertical="top"
                  className="min-h-[88px] rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2.5 text-xs text-[#101D35]"
                />
              </View>
            )}

            <WeeklyCheckInCard
              reflection={reflection}
              onChangeReflection={setReflection}
              isGenerating={isGenerating}
              onVoicePress={handleVoiceMock}
              onGeneratePress={handleGenerateReport}
            />
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}