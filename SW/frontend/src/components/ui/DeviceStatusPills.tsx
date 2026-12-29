import React from 'react';
import { Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useBle } from '@/context/BleContext';

// Connection and battery indicators of the clip. Informative only, not buttons
export function DeviceStatusPills() {
  const { status, latestReading } = useBle();
  const isConnected = status === 'connected';

  // The last reading stays in memory after disconnecting, so check the connection first.
  // A null battery level on a connected clip means it is powered over USB.
  const batteryText =
    !isConnected || !latestReading
      ? '--'
      : latestReading.batt_pct != null
        ? `${latestReading.batt_pct}%`
        : 'USB';

  return (
    <>
      <View className="flex-row items-center h-8 bg-[#F1F5F9] px-2.5 rounded-full">
        <View className={`w-2 h-2 rounded-full mr-1.5 ${isConnected ? 'bg-emerald-500' : 'bg-slate-400'}`} />
        <Text className="text-[11px] font-bold text-[#101D35]">
          {isConnected ? 'Connected' : 'Disconnected'}
        </Text>
      </View>
      <View className="flex-row items-center h-8 bg-[#F1F5F9] px-2.5 rounded-full">
        <Ionicons name="battery-half-outline" size={13} color="#475569" />
        <Text className="text-[11px] font-bold text-[#101D35] ml-1">{batteryText}</Text>
      </View>
    </>
  );
}
