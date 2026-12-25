import React from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useDeviceSettings } from '@/hooks/useDeviceSettings';
import { HardwareControlsCard } from '@/components/settings/HardwareControlsCard';
import { DeviceInfoCard } from '@/components/settings/DeviceInfoCard';

interface DeviceSettingsScreenProps {
  onBack: () => void;
  onPairDevice: () => void;
}

export function DeviceSettingsScreen({ onBack, onPairDevice }: DeviceSettingsScreenProps) {
  const {
    linkedDeviceId,
    latestReading,
    intervalSec,
    toleranceDeg,
    handleSelectInterval,
    handleSelectTolerance,
    handleTestBuzz,
    handleUnpair,
  } = useDeviceSettings();

  const batteryText =
    latestReading?.batt_pct != null ? `${latestReading.batt_pct}% (Optimal)` : 'USB Power';

  return (
    <SafeAreaView className="flex-1 bg-[#F4F7FD]">
      <View className="flex-row items-center justify-between px-4 py-3 bg-white border-b border-[#E2E8F0]">
        <Pressable onPress={onBack} className="flex-row items-center py-1 pr-2">
          <Ionicons name="arrow-back" size={20} color="#173B82" />
          <Text className="text-xs font-bold text-[#173B82] ml-1">Settings</Text>
        </Pressable>
        <Text className="text-sm font-extrabold text-[#101D35]">Device Settings</Text>
        <View className="w-16" />
      </View>

      <ScrollView className="flex-1 px-5 pt-5" contentContainerClassName="pb-10">
        {linkedDeviceId ? (
          <>
            <HardwareControlsCard
              intervalSec={intervalSec}
              toleranceDeg={toleranceDeg}
              onSelectInterval={handleSelectInterval}
              onSelectTolerance={handleSelectTolerance}
              onTestBuzz={handleTestBuzz}
            />
            <DeviceInfoCard
              firmwareVersion="v1.4.2 (Latest)"
              batteryText={batteryText}
              deviceId={linkedDeviceId}
              onUnpair={handleUnpair}
            />
          </>
        ) : (
          <View className="bg-white rounded-2xl p-5 border border-[#E2E8F0] items-center">
            <Text className="text-sm text-[#64748B] text-center mb-4">
              You have no linked device.
            </Text>
            <Pressable onPress={onPairDevice} className="bg-[#0754D8] rounded-xl px-8 py-3">
              <Text className="text-white font-bold text-sm">Link device</Text>
            </Pressable>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
