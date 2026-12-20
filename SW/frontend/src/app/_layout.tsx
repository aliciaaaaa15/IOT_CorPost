import '../../global.css';

import React, { useEffect } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { Stack, useRouter, useSegments } from 'expo-router';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AuthProvider, useAuth } from '../context/AuthContext';
import { BleProvider } from '../context/BleContext';

function RootNavigator() {
  const { isAuthenticated, isLoading, requiresPlanSelection } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    // Wait until SecureStore session restoration finishes before guarding routes
    if (isLoading) return;

    const currentRoute = segments[0];
    const isPublicRoute =
      currentRoute === undefined || currentRoute === 'index' || currentRoute === 'auth';
    const isOnboardingRoute = currentRoute === 'select-plan' || currentRoute === 'setup-ble';

    if (!isAuthenticated && !isPublicRoute) {
      if (currentRoute !== 'auth') {
        router.replace('/auth');
      }
      return;
    }

    if (isAuthenticated && requiresPlanSelection && !isOnboardingRoute) {
      if (currentRoute !== 'select-plan') {
        router.replace('/select-plan');
      }
      return;
    }

    if (isAuthenticated && !requiresPlanSelection && currentRoute === 'auth') {
      router.replace('/(tabs)/dashboard');
    }
  }, [isAuthenticated, isLoading, requiresPlanSelection, segments, router]);

  // Block navigation and screens until session check finishes
  if (isLoading) {
    return (
      <View className="flex-1 items-center justify-center bg-[#F4F7FD]">
        <ActivityIndicator size="large" color="#1D4ED8" />
      </View>
    );
  }

  return (
    <BleProvider>
      <Stack
        screenOptions={{
          headerShown: false,
          animation: 'slide_from_right',
          contentStyle: { backgroundColor: '#F4F7FD' },
        }}
      />
    </BleProvider>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <RootNavigator />
      </AuthProvider>
    </SafeAreaProvider>
  );
}