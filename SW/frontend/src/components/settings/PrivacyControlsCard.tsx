// src/components/settings/PrivacyControlsCard.tsx
import React from 'react';
import { Alert, Pressable, Switch, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface PrivacyControlsCardProps {
  allowAnonymousAi: boolean;
  onToggleAnonymousAi: (value: boolean) => void;
  onDeleteAccount: () => void;
}

export function PrivacyControlsCard({
  allowAnonymousAi,
  onToggleAnonymousAi,
  onDeleteAccount,
}: PrivacyControlsCardProps) {
  return (
    <View className="bg-white rounded-2xl p-4 mb-6 border border-[#E2E8F0] shadow-sm">
      {/* Toggle IA Anónima */}
      <View className="flex-row items-center justify-between pb-4 border-b border-[#F1F5F9]">
        <View className="flex-1 mr-3">
          <Text className="text-xs font-bold text-[#101D35]">
            Allow Anonymous AI Weekly Reports
          </Text>
          <Text className="text-[11px] text-[#64748B] mt-0.5 leading-4">
            Synthesize posture telemetry without personal identity.
          </Text>
        </View>
        <Switch
          value={allowAnonymousAi}
          onValueChange={onToggleAnonymousAi}
          trackColor={{ false: '#CBD5E1', true: '#0754D8' }}
          thumbColor="#FFFFFF"
        />
      </View>


      {/* Zona de peligro */}
      <View className="mt-4 bg-[#FEF2F2] border border-[#FECACA] rounded-xl p-3.5">
        <View className="flex-row items-start mb-3">
          <Ionicons name="warning-outline" size={16} color="#DC2626" style={{ marginTop: 1 }} />
          <View className="flex-1 ml-2">
            <Text className="text-xs font-bold text-[#DC2626]">Irreversible Action</Text>
            <Text className="text-[11px] text-[#7F1D1D] mt-0.5 leading-4">
              Permanently wipe all clinical telemetry, profile metrics, and synced clips.
            </Text>
          </View>
        </View>

        <Pressable
          onPress={onDeleteAccount}
          className="bg-white border border-[#FCA5A5] rounded-xl py-2.5 items-center active:bg-red-50"
        >
          <Text className="text-xs font-bold text-[#DC2626]">Delete Account & Purge Data</Text>
        </Pressable>
      </View>
    </View>
  );
}