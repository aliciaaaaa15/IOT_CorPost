// src/components/dashboard/DeviceStatusCard.tsx
import React from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { BleConnectionStatus, CorPostDeviceInfo } from '@/types/ble';

interface DeviceStatusCardProps {
  status: BleConnectionStatus;
  deviceInfo: CorPostDeviceInfo | null;
  batteryPct: number | null;
  error: string | null;
  onConnect: () => void;
  onDisconnect: () => void;
  onRecalibrate: () => void;
}

export function DeviceStatusCard({
  status,
  deviceInfo,
  batteryPct,
  error,
  onConnect,
  onDisconnect,
  onRecalibrate,
}: DeviceStatusCardProps) {
  const isConnected = status === 'connected' && deviceInfo;
  const isBusy = status === 'scanning' || status === 'connecting';

  return (
    <View className="bg-white rounded-2xl p-5 border border-[#E2E8F0] shadow-sm">
      <View className="flex-row items-center justify-between">
        <View className="flex-row items-center flex-1">
          <View
            className={`w-10 h-10 rounded-xl items-center justify-center mr-3 ${
              isConnected ? 'bg-[#E2ECFF]' : 'bg-slate-100'
            }`}
          >
            <Ionicons
              name={isConnected ? 'bluetooth' : 'bluetooth-outline'}
              size={20}
              color={isConnected ? '#2563EB' : '#64748B'}
            />
          </View>
          <View className="flex-1">
            <Text className="text-[#173B82] font-bold text-base">
              {isConnected ? deviceInfo.name : 'Device Disconnected'}
            </Text>
            <Text className="text-[#64748B] text-xs mt-0.5">
              {isConnected
                ? `Connected • Battery: ${batteryPct != null ? `${batteryPct}%` : 'USB'}`
                : 'Connect your CorPost clip to monitor posture'}
            </Text>
          </View>
        </View>

        <View
          className={`px-2.5 py-1 rounded-full ${
            isConnected ? 'bg-emerald-50' : 'bg-slate-100'
          }`}
        >
          <Text
            className={`text-[11px] font-bold ${
              isConnected ? 'text-emerald-600' : 'text-[#64748B]'
            }`}
          >
            {isConnected ? 'LIVE' : 'OFFLINE'}
          </Text>
        </View>
      </View>

      {error && (
        <View className="bg-red-50 border border-red-200 rounded-xl p-3 mt-3 flex-row items-center">
          <Ionicons name="alert-circle-outline" size={16} color="#DC2626" />
          <Text className="text-xs text-red-700 ml-2 flex-1">{error}</Text>
        </View>
      )}

      {isConnected ? (
        <View className="flex-row gap-3 mt-4">
          <Pressable
            onPress={onRecalibrate}
            className="flex-1 bg-[#EEF3FF] rounded-xl py-2.5 flex-row items-center justify-center active:opacity-80"
          >
            <Ionicons name="locate-outline" size={16} color="#173B82" />
            <Text className="text-[#173B82] font-bold text-xs ml-1.5">Re-calibrate 0°</Text>
          </Pressable>

          <Pressable
            onPress={onDisconnect}
            className="px-4 bg-slate-100 rounded-xl py-2.5 items-center justify-center active:opacity-80"
          >
            <Text className="text-[#64748B] font-semibold text-xs">Disconnect</Text>
          </Pressable>
        </View>
      ) : (
        <Pressable
          onPress={onConnect}
          disabled={isBusy}
          className={`rounded-xl py-3 mt-4 flex-row items-center justify-center ${
            isBusy ? 'bg-[#94A3B8]' : 'bg-[#23458F] active:opacity-80'
          }`}
        >
          {isBusy ? (
            <>
              <ActivityIndicator size="small" color="#FFFFFF" />
              <Text className="text-white font-bold text-sm ml-2">
                {status === 'connecting' ? 'Connecting...' : 'Scanning...'}
              </Text>
            </>
          ) : (
            <Text className="text-white font-bold text-sm">Connect Device</Text>
          )}
        </Pressable>
      )}
    </View>
  );
}