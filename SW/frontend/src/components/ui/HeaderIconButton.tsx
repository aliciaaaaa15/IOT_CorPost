import React from 'react';
import { Pressable, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface HeaderIconButtonProps {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  onPress: () => void;
  disabled?: boolean;
  showDot?: boolean;
}

// Round icon button used in the top bar
export function HeaderIconButton({ icon, label, onPress, disabled, showDot }: HeaderIconButtonProps) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={4}
      className="w-8 h-8 rounded-full bg-[#EEF3FF] items-center justify-center active:opacity-80"
    >
      <Ionicons name={icon} size={17} color={disabled ? '#94A3B8' : '#173B82'} />
      {showDot && <View className="w-2 h-2 rounded-full bg-[#DC2626] absolute top-1.5 right-1.5" />}
    </Pressable>
  );
}
