// src/components/history/PeriodSelector.tsx
import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { HistoryPeriod } from '@/types/history';

const OPTIONS: { id: HistoryPeriod; label: string }[] = [
  { id: 'day', label: 'Day' },
  { id: 'week', label: 'Week' },
  { id: 'month', label: 'Month' },
];

interface PeriodSelectorProps {
  selected: HistoryPeriod;
  onSelect: (period: HistoryPeriod) => void;
}

export function PeriodSelector({ selected, onSelect }: PeriodSelectorProps) {
  return (
    <View className="flex-row bg-[#E4EBF8] rounded-xl p-1 mb-4">
      {OPTIONS.map((opt) => {
        const active = selected === opt.id;
        return (
          <Pressable
            key={opt.id}
            onPress={() => onSelect(opt.id)}
            className={`flex-1 py-2 rounded-lg items-center ${
              active ? 'bg-white shadow-sm' : ''
            }`}
          >
            <Text
              className={`text-xs ${
                active ? 'font-bold text-[#173B82]' : 'font-medium text-[#64748B]'
              }`}
            >
              {opt.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}