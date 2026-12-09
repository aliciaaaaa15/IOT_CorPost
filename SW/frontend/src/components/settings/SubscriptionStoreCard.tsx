// src/components/settings/SubscriptionStoreCard.tsx
import React from 'react';
import { Alert, Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

export function SubscriptionStoreCard() {
  return (
    <View className="mb-6">
      {/* Plan Actual */}
      <View className="bg-white rounded-2xl p-4 mb-3 border border-[#E2E8F0] shadow-sm">
        <View className="flex-row items-center justify-between mb-2">
          <View className="bg-[#0B2A6B] px-3 py-1 rounded-full flex-row items-center">
            <Ionicons name="checkmark-circle" size={13} color="#FFFFFF" />
            <Text className="text-white text-xs font-bold ml-1.5">CorPost Premium Active</Text>
          </View>
          <Ionicons name="shield-checkmark-outline" size={20} color="#173B82" />
        </View>

        <Text className="text-xs text-[#64748B] mb-3">
          Renews automatically on <Text className="font-bold text-[#101D35]">Dec 14, 2025</Text>
        </Text>

        <Pressable
          onPress={() => Alert.alert('Web Portal', 'Opening subscription portal...')}
          className="pt-3 border-t border-[#F1F5F9] flex-row items-center"
        >
          <Text className="text-xs font-bold text-[#0754D8]">Manage Plan on Web Portal</Text>
          <Ionicons name="open-outline" size={14} color="#0754D8" style={{ marginLeft: 6 }} />
        </Pressable>
      </View>

      {/* Accesorio Oficial */}
      <View className="bg-white rounded-2xl overflow-hidden border border-[#E2E8F0] shadow-sm">
        <View className="h-28 bg-[#E2E8F0] p-3 justify-between">
          <View className="self-start bg-white/90 px-2.5 py-1 rounded-full">
            <Text className="text-[10px] font-bold text-[#173B82]">Official Accessory</Text>
          </View>
          <View className="self-end opacity-30">
            <Ionicons name="shirt-outline" size={44} color="#173B82" />
          </View>
        </View>

        <View className="p-4">
          <Text className="text-base font-extrabold text-[#101D35]">
            Need extra stability under shirts?
          </Text>
          <Text className="text-xs text-[#64748B] mt-1 mb-4 leading-5">
            Get the Official Ergonomic Harness on our Web Store for invisible dorsal positioning.
          </Text>
          <Pressable
            onPress={() => Alert.alert('Web Store', 'Opening CorPost official store...')}
            className="self-start bg-[#0B2A6B] px-5 py-2.5 rounded-xl flex-row items-center active:opacity-80"
          >
            <Text className="text-white text-xs font-bold mr-2">Visit Web Store →</Text>
            <Ionicons name="bag-outline" size={14} color="#FFFFFF" />
          </Pressable>
        </View>
      </View>
    </View>
  );
}