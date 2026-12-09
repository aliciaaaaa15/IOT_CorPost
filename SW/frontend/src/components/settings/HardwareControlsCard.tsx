// src/components/settings/HardwareControlsCard.tsx
import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SAMPLING_INTERVALS, TOLERANCE_OPTIONS } from '@/constants/settings';

interface HardwareControlsCardProps {
  intervalSec: number;
  toleranceDeg: number;
  onSelectInterval: (seconds: number) => void;
  onSelectTolerance: (degrees: number) => void;
  onTestBuzz: () => void;
}

export function HardwareControlsCard({
  intervalSec,
  toleranceDeg,
  onSelectInterval,
  onSelectTolerance,
  onTestBuzz,
}: HardwareControlsCardProps) {
  return (
    <View className="bg-white rounded-2xl p-4 mb-4 border border-[#E2E8F0] shadow-sm">
      {/* Sampling Interval */}
      <View className="flex-row items-center justify-between mb-3">
        <Text className="text-xs font-bold text-[#101D35]">Telemetry Sampling Interval</Text>
        <Text className="text-[10px] font-semibold text-[#64748B]">BLE 5.2</Text>
      </View>

      <View className="gap-2.5 mb-5">
        {SAMPLING_INTERVALS.map((opt) => {
          const selected = intervalSec === opt.seconds;
          return (
            <Pressable
              key={opt.seconds}
              onPress={() => onSelectInterval(opt.seconds)}
              className={`flex-row items-center justify-between p-3 rounded-xl border ${
                selected
                  ? 'border-[#2563EB] bg-[#F8FAFF]'
                  : 'border-[#E2E8F0] bg-white'
              }`}
            >
              <View className="flex-row items-center flex-1">
                <View
                  className={`w-4 h-4 rounded-full border items-center justify-center mr-3 ${
                    selected ? 'border-[#2563EB]' : 'border-[#94A3B8]'
                  }`}
                >
                  {selected && <View className="w-2 h-2 rounded-full bg-[#2563EB]" />}
                </View>
                <View>
                  <Text
                    className={`text-xs font-bold ${
                      selected ? 'text-[#173B82]' : 'text-[#101D35]'
                    }`}
                  >
                    {opt.title}
                  </Text>
                  <Text className="text-[10px] text-[#64748B] mt-0.5">{opt.batteryEstimate}</Text>
                </View>
              </View>

              <View
                className={`px-2.5 py-1 rounded-full ${
                  selected ? 'bg-[#0754D8]' : 'bg-[#EEF3FF]'
                }`}
              >
                <Text
                  className={`text-[10px] font-bold ${
                    selected ? 'text-white' : 'text-[#173B82]'
                  }`}
                >
                  {selected ? 'Selected' : opt.badge}
                </Text>
              </View>
            </Pressable>
          );
        })}
      </View>

      {/* Tolerance Margin */}
      <View className="flex-row items-center justify-between mb-2">
        <Text className="text-xs font-bold text-[#101D35]">
          Posture Sensitivity (Tolerance Margin)
        </Text>
        <Text className="text-[11px] font-bold text-[#2563EB]">±{toleranceDeg}° Target</Text>
      </View>

      <View className="flex-row bg-[#F1F5F9] rounded-xl p-1 mb-5">
        {TOLERANCE_OPTIONS.map((opt) => {
          const selected = toleranceDeg === opt.degrees;
          return (
            <Pressable
              key={opt.degrees}
              onPress={() => onSelectTolerance(opt.degrees)}
              className={`flex-1 py-2 rounded-lg items-center ${
                selected ? 'bg-white shadow-sm' : ''
              }`}
            >
              <Text
                className={`text-[11px] ${
                  selected ? 'font-bold text-[#173B82]' : 'font-medium text-[#64748B]'
                }`}
              >
                {opt.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

    </View>
  );
}