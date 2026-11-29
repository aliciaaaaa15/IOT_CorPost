// src/components/ui/FormInput.tsx
import React from 'react';
import { TextInput, TextInputProps, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface FormInputProps extends TextInputProps {
  icon: keyof typeof Ionicons.glyphMap;
  rightElement?: React.ReactNode;
}

export function FormInput({ icon, rightElement, ...props }: FormInputProps) {
  return (
    <View className="flex-row items-center bg-[#F7F9FE] border border-[#E2E8F0] rounded-xl px-3">
      <Ionicons name={icon} size={18} color="#64748B" />
      <TextInput
        className="flex-1 px-3 py-3 text-[#173B82] text-sm"
        placeholderTextColor="#94A3B8"
        {...props}
      />
      {rightElement}
    </View>
  );
}