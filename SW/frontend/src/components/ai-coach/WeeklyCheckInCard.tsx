// src/components/ai-coach/WeeklyCheckInCard.tsx
import React from 'react';
import { ActivityIndicator, Pressable, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface WeeklyCheckInCardProps {
  reflection: string;
  onChangeReflection: (text: string) => void;
  isGenerating: boolean;
  onVoicePress: () => void;
  onGeneratePress: () => void;
}

export function WeeklyCheckInCard({
  reflection,
  onChangeReflection,
  isGenerating,
  onVoicePress,
  onGeneratePress,
}: WeeklyCheckInCardProps) {
  return (
    <View className="bg-white rounded-2xl p-4 border border-[#E2E8F0] shadow-sm">


      <Text className="text-xs font-bold text-[#101D35] mb-2">
        Your Context & Ergonomic Feedback
      </Text>

      {/* Generate report button */}
      <Pressable
        onPress={onGeneratePress}
        disabled={isGenerating}
        className={`rounded-xl py-3.5 flex-row items-center justify-center ${
          isGenerating ? 'bg-[#94A3B8]' : 'bg-[#0754D8] active:opacity-80'
        }`}
      >
        {isGenerating ? (
          <>
            <ActivityIndicator size="small" color="#FFFFFF" />
            <Text className="text-white font-bold text-sm ml-2">Generating Report...</Text>
          </>
        ) : (
          <>
            <Ionicons name="sparkles" size={16} color="#FFFFFF" />
            <Text className="text-white font-bold text-sm ml-2">Generate Weekly AI Report</Text>
          </>
        )}
      </Pressable>
    </View>
  );
}