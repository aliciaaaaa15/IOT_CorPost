import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface PlacementGuideCardProps {
  showConfirmButton: boolean;
  onConfirmPlacement: () => void;
}

export function PlacementGuideCard({
  showConfirmButton,
  onConfirmPlacement,
}: PlacementGuideCardProps) {
  return (
    <View className="bg-white rounded-2xl p-4 mb-4 border border-[#E5EAF3] shadow-sm">
      <View className="flex-row items-center justify-between mb-3">
        <View className="flex-row items-center flex-1">
          <Ionicons name="body-outline" size={20} color="#173B82" />
          <Text className="text-base font-bold text-[#101D35] ml-2">
            Anatomical Collar Placement
          </Text>
        </View>
        <Text className="text-[10px] font-bold text-[#64748B] text-right">
          C7 / T1-T2{'\n'}VERTEBRAE
        </Text>
      </View>

      <View className="bg-[#F7F9FE] rounded-xl h-32 items-center justify-center mb-3 border border-[#E5EAF3]">
        <View className="w-10 h-10 rounded-full bg-[#173B82] items-center justify-center mb-2">
          <View className="w-3 h-3 rounded-full bg-white" />
        </View>
        <Text className="text-xs font-semibold text-[#173B82]">C7 Cervical Target</Text>
        <View className="mt-2 bg-white px-3 py-1 rounded-full border border-[#E2E8F0]">
          <Text className="text-[11px] font-medium text-[#475569]">✓ Firm Contact</Text>
        </View>
      </View>

      <View className="bg-[#EDF3FF] rounded-xl p-3 flex-row items-start">
        <Ionicons name="information-circle-outline" size={16} color="#2563EB" />
        <Text className="text-xs text-[#475569] leading-relaxed ml-2 flex-1">
          Attach the magnetic clip to the center of your shirt collar or optional dorsal harness.
          Logo facing upright.
        </Text>
      </View>

      {showConfirmButton && (
        <Pressable
          onPress={onConfirmPlacement}
          className="mt-4 bg-[#23458F] rounded-xl py-3 items-center active:opacity-80"
        >
          <Text className="text-white font-bold text-sm">Clip is in Place →</Text>
        </Pressable>
      )}
    </View>
  );
}