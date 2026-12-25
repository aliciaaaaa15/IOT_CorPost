import React, { useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '@/context/AuthContext';
import { useBle } from '@/context/BleContext';
import { SectionHeader } from '@/components/settings/SectionHeader';
import { SettingsLink } from '@/components/settings/SettingsLink';
import { SubscriptionStoreCard } from '@/components/settings/SubscriptionStoreCard';

type SettingsScreenProps = {
  onOpenAccountSettings: () => void;
  onOpenDeviceSettings: () => void;
};

export function SettingsScreen({ onOpenAccountSettings, onOpenDeviceSettings }: SettingsScreenProps) {
  const { logout } = useAuth();
  const { deviceInfo, disconnectDevice } = useBle();
  const [isLoggingOut, setIsLoggingOut] = useState(false);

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
              await disconnectDevice();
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
      </View>

      <ScrollView
        className="flex-1 px-5 pt-5"
        contentContainerClassName="pb-10"
        showsVerticalScrollIndicator={false}
      >
        <Text className="text-2xl font-extrabold text-[#101D35]">Device & App Settings</Text>
        <Text className="text-xs text-[#64748B] mt-1 mb-5">
          Manage your account, your clip and the web store.
        </Text>

        <SectionHeader icon="person-outline" title="USER ACCOUNT" />
        <SettingsLink
          icon="person-circle-outline"
          title="Account Settings"
          subtitle="Profile, password, plan, consent and account deletion"
          onPress={onOpenAccountSettings}
        />

        <SectionHeader
          icon="hardware-chip-outline"
          title={`HARDWARE CONTROLS • ${deviceInfo?.name?.toUpperCase() ?? 'CORPOST CLIP'}`}
        />
        <SettingsLink
          icon="hardware-chip-outline"
          title="Device Settings"
          subtitle="Sampling, sensitivity and pairing"
          onPress={onOpenDeviceSettings}
        />

        <SectionHeader icon="bag-outline" title="WEB STORE" />
        <SubscriptionStoreCard />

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
