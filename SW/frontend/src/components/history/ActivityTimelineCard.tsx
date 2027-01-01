// src/components/history/ActivityTimelineCard.tsx
import React from 'react';
import { Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { TimelineEvent } from '@/types/history';

interface ActivityTimelineCardProps {
  events: TimelineEvent[];
}

function formatTime(timestamp: number): string {
  const d = new Date(timestamp);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export function ActivityTimelineCard({ events }: ActivityTimelineCardProps) {
  return (
    <View className="bg-white rounded-2xl p-5 mt-4 border border-[#E2E8F0]">
      <View className="flex-row items-center justify-between mb-4">
        <Text className="text-base font-extrabold text-[#101D35]">
          Recent Activity Timeline
        </Text>
        <Text className="text-xs font-semibold text-[#64748B]">
          {events.length} events
        </Text>
      </View>

      {events.length === 0 ? (
        <View className="py-4 items-center">
          <Ionicons name="checkmark-circle-outline" size={24} color="#059669" />
          <Text className="text-xs text-[#64748B] mt-2 text-center">
            No posture alerts or movement breaks recorded for this day.
          </Text>
        </View>
      ) : (
        events.map((event, idx) => {
          const isSlouch = event.type === 'slouch';
          const isLast = idx === events.length - 1;

          return (
            <View
              key={`${event.timestamp}-${idx}`}
              className={`flex-row items-start ${isLast ? '' : 'mb-3 pb-3 border-b border-[#F1F5F9]'}`}
            >
              <View
                className={`w-8 h-8 rounded-full items-center justify-center mr-3 ${
                  isSlouch ? 'bg-rose-50' : 'bg-amber-50'
                }`}
              >
                <Ionicons
                  name={isSlouch ? 'alert-circle-outline' : 'walk-outline'}
                  size={16}
                  color={isSlouch ? '#E11D48' : '#D97706'}
                />
              </View>

              <View className="flex-1">
                <Text className="text-xs font-bold text-[#101D35]">
                  {isSlouch ? 'Slouch Alert' : 'Movement Break'}
                </Text>
                {event.details ? (
                  <Text className="text-xs text-[#64748B] mt-0.5">{event.details}</Text>
                ) : null}
              </View>

              <Text className="text-[11px] font-semibold text-[#64748B] ml-2">
                {formatTime(event.timestamp)}
              </Text>
            </View>
          );
        })
      )}
    </View>
  );
}