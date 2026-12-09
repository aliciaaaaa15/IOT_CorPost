// src/components/notifications/ClipShiftAlertCard.tsx
import React from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface ClipShiftAlertCardProps {
  shiftDelta: number;
  isCalibrating: boolean;
  onQuickCalibrate: () => void;
  onDismiss: () => void;
}

export function ClipShiftAlertCard({
  shiftDelta,
  isCalibrating,
  onQuickCalibrate,
  onDismiss,
}: ClipShiftAlertCardProps) {
  const deltaText = `${shiftDelta >= 0 ? '+' : ''}${shiftDelta.toFixed(1)}°`;

  return (
    <View className="bg-white rounded-2xl overflow-hidden mb-4 border border-[#E2E8F0] shadow-sm">
      <View className="h-1 bg-[#0754D8] w-full" />
      <View className="p-4">
        <View className="flex-row items-center justify-between mb-3">
          <View className="flex-row items-center bg-[#EEF3FF] px-2.5 py-1 rounded-full">
            <Ionicons name="sync-circle-outline" size={13} color="#173B82" />
            <Text className="text-[10px] font-bold text-[#173B82] ml-1">ORIENTATION ALERT</Text>
          </View>
          <Text className="text-[10px] font-semibold text-[#64748B]">DELTA: {deltaText}</Text>
        </View>

        <View className="flex-row items-center mb-3">
          <View className="w-10 h-10 rounded-xl bg-[#EEF3FF] items-center justify-center mr-3">
            <Ionicons name="swap-vertical-outline" size={20} color="#173B82" />
          </View>
          <View className="flex-1">
            <Text className="text-base font-extrabold text-[#173B82]">Clip Shift Detected</Text>
            <Text className="text-xs text-[#64748B]">
              Accelerometer detected physical slippage
            </Text>
          </View>
        </View>

        <Text className="text-xs text-[#475569] leading-5 mb-3">
          Did your clip move on your collar? Tap below to quickly reset your 0° upright reference
          in 3 seconds.
        </Text>

        {/* Comparativa Baseline vs Shift */}
        <View className="bg-[#F4F7FD] rounded-xl p-3 flex-row items-center justify-around mb-4">
          <View className="items-center">
            <Text className="text-[10px] text-[#64748B]">Prior Baseline</Text>
            <Text className="text-base font-extrabold text-[#101D35] mt-0.5">0.0°</Text>
          </View>
          <Ionicons name="arrow-forward" size={16} color="#64748B" />
          <View className="items-center">
            <Text className="text-[10px] text-[#DC2626] font-semibold">Current Shift</Text>
            <Text className="text-base font-extrabold text-[#DC2626] mt-0.5">{deltaText}</Text>
          </View>
        </View>

        <Pressable
          onPress={onQuickCalibrate}
          disabled={isCalibrating}
          className="bg-[#0754D8] rounded-full py-2.5 flex-row items-center justify-center mb-2.5 active:opacity-80"
        >
          {isCalibrating ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <>
              <Ionicons name="refresh" size={14} color="#FFFFFF" />
              <Text className="text-white font-bold text-xs ml-1.5">Quick Calibrate (0°)</Text>
            </>
          )}
        </Pressable>

        <Pressable
          onPress={onDismiss}
          className="bg-white border border-[#CBD5E1] rounded-xl py-3 items-center active:bg-slate-50"
        >
          <Text className="text-[#101D35] font-bold text-xs">Dismiss</Text>
        </Pressable>
      </View>
    </View>
  );
}