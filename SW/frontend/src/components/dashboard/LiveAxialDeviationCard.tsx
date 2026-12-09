// src/components/dashboard/LiveAxialDeviationCard.tsx
import React from 'react';
import { Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface LiveAxialDeviationCardProps {
  markerPercent: number;
  badgeText: string;
  statusMessage: string;
  isOptimal: boolean;
}

export function LiveAxialDeviationCard({
  markerPercent,
  badgeText,
  statusMessage,
  isOptimal,
}: LiveAxialDeviationCardProps) {
  return (
    <View className="bg-white rounded-2xl p-5 mt-4 border border-[#E2E8F0] shadow-sm">
      <View className="flex-row items-center justify-between mb-4">
        <View>
          <Text className="text-[10px] font-bold tracking-wider text-[#64748B]">
            REAL-TIME TELEMETRY
          </Text>
          <Text className="text-base font-extrabold text-[#101D35]">Live Axial Deviation</Text>
        </View>
        <View className={`px-3 py-1 rounded-full ${isOptimal ? 'bg-emerald-50' : 'bg-amber-50'}`}>
          <Text
            className={`text-xs font-bold ${isOptimal ? 'text-emerald-700' : 'text-amber-700'}`}
          >
            {badgeText}
          </Text>
        </View>
      </View>

      {/* Etiquetas de rango */}
      <View className="flex-row justify-between mb-1.5">
        <Text className="text-[10px] text-[#64748B]">-20° Post</Text>
        <Text className="text-[10px] font-bold text-[#101D35]">0.0° Neutral</Text>
        <Text className="text-[10px] text-[#64748B]">+20° Ant</Text>
      </View>

      {/* Barra de zonas */}
      <View className="h-8 rounded-lg flex-row overflow-hidden relative bg-slate-100">
        <View className="flex-1 bg-rose-100/80 items-center justify-center">
          <Text className="text-[10px] font-semibold text-rose-700">Alert</Text>
        </View>
        <View className="flex-[2] bg-emerald-100/80 items-center justify-center border-x border-white">
          <Text className="text-[10px] font-semibold text-emerald-800">±10° Safe Zone</Text>
        </View>
        <View className="flex-1 bg-rose-100/80 items-center justify-center">
          <Text className="text-[10px] font-semibold text-rose-700">Alert</Text>
        </View>

        {/* Indicador dinámico */}
        <View
          style={{ left: `${markerPercent}%` }}
          className="absolute top-1 bottom-1 w-1 -ml-0.5 bg-[#059669] rounded-full"
        />
      </View>

      {/* Mensaje de estado */}
      <View className="mt-4 bg-[#F8FAFC] rounded-xl p-3 flex-row items-center border border-[#E2E8F0]">
        <Ionicons
          name={isOptimal ? 'checkmark-circle-outline' : 'alert-circle-outline'}
          size={18}
          color={isOptimal ? '#059669' : '#D97706'}
        />
        <Text className="text-xs font-semibold text-[#101D35] ml-2">{statusMessage}</Text>
      </View>

      <View className="flex-row justify-between items-center mt-3">
        <Text className="text-[10px] text-[#64748B]">• BLE Stream 25Hz • Encrypted</Text>
        <Text className="text-[10px] font-semibold text-[#64748B]">CRC-16 Verified</Text>
      </View>
    </View>
  );
}