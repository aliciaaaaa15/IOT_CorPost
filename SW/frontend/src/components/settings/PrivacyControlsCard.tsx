// src/components/settings/PrivacyControlsCard.tsx
import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface PrivacyControlsCardProps {
  onDeleteData: () => void;
  onDeleteAccount: () => void;
}

export function PrivacyControlsCard({ onDeleteData, onDeleteAccount }: PrivacyControlsCardProps) {
  return (
    <View className="bg-white rounded-2xl p-4 mt-4 border border-[#E2E8F0] shadow-sm">
      {/* Danger zone */}
      <View className="bg-[#FEF2F2] border border-[#FECACA] rounded-xl p-3.5">
        <View className="flex-row items-start mb-3">
          <Ionicons name="warning-outline" size={16} color="#DC2626" style={{ marginTop: 1 }} />
          <View className="flex-1 ml-2">
            <Text className="text-xs font-bold text-[#DC2626]">Irreversible Action</Text>
            <Text className="text-[11px] text-[#7F1D1D] mt-0.5 leading-4">
              Delete only your readings and reports, or your whole account with everything in it.
            </Text>
          </View>
        </View>

        <Pressable
          onPress={onDeleteData}
          className="bg-white border border-[#FCA5A5] rounded-xl py-2.5 mb-2 items-center active:bg-red-50"
        >
          <Text className="text-xs font-bold text-[#DC2626]">Delete My Data</Text>
        </Pressable>

        <Pressable
          onPress={onDeleteAccount}
          className="bg-white border border-[#FCA5A5] rounded-xl py-2.5 items-center active:bg-red-50"
        >
          <Text className="text-xs font-bold text-[#DC2626]">Delete Account & All Data</Text>
        </Pressable>
      </View>
    </View>
  );
}