// src/components/history/ActivityTimelineCard.tsx
import React from 'react';
import { Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { TimelineEvent } from '@/types/history';

const ICON_CONFIG: Record<
  TimelineEvent['type'],
  { icon: keyof typeof Ionicons.glyphMap; bg: string; color: string }
> = {
  slouch: { icon: 'body-outline', bg: 'bg-red-50', color: '#B91C1C' },
  walking: { icon: 'walk-outline', bg: 'bg-blue-50', color: '#2563EB' },
  sitting: { icon: 'notifications-outline', bg: 'bg-indigo-50', color: '#173B82' },
};

export function ActivityTimelineCard({ events }: { events: TimelineEvent[] }) {
  return (
    <View className="bg-white rounded-2xl p-4 border border-[#E2E8F0] shadow-sm">
      <View className="flex-row items-center justify-between mb-4">
        <Text className="text-sm font-extrabold text-[#101D35]">Recent Activity Timeline</Text>
        <Text className="text-xs font-bold text-[#2563EB]">Live Feed</Text>
      </View>

      <View className="gap-4">
        {events.map((ev) => {
          const cfg = ICON_CONFIG[ev.type];
          return (
            <View key={ev.id} className="flex-row items-start">
              <View className={`w-9 h-9 rounded-full items-center justify-center mr-3 ${cfg.bg}`}>
                <Ionicons name={cfg.icon} size={17} color={cfg.color} />
              </View>
              <View className="flex-1">
                <Text className="text-xs font-bold text-[#101D35]">{ev.title}</Text>
                <Text className="text-[11px] text-[#64748B] mt-0.5">{ev.subtitle}</Text>
              </View>
              <Text className="text-[11px] font-medium text-[#64748B] ml-2">{ev.time}</Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}