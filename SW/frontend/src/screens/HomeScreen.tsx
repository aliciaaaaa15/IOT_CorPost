// src/screens/HomeScreen.tsx
import React, { useEffect } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useBle } from '@/context/BleContext';
import { DeviceStatusCard } from '@/components/dashboard/deviceStatusCard';
import { LivePostureCard } from '@/components/dashboard/LivePostureCard';

export function HomeScreen() {
  const {
    status,
    deviceInfo,
    latestReading,
    error,
    checkExistingConnection,
    connectDevice,
    disconnectDevice,
    recalibrate,
  } = useBle();

  useEffect(() => {
    checkExistingConnection();
  }, [checkExistingConnection]);

  return (
    <SafeAreaView className="flex-1 bg-[#F4F7FD]">
      <ScrollView
        className="flex-1 px-6 pt-6"
        contentContainerClassName="pb-10"
        showsVerticalScrollIndicator={false}
      >
        <View className="mb-6">
          <Text className="text-2xl font-extrabold text-[#173B82]">Welcome to CorPost</Text>
          <Text className="text-[#64748B] text-sm mt-1">
            Real-time spinal alignment and posture tracking.
          </Text>
        </View>

        <DeviceStatusCard
          status={status}
          deviceInfo={deviceInfo}
          batteryPct={latestReading?.batt_pct ?? null}
          error={error}
          onConnect={connectDevice}
          onDisconnect={disconnectDevice}
          onRecalibrate={recalibrate}
        />

        <LivePostureCard reading={latestReading} isConnected={status === 'connected'} />
      </ScrollView>
    </SafeAreaView>
  );
}