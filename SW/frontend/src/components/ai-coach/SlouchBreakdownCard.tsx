// src/components/ai-coach/SlouchBreakdownCard.tsx
import React from 'react';
import { Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface SlouchBreakdownCardProps {
  totalAlerts: number;
  lumbarPct: number;
  cervicalPct: number;
  peakClusterText: string;
}

export function SlouchBreakdownCard({
  totalAlerts,
  lumbarPct,
  cervicalPct,
  peakClusterText,
}: SlouchBreakdownCardProps) {
  return (
    <View className="bg-white rounded-2xl p-4 mb-4 border border-[#E2E8F0] shadow-sm">
      <View className="flex-row items-center justify-between mb-2">
        <View className="flex-row items-center flex-1">
          <Ionicons name="pie-chart-outline" size={18} color="#173B82" />
          <Text className="text-sm font-extrabold text-[#101D35] ml-2">
            Slouch Breakdown &{'\n'}Correlation
          </Text>
        </View>
        <Text className="text-[11px] font-semibold text-[#64748B] text-right">
          {totalAlerts} total{'\n'}alerts
        </Text>
      </View>

      <Text className="text-[11px] text-[#64748B] mb-3">
        Distribution of spinal deviations captured by the CorPost thoracic sensor module.
      </Text>

      {/* Barra proporcional */}
      <View className="h-2.5 rounded-full flex-row overflow-hidden mb-4 bg-slate-100">
        <View style={{ width: `${lumbarPct}%` }} className="bg-[#173B82] h-full" />
        <View style={{ width: `${cervicalPct}%` }} className="bg-[#3B82F6] h-full" />
      </View>

      {/* Filas */}
      <View className="gap-2.5 mb-3">
        <View className="flex-row items-center justify-between bg-[#F8FAFC] p-3 rounded-xl border border-[#E2E8F0]">
          <View className="flex-row items-center flex-1">
            <View className="w-2.5 h-2.5 rounded-full bg-[#173B82] mr-2.5" />
            <View>
              <Text className="text-xs font-bold text-[#101D35]">Lumbar Slouch</Text>
              <Text className="text-[10px] text-[#64748B]">Pelvic tilt & lower spinal curvature</Text>
            </View>
          </View>
          <View className="items-end">
            <Text className="text-sm font-extrabold text-[#173B82]">{lumbarPct}%</Text>
            <Text className="text-[10px] text-[#64748B]">of alerts</Text>
          </View>
        </View>

        <View className="flex-row items-center justify-between bg-[#F8FAFC] p-3 rounded-xl border border-[#E2E8F0]">
          <View className="flex-row items-center flex-1">
            <View className="w-2.5 h-2.5 rounded-full bg-[#3B82F6] mr-2.5" />
            <View>
              <Text className="text-xs font-bold text-[#101D35]">Forward Cervical Head Tilt</Text>
              <Text className="text-[10px] text-[#64748B]">Neck projection during laptop usage</Text>
            </View>
          </View>
          <View className="items-end">
            <Text className="text-sm font-extrabold text-[#2563EB]">{cervicalPct}%</Text>
            <Text className="text-[10px] text-[#64748B]">of alerts</Text>
          </View>
        </View>
      </View>

      <View className="bg-[#EEF3FF] rounded-xl p-3 flex-row items-start">
        <Ionicons name="bulb-outline" size={15} color="#2563EB" style={{ marginTop: 1 }} />
        <Text className="text-[11px] text-[#334155] ml-2 flex-1 leading-4">{peakClusterText}</Text>
      </View>
    </View>
  );
}