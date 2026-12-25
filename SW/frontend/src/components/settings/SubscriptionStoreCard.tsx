// src/components/settings/SubscriptionStoreCard.tsx
import React from 'react';
import { Alert, Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

export function SubscriptionStoreCard() {
  return (
    <View className="mb-6">
      {/* Official accessory */}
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