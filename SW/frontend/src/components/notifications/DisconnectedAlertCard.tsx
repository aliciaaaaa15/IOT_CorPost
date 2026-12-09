// src/components/notifications/DisconnectedAlertCard.tsx
import React from 'react';
import { ActivityIndicator, Alert, Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface DisconnectedAlertCardProps {
  isReconnecting: boolean;
  onForceReconnect: () => void;
}

export function DisconnectedAlertCard({
  isReconnecting,
  onForceReconnect,
}: DisconnectedAlertCardProps) {
  return (
    <View className="bg-white rounded-2xl overflow-hidden mb-4 border border-[#E2E8F0] shadow-sm">
      <View className="h-1 bg-[#0754D8] w-full" />
      <View className="p-4">
        <View className="flex-row items-center justify-between mb-3">
          <View className="bg-[#EEF3FF] px-2.5 py-1 rounded-full">
            <Text className="text-[10px] font-bold text-[#2563EB]">• DISCONNECTED • BLE 5.2</Text>
          </View>
          <Text className="text-[10px] font-semibold text-[#64748B]">RSSI: N/A</Text>
        </View>

        <View className="flex-row items-center mb-3">
          <View className="w-10 h-10 rounded-xl bg-[#EEF3FF] items-center justify-center mr-3">
            <Ionicons name="bluetooth-outline" size={20} color="#2563EB" />
          </View>
          <View className="flex-1">
            <Text className="text-base font-extrabold text-[#173B82]">
              CorPost Clip Disconnected
            </Text>
            <Text className="text-xs text-[#64748B]">Sensor out of proximity range (10m max)</Text>
          </View>
        </View>

        <Text className="text-xs text-[#475569] leading-5 mb-3">
          Don't worry—your clip stores up to 2.5 hours of posture data offline and will sync
          automatically when back in range.
        </Text>

        {/* Barra de auto-reconexión */}
        <View className="bg-[#F4F7FD] rounded-xl p-3 flex-row items-center justify-between mb-4">
          <View className="flex-row items-center flex-1 mr-3">
            <Ionicons name="sync-outline" size={16} color="#2563EB" />
            <Text className="text-xs text-[#475569] ml-2">
              {isReconnecting ? 'Scanning for CorPost...' : 'Auto-reconnecting... (Attempt 2 of 5)'}
            </Text>
          </View>
          <View className="w-14 h-1.5 bg-[#CBD5E1] rounded-full overflow-hidden">
            <View className="w-2/5 h-full bg-[#0754D8] rounded-full" />
          </View>
        </View>

        <Pressable
          onPress={onForceReconnect}
          disabled={isReconnecting}
          className={`rounded-xl py-3 flex-row items-center justify-center mb-3 ${
            isReconnecting ? 'bg-[#94A3B8]' : 'bg-[#0754D8] active:opacity-80'
          }`}
        >
          {isReconnecting ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <>
              <Ionicons name="search" size={15} color="#FFFFFF" />
              <Text className="text-white font-bold text-xs ml-1.5">Scan & Force Reconnect</Text>
            </>
          )}
        </Pressable>

        <Pressable
          onPress={() =>
            Alert.alert(
              'BLE Troubleshooting',
              'Check that Bluetooth is ON, the clip is powered, and nRF Connect is disconnected.'
            )
          }
          className="items-center py-1"
        >
          <Text className="text-xs font-bold text-[#2563EB]">BLE Troubleshooting Guide ↗</Text>
        </Pressable>
      </View>
    </View>
  );
}