// src/components/notifications/BatteryAlertCard.tsx
import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface BatteryAlertCardProps {
  batteryPct: number;
  onDismiss: () => void;
  onEnablePowerSaver: () => void;
}

export function BatteryAlertCard({
  batteryPct,
  onDismiss,
  onEnablePowerSaver,
}: BatteryAlertCardProps) {
  return (
    <View className="bg-white rounded-2xl overflow-hidden mb-4 border border-[#E2E8F0] shadow-sm">
      <View className="h-1 bg-[#DC2626] w-full" />
      <View className="p-4">
        <View className="flex-row items-center justify-between mb-3">
          <View className="flex-row items-center bg-red-50 px-2.5 py-1 rounded-full">
            <Ionicons name="battery-dead-outline" size={13} color="#DC2626" />
            <Text className="text-[10px] font-bold text-[#DC2626] ml-1.5">
              CRITICAL BATTERY • {batteryPct}%
            </Text>
          </View>
          <Text className="text-[10px] font-semibold text-[#64748B]">CODE: SYS-BAT-09</Text>
        </View>

        <View className="flex-row items-center mb-3">
          <View className="w-10 h-10 rounded-xl bg-red-50 items-center justify-center mr-3">
            <Ionicons name="battery-charging-outline" size={20} color="#DC2626" />
          </View>
          <View className="flex-1">
            <Text className="text-base font-extrabold text-[#173B82]">
              Low Battery on CorPost Clip
            </Text>
            <Text className="text-xs text-[#64748B]">Postural monitoring telemetry degraded</Text>
          </View>
        </View>

        <Text className="text-xs text-[#475569] leading-5 mb-3">
          CorPost Battery Low ({batteryPct}%). Charge via USB-C for ~1.5 hours to keep receiving
          posture reminders and ensure uninterrupted telemetry.
        </Text>

        <View className="bg-[#F4F7FD] rounded-xl p-3 flex-row items-center justify-between mb-4">
          <View className="flex-row items-center">
            <Ionicons name="flash-outline" size={15} color="#173B82" />
            <Text className="text-xs text-[#475569] ml-1.5">Time to full charge:</Text>
          </View>
          <Text className="text-xs font-bold text-[#173B82]">1h 24m remaining</Text>
        </View>

        <Pressable
          onPress={onDismiss}
          className="bg-[#0754D8] rounded-full py-2.5 items-center mb-2.5 active:opacity-80"
        >
          <Text className="text-white font-bold text-xs">Got It</Text>
        </Pressable>

        <Pressable
          onPress={onEnablePowerSaver}
          className="bg-white border border-[#CBD5E1] rounded-xl py-3 items-center active:bg-slate-50"
        >
          <Text className="text-[#101D35] font-bold text-xs">Enable Power Saver</Text>
        </Pressable>
      </View>
    </View>
  );
}