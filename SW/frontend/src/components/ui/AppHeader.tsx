import React from 'react';
import { Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { HeaderIconButton } from '@/components/ui/HeaderIconButton';

interface AppHeaderProps {
  /** Screen name. Without it the header shows the CorPost brand */
  title?: string;
  onBack?: () => void;
  /** Buttons and pills placed in the top right corner */
  children?: React.ReactNode;
}

// Top bar shared by every screen
export function AppHeader({ title, onBack, children }: AppHeaderProps) {
  return (
    <View className="flex-row items-center justify-between px-4 py-3 bg-white border-b border-[#E2E8F0]">
      <View className="flex-row items-center flex-1 mr-2">
        {onBack ? (
          <View className="mr-2">
            <HeaderIconButton icon="arrow-back" label="Back" onPress={onBack} />
          </View>
        ) : (
          <Ionicons name="pulse" size={20} color="#173B82" style={{ marginRight: 8 }} />
        )}
        <Text className="text-base font-extrabold text-[#173B82] flex-shrink" numberOfLines={1}>
          {title ?? 'CorPost'}
        </Text>
      </View>
      {/* Fixed height keeps the bar the same size with or without buttons */}
      <View className="flex-row items-center gap-2 h-8">{children}</View>
    </View>
  );
}
