import React from 'react';
import { Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

export function SectionHeader({ icon, title }: { icon: keyof typeof Ionicons.glyphMap; title: string }) {
  return (
    <View className="flex-row items-center mb-3">
      <Ionicons name={icon} size={16} color="#173B82" />
      <Text className="text-xs font-extrabold tracking-wider text-[#173B82] ml-2">{title}</Text>
    </View>
  );
}
