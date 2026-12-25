import React from 'react';
import { Alert, Pressable, ScrollView, Switch, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { PrivacyControlsCard } from '@/components/settings/PrivacyControlsCard';
import { useAccountSettings } from '@/hooks/useAccountSettings';

interface AccountSettingsScreenProps {
  onBack: () => void;
  onChangePlan: () => void;
}

export function AccountSettingsScreen({ onBack, onChangePlan }: AccountSettingsScreenProps) {
  const {
    email,
    allowAnonymousAi,
    setAllowAnonymousAi,
    usernameInput,
    setUsernameInput,
    currentPassword,
    setCurrentPassword,
    newPassword,
    setNewPassword,
    isPremium,
    handleSaveProfile,
    handleDeleteData,
    handleDeleteAccount,
  } = useAccountSettings();

  return (
    <SafeAreaView className="flex-1 bg-[#F4F7FD]">
      {/* Header */}
      <View className="flex-row items-center justify-between px-4 py-3 bg-white border-b border-[#E2E8F0]">
        <Pressable onPress={onBack} className="flex-row items-center py-1 pr-2">
          <Ionicons name="arrow-back" size={20} color="#173B82" />
          <Text className="text-xs font-bold text-[#173B82] ml-1">Settings</Text>
        </Pressable>
        <Text className="text-sm font-extrabold text-[#101D35]">Account Settings</Text>
        <View className="w-16" />
      </View>

      <ScrollView
        className="flex-1 px-5 pt-5"
        contentContainerClassName="pb-10"
        showsVerticalScrollIndicator={false}
      >
        {/* Profile */}
        <View className="bg-white rounded-2xl p-4 mb-4 border border-[#E2E8F0] shadow-sm">
          <Text className="text-xs font-extrabold tracking-wider text-[#173B82] mb-3">
            USER PROFILE
          </Text>

          <Text className="text-xs font-bold text-[#101D35] mb-1">Username</Text>
          <TextInput
            value={usernameInput}
            onChangeText={setUsernameInput}
            placeholder="Your name"
            className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl px-3.5 py-2.5 text-sm text-[#101D35] mb-3"
          />

          <Text className="text-xs font-bold text-[#101D35] mb-1">Email (Read-only)</Text>
          <View className="bg-[#F1F5F9] border border-[#E2E8F0] rounded-xl px-3.5 py-2.5 mb-1">
            <Text className="text-sm text-[#64748B]">{email}</Text>
          </View>
        </View>

        {/* Password */}
        <View className="bg-white rounded-2xl p-4 mb-4 border border-[#E2E8F0] shadow-sm">
          <Text className="text-xs font-extrabold tracking-wider text-[#173B82] mb-3">
            CHANGE PASSWORD
          </Text>

          <Text className="text-xs font-bold text-[#101D35] mb-1">Current Password</Text>
          <TextInput
            secureTextEntry
            value={currentPassword}
            onChangeText={setCurrentPassword}
            placeholder="••••••••"
            className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl px-3.5 py-2.5 text-sm text-[#101D35] mb-3"
          />

          <Text className="text-xs font-bold text-[#101D35] mb-1">New Password</Text>
          <TextInput
            secureTextEntry
            value={newPassword}
            onChangeText={setNewPassword}
            placeholder="Minimum 8 characters"
            className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl px-3.5 py-2.5 text-sm text-[#101D35]"
          />
        </View>

        {/* Account plan */}
        <View className="bg-white rounded-2xl p-4 mb-4 border border-[#E2E8F0] shadow-sm">
          <Text className="text-xs font-extrabold tracking-wider text-[#173B82] mb-3">
            ACCOUNT PLAN
          </Text>
          <View className="flex-row items-center justify-between">
            <Text className="text-sm font-bold text-[#101D35]">
              {isPremium ? 'Premium Plan' : 'Free Plan'}
            </Text>
            <Pressable onPress={onChangePlan} className="bg-[#EEF3FF] px-4 py-2 rounded-xl">
              <Text className="text-xs font-bold text-[#0754D8]">Change plan</Text>
            </Pressable>
          </View>
          <Pressable
            onPress={() => Alert.alert('Web Portal', 'Opening subscription portal...')}
            className="pt-3 mt-3 border-t border-[#F1F5F9] flex-row items-center"
          >
            <Text className="text-xs font-bold text-[#0754D8]">Manage Plan on Web Portal</Text>
            <Ionicons name="open-outline" size={14} color="#0754D8" style={{ marginLeft: 6 }} />
          </Pressable>
        </View>

        {/* Consent permissions */}
        <View className="bg-white rounded-2xl p-4 mb-5 border border-[#E2E8F0] shadow-sm">
          <Text className="text-xs font-extrabold tracking-wider text-[#173B82] mb-3">
            CONSENT & PRIVACY PERMISSIONS
          </Text>
          <View className="flex-row items-center justify-between">
            <View className="flex-1 mr-3">
              <Text className="text-xs font-bold text-[#101D35]">
                Allow Anonymous AI Weekly Reports
              </Text>
              <Text className="text-[11px] text-[#64748B] mt-0.5 leading-4">
                Synthesize posture telemetry without personal identity (GDPR Art. 9).
              </Text>
            </View>
            <Switch
              value={allowAnonymousAi}
              onValueChange={setAllowAnonymousAi}
              trackColor={{ false: '#CBD5E1', true: '#0754D8' }}
              thumbColor="#FFFFFF"
            />
          </View>
        </View>

        <Pressable
          onPress={handleSaveProfile}
          className="bg-[#0754D8] rounded-xl py-3.5 items-center active:opacity-80"
        >
          <Text className="text-white font-bold text-sm">Save Account Changes</Text>
        </Pressable>

        <PrivacyControlsCard onDeleteData={handleDeleteData} onDeleteAccount={handleDeleteAccount} />
      </ScrollView>
    </SafeAreaView>
  );
}