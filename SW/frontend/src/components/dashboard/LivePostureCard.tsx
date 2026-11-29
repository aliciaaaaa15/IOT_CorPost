// src/components/dashboard/LivePostureCard.tsx
import React from 'react';
import { Text, View } from 'react-native';
import { PostureReading, PostureStatus } from '@/types/ble';

interface LivePostureCardProps {
  reading: PostureReading | null;
  isConnected: boolean;
}

const STATUS_UI: Record<
  PostureStatus,
  { label: string; badgeBg: string; badgeText: string; ringBorder: string }
> = {
  OK: {
    label: 'Great Alignment',
    badgeBg: 'bg-emerald-50',
    badgeText: 'text-emerald-700',
    ringBorder: 'border-emerald-400',
  },
  BAD: {
    label: 'Slouch Detected',
    badgeBg: 'bg-amber-50',
    badgeText: 'text-amber-700',
    ringBorder: 'border-amber-400',
  },
  INVALID: {
    label: 'Movement Detected',
    badgeBg: 'bg-slate-100',
    badgeText: 'text-slate-600',
    ringBorder: 'border-slate-300',
  },
};

export function LivePostureCard({ reading, isConnected }: LivePostureCardProps) {
  const currentStatus = reading?.status ?? 'INVALID';
  const ui = STATUS_UI[currentStatus];

  return (
    <View className="bg-white rounded-2xl p-5 mt-4 border border-[#E2E8F0] shadow-sm items-center">
      <View className="w-full flex-row items-center justify-between mb-4">
        <Text className="text-[#173B82] font-bold text-base">Live Posture Monitor</Text>
        {isConnected && reading && (
          <View className={`px-3 py-1 rounded-full ${ui.badgeBg}`}>
            <Text className={`text-xs font-bold ${ui.badgeText}`}>{ui.label}</Text>
          </View>
        )}
      </View>

      <View
        className={`w-44 h-44 rounded-full border-8 items-center justify-center my-2 ${
          isConnected && reading ? ui.ringBorder : 'border-slate-200'
        }`}
      >
        <Text className="text-[11px] font-bold tracking-wider text-[#64748B]">TILT ANGLE</Text>
        <Text className="text-4xl font-extrabold text-[#101D35] mt-1">
          {isConnected && reading ? `${reading.angle_deg.toFixed(1)}°` : '--°'}
        </Text>
        <Text className="text-xs text-[#64748B] mt-1">
          {isConnected
            ? reading
              ? 'From 0° baseline'
              : 'Waiting for window...'
            : 'Device offline'}
        </Text>
      </View>
    </View>
  );
}