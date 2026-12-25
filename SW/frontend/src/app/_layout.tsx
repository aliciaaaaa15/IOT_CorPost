import '../../global.css';

import React from 'react';
import { Stack } from 'expo-router';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { BleProvider } from '../context/BleContext';
import { UserProfileProvider } from '@/context/UserProfileContext';

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <UserProfileProvider>
      <BleProvider>
        <Stack
          screenOptions={{
            headerShown: false,
            animation: 'slide_from_right',
            contentStyle: { backgroundColor: '#F4F7FD' },
          }}
        />
      </BleProvider>
      </UserProfileProvider>
    </SafeAreaProvider>
  );
}