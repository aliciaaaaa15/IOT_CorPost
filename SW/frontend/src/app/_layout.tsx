import '../../global.css';

import React from 'react';
import { Stack } from 'expo-router';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { BleProvider } from '../context/BleContext';

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <BleProvider>
        <Stack
          screenOptions={{
            headerShown: false,
            animation: 'slide_from_right',
            contentStyle: { backgroundColor: '#F4F7FD' },
          }}
        />
      </BleProvider>
    </SafeAreaProvider>
  );
}