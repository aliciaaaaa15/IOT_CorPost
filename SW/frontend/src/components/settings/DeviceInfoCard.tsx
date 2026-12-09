// src/components/settings/DeviceInfoCard.tsx
import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface DeviceInfoCardProps {
  firmwareVersion: string;
  batteryText: string;
  deviceId: string;
  onUnpair: () => void;
}

export function DeviceInfoCard({
  firmwareVersion,
  batteryText,
  deviceId,
  onUnpair,
}: DeviceInfoCardProps) {
  return (
    <View className="bg-white rounded-2xl p-4 mb-6 border border-[#E2E8F0] shadow-sm">
      <View className="flex-row justify-between mb-3">
        <View className="flex-1">
          <Text className="text-[10px] text-[#64748B]">Firmware</Text>
          <View className="flex-row items-center mt-0.5">
            <Text className="text-xs font-bold text-[#101D35]">{firmwareVersion}</Text>
            <Ionicons
              name="checkmark-circle"
              size={14}
              color="#2563EB"
              style={{ marginLeft: 4 }}
            />
          </View>
        </View>

        <View className="flex-1">
          <Text className="text-[10px] text-[#64748B]">Battery Level</Text>
          <Text className="text-xs font-bold text-[#101D35] mt-0.5">{batteryText}</Text>
        </View>
      </View>

      <View className="flex-row items-center justify-between pt-3 border-t border-[#F1F5F9]">
        <Text className="text-[10px] text-[#64748B]" numberOfLines={1}>
          Identifier: {deviceId}
        </Text>
        <Pressable onPress={onUnpair} className="flex-row items-center">
          <Ionicons name="unlink-outline" size={14} color="#DC2626" />
          <Text className="text-xs font-bold text-[#DC2626] ml-1">Unpair Device</Text>
        </Pressable>
      </View>
    </View>
  );
}