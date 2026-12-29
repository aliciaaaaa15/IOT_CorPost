// src/components/history/HourlyBreakdownCard.tsx
import React from 'react';
import { ScrollView, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { HistoryPeriod, HourlyBarData } from '@/types/history';

interface HourlyBreakdownCardProps {
  title: string;
  totalReadings: number;
  bars: HourlyBarData[];
  period: HistoryPeriod;
  message: string | null; // shown instead of the chart
}

export function HourlyBreakdownCard({
  title,
  totalReadings,
  bars,
  period,
  message,
}: HourlyBreakdownCardProps) {
  const renderBar = (bar: HourlyBarData) => {
    const barWidth = period === 'day' ? 'w-4' : period === 'week' ? 'w-7' : 'w-9';
    const colClass = period === 'day' ? 'items-center w-8 mx-0.5' : 'items-center flex-1';

    return (
      <View key={bar.label} className={colClass}>
        <View className={`${barWidth} h-32 rounded-t-md overflow-hidden justify-end`}>
          <View style={{ height: `${bar.walkingPct}%` }} className="w-full bg-[#CBD5E1]" />
          <View style={{ height: `${bar.slouchPct}%` }} className="w-full bg-[#B91C1C]" />
          <View style={{ height: `${bar.goodPct}%` }} className="w-full bg-[#0754D8]" />
        </View>
        <Text
          numberOfLines={period === 'month' ? 2 : 1}
          adjustsFontSizeToFit
          className={`text-[10px] mt-1.5 text-center leading-3 ${
            bar.isHighlight ? 'font-bold text-[#B91C1C]' : 'text-[#64748B]'
          }`}
        >
          {bar.label}
        </Text>
      </View>
    );
  };

  return (
    <View className="bg-white rounded-2xl p-4 mb-4 border border-[#E2E8F0] shadow-sm">
      <View className="flex-row items-center justify-between mb-3">
        <Text className="text-sm font-extrabold text-[#101D35]">{title}</Text>
        <Text className="text-[11px] font-medium text-[#64748B]">{totalReadings} readings</Text>
      </View>

      {/* Legend */}
      <View className="flex-row flex-wrap gap-2 mb-3">
        <LegendPill color="bg-[#0754D8]" label="Good Posture (<10°)" />
        <LegendPill color="bg-[#B91C1C]" label="Slouching (>10°)" />
        <LegendPill color="bg-[#CBD5E1]" label="Walking / Movement" />
      </View>

      {/* Movement notice */}
      <View className="bg-[#EEF3FF] rounded-xl p-3 mb-5 flex-row items-start">
        <Ionicons name="information-circle-outline" size={16} color="#2563EB" />
        <Text className="text-[11px] text-[#475569] ml-2 flex-1 leading-4">
          Walking pauses tracking so steps are not penalized.
        </Text>
      </View>

      {/* Stacked bars */}
      {message ? (
        <Text className="text-xs text-[#64748B] text-center py-10">{message}</Text>
      ) : period === 'day' ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View className="flex-row items-end h-40 px-1">{bars.map(renderBar)}</View>
        </ScrollView>
      ) : (
        <View className="flex-row items-end justify-between w-full h-44 px-1">
          {bars.map(renderBar)}
        </View>
      )}
    </View>
  );
}

function LegendPill({ color, label }: { color: string; label: string }) {
  return (
    <View className="flex-row items-center bg-[#F8FAFC] border border-[#E2E8F0] px-2.5 py-1 rounded-full">
      <View className={`w-2 h-2 rounded-full mr-1.5 ${color}`} />
      <Text className="text-[10px] font-semibold text-[#334155]">{label}</Text>
    </View>
  );
}