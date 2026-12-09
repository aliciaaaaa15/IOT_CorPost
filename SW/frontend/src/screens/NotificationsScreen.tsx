// src/screens/NotificationsScreen.tsx
import React from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useSystemNotifications } from '@/hooks/useSystemNotifications';
import { BatteryAlertCard } from '@/components/notifications/BatteryAlertCard';
import { DisconnectedAlertCard } from '@/components/notifications/DisconnectedAlertCard';
import { ClipShiftAlertCard } from '@/components/notifications/ClipShiftAlertCard';

interface NotificationsScreenProps {
  onBack: () => void;
}

export function NotificationsScreen({ onBack }: NotificationsScreenProps) {
  const {
    isConnected,
    batteryPct,
    shiftDelta,
    activeAlertsCount,
    showBatteryAlert,
    showDisconnectedAlert,
    showShiftAlert,
    isReconnecting,
    isCalibrating,
    dismissBatteryAlert,
    dismissShiftAlert,
    handleEnablePowerSaver,
    handleForceReconnect,
    handleQuickCalibrate,
  } = useSystemNotifications();

  return (
    <SafeAreaView className="flex-1 bg-[#F4F7FD]">
      {/* Top Bar */}
      <View className="flex-row items-center justify-between px-4 py-3 bg-white border-b border-[#E2E8F0]">
        <View className="flex-row items-center">
          <Pressable onPress={onBack} className="p-1 mr-2">
            <Ionicons name="arrow-back" size={21} color="#173B82" />
          </Pressable>
          <Ionicons name="pulse" size={18} color="#173B82" />
          <Text className="text-base font-extrabold text-[#173B82] ml-1.5">CorPost</Text>
        </View>

        <View className="flex-row items-center gap-2">
          <View className="bg-[#F1F5F9] px-3 py-1 rounded-full">
            <Text className="text-[11px] font-semibold text-[#475569]">
              {activeAlertsCount} System {activeAlertsCount === 1 ? 'State' : 'States'}
            </Text>
          </View>
          <Ionicons name="bluetooth" size={18} color={isConnected ? '#2563EB' : '#94A3B8'} />
        </View>
      </View>

      <ScrollView
        className="flex-1 px-5 pt-5"
        contentContainerClassName="pb-10"
        showsVerticalScrollIndicator={false}
      >
        <View className="self-start bg-[#E2ECFF] px-3 py-1 rounded-full mb-2">
          <Text className="text-[10px] font-bold text-[#2563EB]">
            • Runtime Diagnostics & Overlays
          </Text>
        </View>

        <Text className="text-2xl font-extrabold text-[#173B82]">CorPost System Status</Text>
        <Text className="text-xs text-[#64748B] mt-1 mb-5">
          System Overlays & Modal Alerts triggered during operation.
        </Text>

        {showBatteryAlert && (
          <BatteryAlertCard
            batteryPct={batteryPct}
            onDismiss={dismissBatteryAlert}
            onEnablePowerSaver={handleEnablePowerSaver}
          />
        )}

        {showDisconnectedAlert && (
          <DisconnectedAlertCard
            isReconnecting={isReconnecting}
            onForceReconnect={handleForceReconnect}
          />
        )}

        {showShiftAlert && (
          <ClipShiftAlertCard
            shiftDelta={shiftDelta}
            isCalibrating={isCalibrating}
            onQuickCalibrate={handleQuickCalibrate}
            onDismiss={dismissShiftAlert}
          />
        )}

        {activeAlertsCount === 0 && (
          <View className="bg-white rounded-2xl p-6 items-center border border-[#E2E8F0] mb-4">
            <Ionicons name="checkmark-circle" size={36} color="#10B981" />
            <Text className="text-sm font-bold text-[#101D35] mt-2">All Systems Optimal</Text>
            <Text className="text-xs text-[#64748B] text-center mt-1">
              No active hardware alerts or warnings at the moment.
            </Text>
          </View>
        )}

        {/* Garantía de búfer FIFO */}
        <View className="bg-[#EEF3FF] border border-[#DCE7FF] rounded-2xl p-3.5 flex-row items-center mt-2">
          <View className="w-8 h-8 rounded-full bg-white items-center justify-center mr-3">
            <Ionicons name="shield-outline" size={16} color="#173B82" />
          </View>
          <Text className="text-[11px] text-[#475569] flex-1 leading-4">
            Zero data loss guarantee: FIFO offline memory active up to 50 readings.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}