// src/screens/GuidedSetupScreen.tsx
import React from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useGuidedSetup } from '@/hooks/useGuidedSetup';
import { SetupStepper } from '@/components/ble/SetupStepper';
import { DeviceConnectionCard } from '@/components/ble/DeviceConnectionCard';
import { PlacementGuideCard } from '@/components/ble/PlacementGuideCard';
import { CalibrationCard } from '@/components/ble/CalibrationCard';

interface GuidedSetupScreenProps {
  onFinish: () => void;
}

export function GuidedSetupScreen({ onFinish }: GuidedSetupScreenProps) {
  const {
    step,
    isCheckingInitial,
    isConnected,
    status,
    deviceInfo,
    latestReading,
    error,
    isCalibrating,
    isCalibrated,
    handleConnect,
    handleConfirmPlacement,
    handleCalibrate,
  } = useGuidedSetup();

  const batteryText = latestReading?.batt_pct != null ? `${latestReading.batt_pct}%` : 'USB';

  return (
    <SafeAreaView className="flex-1 bg-[#F4F7FD]">
      {/* Header */}
      <View className="flex-row items-center justify-between px-5 py-3 bg-white border-b border-[#E2E8F0]">
        <View className="flex-row items-center">
          <Ionicons name="pulse" size={20} color="#173B82" />
          <Text className="text-lg font-extrabold text-[#101D35] ml-2">CorPost-BLE</Text>
        </View>
        <View className="flex-row items-center gap-2">
          <View className={`px-3 py-1 rounded-full ${isConnected ? 'bg-[#E2ECFF]' : 'bg-slate-100'}`}>
            <Text className={`text-xs font-semibold ${isConnected ? 'text-[#2563EB]' : 'text-[#64748B]'}`}>
              {isConnected ? 'Active' : 'Offline'}
            </Text>
          </View>
          <View className="bg-slate-100 px-3 py-1 rounded-full">
            <Text className="text-xs font-semibold text-[#475569]">{batteryText}</Text>
          </View>
        </View>
      </View>

      <ScrollView
        className="flex-1 px-5 pt-5"
        contentContainerClassName="pb-10"
        showsVerticalScrollIndicator={false}
      >
        <View className="self-start bg-[#E2ECFF] px-3 py-1 rounded-full mb-3">
          <Text className="text-[10px] font-bold tracking-wider text-[#173B82]">
            CALIBRATION WIZARD • Step {step} of 3
          </Text>
        </View>

        <Text className="text-3xl font-extrabold text-[#101D35] leading-tight">
          Guided Setup & 0° Baseline
        </Text>
        <Text className="text-sm text-[#64748B] mt-1 mb-5">
          Configure your posture wearable to track spinal tilt with 0.1° accuracy.
        </Text>

        <SetupStepper currentStep={step} />

        <DeviceConnectionCard
          status={status}
          isCheckingInitial={isCheckingInitial}
          deviceInfo={deviceInfo}
          error={error}
          onConnectPress={handleConnect}
        />

        <PlacementGuideCard
          showConfirmButton={isConnected && step === 2}
          onConfirmPlacement={handleConfirmPlacement}
        />

        <CalibrationCard
          reading={latestReading}
          disabled={!isConnected}
          isCalibrating={isCalibrating}
          isCalibrated={isCalibrated}
          onCalibrate={handleCalibrate}
        />

        <Pressable
          onPress={onFinish}
          className="bg-[#2563EB] py-4 rounded-xl items-center shadow-sm active:opacity-80"
        >
          <Text className="text-white font-bold text-base">Finish & Enter Dashboard →</Text>
        </Pressable>

        {isConnected && (
          <Pressable onPress={handleCalibrate} className="mt-4 items-center">
            <Text className="text-xs font-semibold text-[#64748B]">Restart Calibration</Text>
          </Pressable>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}