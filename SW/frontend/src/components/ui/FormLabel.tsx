import React from 'react';
import { Text, View } from 'react-native';

interface FormLabelProps {
  label: string;
  hint?: string;
}

export function FormLabel({ label, hint }: FormLabelProps) {
  return (
    <View className="flex-row justify-between items-center mb-1.5 mt-2">
      <Text className="text-[#173B82] text-[11px] font-medium">{label}</Text>
      <Text className="text-[#64748B] text-[9px]">{hint}</Text>
    </View>
  );
}