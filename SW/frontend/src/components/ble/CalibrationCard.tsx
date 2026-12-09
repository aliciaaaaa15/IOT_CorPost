import React from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { PostureReading } from '@/types/ble';

interface CalibrationCardProps {
  reading: PostureReading | null;
  disabled: boolean;
  isCalibrating: boolean;
  isCalibrated: boolean;
  onCalibrate: () => void;
}

export function CalibrationCard({
  reading,
  disabled,
  isCalibrating,
  isCalibrated,
  onCalibrate,
}: CalibrationCardProps) {
  const angleText = reading ? `${reading.angle_deg.toFixed(1)}°` : '0.0°';
  const pitchText = reading
    ? `${reading.pitch_deg >= 0 ? '+' : ''}${reading.pitch_deg.toFixed(1)}°`
    : '+0.0°';
  const rollText = reading
    ? `${reading.roll_deg >= 0 ? '+' : ''}${reading.roll_deg.toFixed(1)}°`
    : '0.0°';

  return (
    <View className="bg-white rounded-2xl p-4 mb-6 border border-[#E5EAF3] shadow-sm">
      <View className="flex-row items-center justify-between mb-1">
        <Text className="text-base font-bold text-[#101D35]">Zero-Degree Calibration</Text>
        <View
          className={`px-2.5 py-0.5 rounded-full ${
            reading?.status === 'OK' ? 'bg-emerald-50' : 'bg-slate-100'
          }`}
        >
          <Text
            className={`text-[10px] font-bold ${
              reading?.status === 'OK' ? 'text-emerald-600' : 'text-[#64748B]'
            }`}
          >
            • {reading?.status === 'OK' ? 'ALIGNED' : 'WAITING'}
          </Text>
        </View>
      </View>

      <Text className="text-xs text-[#64748B] mb-5">
        Sit or stand tall in your ideal natural posture. Keep shoulders relaxed and gaze forward.
      </Text>

      <View className="items-center justify-center my-2">
        <View className="w-40 h-40 rounded-full bg-emerald-50/70 border-4 border-emerald-100 items-center justify-center">
          <Text className="text-[10px] font-bold tracking-widest text-[#64748B]">OFFSET</Text>
          <Text className="text-4xl font-extrabold text-[#101D35]">{angleText}</Text>
          <Text className="text-[10px] font-bold text-emerald-600 mt-1">OPTIMAL AXIS</Text>
        </View>
      </View>

      <View className="flex-row gap-3 my-4">
        <View className="flex-1 bg-[#F7F9FE] rounded-xl p-3 items-center border border-[#E5EAF3]">
          <Text className="text-xs text-[#64748B]">Sagittal Pitch</Text>
          <Text className="text-base font-bold text-[#101D35] mt-0.5">{pitchText}</Text>
        </View>
        <View className="flex-1 bg-[#F7F9FE] rounded-xl p-3 items-center border border-[#E5EAF3]">
          <Text className="text-xs text-[#64748B]">Axial Roll</Text>
          <Text className="text-base font-bold text-[#101D35] mt-0.5">{rollText}</Text>
        </View>
      </View>

      <Pressable
        onPress={onCalibrate}
        disabled={disabled || isCalibrating}
        className={`py-3.5 rounded-xl flex-row items-center justify-center ${
          disabled ? 'bg-[#CBD5E1]' : 'bg-[#0B2A6B] active:opacity-80'
        }`}
      >
        {isCalibrating ? (
          <ActivityIndicator size="small" color="#FFFFFF" />
        ) : (
          <>
            <Ionicons name="locate-outline" size={18} color="#FFFFFF" />
            <Text className="text-white font-bold text-sm ml-2">
              {isCalibrated ? 'Reference Posture Saved ✓' : 'Set Reference Posture'}
            </Text>
          </>
        )}
      </Pressable>

      <Text className="text-[11px] text-[#64748B] text-center mt-2">
        Device will vibrate to confirm baseline reference.
      </Text>
    </View>
  );
}