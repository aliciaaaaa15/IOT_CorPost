import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface SettingsLinkProps {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  subtitle: string;
  onPress: () => void;
}

// Card that opens another settings screen
export function SettingsLink({ icon, title, subtitle, onPress }: SettingsLinkProps) {
  return (
    <Pressable
      onPress={onPress}
      className="bg-white rounded-2xl p-4 mb-6 border border-[#E2E8F0] shadow-sm flex-row items-center active:bg-slate-50"
    >
      <View className="w-10 h-10 rounded-xl bg-[#EEF3FF] items-center justify-center mr-3">
        <Ionicons name={icon} size={22} color="#173B82" />
      </View>
      <View className="flex-1">
        <Text className="text-sm font-extrabold text-[#101D35]">{title}</Text>
        <Text className="text-[11px] text-[#64748B]">{subtitle}</Text>
      </View>
      <Ionicons name="chevron-forward" size={18} color="#64748B" />
    </Pressable>
  );
}
