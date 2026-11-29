import React from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { BleConnectionStatus, CorPostDeviceInfo } from '@/types/ble';

interface DeviceConnectionCardProps {
  status: BleConnectionStatus;
  isCheckingInitial: boolean;
  deviceInfo: CorPostDeviceInfo | null;
  error: string | null;
  onConnectPress: () => void;
}

export function DeviceConnectionCard({
  status,
  isCheckingInitial,
  deviceInfo,
  error,
  onConnectPress,
}: DeviceConnectionCardProps) {
  const isConnected = status === 'connected' && deviceInfo;
  const isBusy = isCheckingInitial || status === 'scanning' || status === 'connecting';

  if (isConnected) {
    return (
      <View className="bg-white rounded-2xl p-4 mb-4 border border-[#E5EAF3] shadow-sm">
        <View className="flex-row items-center justify-between mb-3">
          <View className="flex-row items-center flex-1">
            <View className="w-10 h-10 rounded-xl bg-[#EEF3FF] items-center justify-center mr-3">
              <Ionicons name="hardware-chip-outline" size={20} color="#173B82" />
            </View>
            <View className="flex-1">
              <Text className="text-base font-bold text-[#101D35]">{deviceInfo.name}</Text>
              <Text className="text-xs text-[#64748B]">Nordic nRF52832 • BLE Connected</Text>
            </View>
          </View>
          <View className="bg-[#E2ECFF] px-3 py-1 rounded-full">
            <Text className="text-xs font-bold text-[#2563EB]">Synced</Text>
          </View>
        </View>

        <View className="flex-row gap-3">
          <View className="flex-1 bg-[#F7F9FE] rounded-xl p-3 border border-[#E5EAF3]">
            <Text className="text-[11px] text-[#64748B]">Signal Strength</Text>
            <Text className="text-sm font-bold text-[#101D35] mt-0.5">
              {deviceInfo.rssi != null ? `${deviceInfo.rssi} dBm` : 'Connected'}
            </Text>
          </View>
          <View className="flex-1 bg-[#F7F9FE] rounded-xl p-3 border border-[#E5EAF3]">
            <Text className="text-[11px] text-[#64748B]">IMU Telemetry</Text>
            <Text className="text-sm font-bold text-[#101D35] mt-0.5">25 Hz Window</Text>
          </View>
        </View>
      </View>
    );
  }

  return (
    <View className="bg-white rounded-2xl p-4 mb-4 border border-[#E5EAF3] shadow-sm">
      <View className="flex-row items-center mb-3">
        <View className="w-10 h-10 rounded-xl bg-[#EEF3FF] items-center justify-center mr-3">
          <Ionicons name="bluetooth" size={20} color="#2563EB" />
        </View>
        <View className="flex-1">
          <Text className="text-base font-bold text-[#101D35]">Pair Your CorPost Device</Text>
          <Text className="text-xs text-[#64748B]">
            {isCheckingInitial
              ? 'Checking for paired devices...'
              : 'Follow these quick steps to connect'}
          </Text>
        </View>
      </View>

      {/* Checklist de ayuda para primera vinculación */}
      <View className="bg-[#F7F9FE] rounded-xl p-3 mb-4 gap-2 border border-[#E5EAF3]">
        <HelpRow icon="power-outline" text="Turn on your CorPost clip and keep it close." />
        <HelpRow icon="bluetooth-outline" text="Make sure phone Bluetooth is enabled." />
        <HelpRow
          icon="key-outline"
          text="First time pairing? Enter the 6-digit passkey when prompted."
        />
      </View>

      {error && (
        <View className="bg-red-50 border border-red-200 rounded-xl p-3 mb-3 flex-row items-center">
          <Ionicons name="alert-circle-outline" size={16} color="#DC2626" />
          <Text className="text-xs text-red-700 ml-2 flex-1">{error}</Text>
        </View>
      )}

      <Pressable
        onPress={onConnectPress}
        disabled={isBusy}
        className={`rounded-xl py-3.5 flex-row items-center justify-center ${
          isBusy ? 'bg-[#94A3B8]' : 'bg-[#23458F] active:opacity-80'
        }`}
      >
        {isBusy ? (
          <>
            <ActivityIndicator size="small" color="#FFFFFF" />
            <Text className="text-white font-bold text-sm ml-2">
              {status === 'connecting' ? 'Pairing & Syncing...' : 'Scanning for CorPost...'}
            </Text>
          </>
        ) : (
          <>
            <Ionicons name="search" size={16} color="#FFFFFF" />
            <Text className="text-white font-bold text-sm ml-2">Scan & Connect Device</Text>
          </>
        )}
      </Pressable>
    </View>
  );
}

function HelpRow({ icon, text }: { icon: keyof typeof Ionicons.glyphMap; text: string }) {
  return (
    <View className="flex-row items-center">
      <Ionicons name={icon} size={14} color="#2563EB" />
      <Text className="text-xs text-[#475569] ml-2 flex-1">{text}</Text>
    </View>
  );
}