// src/screens/SettingsScreen.tsx
import React, { useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '@/context/AuthContext';
import { useDeviceSettings } from '@/hooks/useDeviceSettings';
import { HardwareControlsCard } from '@/components/settings/HardwareControlsCard';
import { DeviceInfoCard } from '@/components/settings/DeviceInfoCard';
import { SubscriptionStoreCard } from '@/components/settings/SubscriptionStoreCard';
import { PrivacyControlsCard } from '@/components/settings/PrivacyControlsCard';

type SettingsScreenProps = {
  onOpenAccountSettings?: () => void;
};

export function SettingsScreen({ onOpenAccountSettings }: SettingsScreenProps) {
  const { logout } = useAuth();
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const {
    isConnected,
    deviceInfo,
    latestReading,
    intervalSec,
    toleranceDeg,
    allowAnonymousAi,
    setAllowAnonymousAi,
    handleSelectInterval,
    handleSelectTolerance,
    handleTestBuzz,
    handleUnpair,
    handleDeleteAccount,
  } = useDeviceSettings();

  const batteryText =
    latestReading?.batt_pct != null ? `${latestReading.batt_pct}% (Optimal)` : 'USB Power';
  const topBarBattery =
    latestReading?.batt_pct != null ? `${latestReading.batt_pct}%` : 'USB';

  // Confirm with the user before clearing stored tokens and ending the session
  const handleLogout = () => {
    if (isLoggingOut) return;

    Alert.alert(
      'Log Out',
      'Are you sure you want to sign out of your CorPost account?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Log Out',
          style: 'destructive',
          onPress: async () => {
            setIsLoggingOut(true);
            try {
              // Clear stored tokens and reset auth state; RootNavigator handles redirect
              await logout();
            } catch {
              Alert.alert('Error', 'Could not log out. Please try again.');
            } finally {
              setIsLoggingOut(false);
            }
          },
        },
      ]
    );
  };

  return (
    <SafeAreaView className="flex-1 bg-[#F4F7FD]" edges={['top']}>
      {/* Top Bar */}
      <View className="flex-row items-center justify-between px-5 py-3 bg-white border-b border-[#E2E8F0]">
        <View className="flex-row items-center">
          <Ionicons name="pulse" size={20} color="#173B82" />
          <Text className="text-lg font-extrabold text-[#173B82] ml-2">CorPost</Text>
        </View>
        <View className="flex-row items-center bg-[#EEF3FF] px-3 py-1 rounded-full">
          <View
            className={`w-2 h-2 rounded-full mr-1.5 ${
              isConnected ? 'bg-[#2563EB]' : 'bg-slate-400'
            }`}
          />
          <Ionicons name="bluetooth" size={12} color="#2563EB" />
          <Text className="text-xs font-bold text-[#173B82] ml-1">{topBarBattery}</Text>
        </View>
      </View>

      <ScrollView
        className="flex-1 px-5 pt-5"
        contentContainerClassName="pb-10"
        showsVerticalScrollIndicator={false}
      >
        <Text className="text-[10px] font-bold tracking-wider text-[#2563EB] mb-1">
          DEVICE CONFIGURATION
        </Text>
        <Text className="text-2xl font-extrabold text-[#101D35]">Device & App Settings</Text>
        <Text className="text-xs text-[#64748B] mt-1 mb-5">
          Configure sensor telemetry, subscription, and privacy controls.
        </Text>

        <Pressable
          onPress={onOpenAccountSettings}
          className="bg-white rounded-2xl p-4 mb-5 border border-[#E2E8F0] shadow-sm flex-row items-center justify-between active:bg-slate-50"
        >
          <View className="flex-row items-center">
            <View className="w-10 h-10 rounded-xl bg-[#EEF3FF] items-center justify-center mr-3">
              <Ionicons
                name="person-circle-outline"
                size={22}
                color="#173B82"
              />
            </View>
            <View>
              <Text className="text-sm font-extrabold text-[#101D35]">
                Account & Consent Settings
              </Text>
              <Text className="text-[11px] text-[#64748B]">
                Username, password, plan, device ID & GDPR
              </Text>
            </View>
          </View>
          <Ionicons name="chevron-forward" size={18} color="#64748B" />
        </Pressable>

        {/* Sección Hardware */}
        <View className="flex-row items-center mb-3">
          <Ionicons name="hardware-chip-outline" size={16} color="#173B82" />
          <Text className="text-xs font-extrabold tracking-wider text-[#173B82] ml-2">
            HARDWARE CONTROLS • {deviceInfo?.name?.toUpperCase() ?? 'CORPOST CLIP'}
          </Text>
        </View>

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
          deviceId={deviceInfo?.id ?? 'Not paired'}
          onUnpair={handleUnpair}
        />

        {/* Subscription section */}
        <View className="flex-row items-center mb-3">
          <Ionicons name="ribbon-outline" size={16} color="#173B82" />
          <Text className="text-xs font-extrabold tracking-wider text-[#173B82] ml-2">
            SUBSCRIPTION & WEB STORE
          </Text>
        </View>

        <SubscriptionStoreCard />

        {/* Privacy section */}
        <View className="flex-row items-center mb-3">
          <Ionicons name="shield-outline" size={16} color="#173B82" />
          <Text className="text-xs font-extrabold tracking-wider text-[#173B82] ml-2">
            PRIVACY & GDPR CONTROLS
          </Text>
        </View>

        <PrivacyControlsCard
          allowAnonymousAi={allowAnonymousAi}
          onToggleAnonymousAi={setAllowAnonymousAi}
          onDeleteAccount={handleDeleteAccount}
        />

        {/* Session controls */}
        <Pressable
          onPress={handleLogout}
          disabled={isLoggingOut}
          className={`mt-6 bg-white border border-[#FECACA] rounded-2xl py-3.5 flex-row items-center justify-center ${
            isLoggingOut ? 'opacity-60' : 'active:opacity-80'
          }`}
        >
          {isLoggingOut ? (
            <>
              <ActivityIndicator size="small" color="#DC2626" />
              <Text className="text-[#DC2626] font-bold text-sm ml-2">Signing Out...</Text>
            </>
          ) : (
            <>
              <Ionicons name="log-out-outline" size={18} color="#DC2626" />
              <Text className="text-[#DC2626] font-bold text-sm ml-2">Log Out</Text>
            </>
          )}
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}