import '../../global.css';

import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AccountGate } from '@/components/ui/AccountGate';
import { UserProfileProvider } from '@/context/UserProfileContext';
import { AuthProvider, useAuth } from '../context/AuthContext';
import { BleProvider } from '../context/BleContext';

function RootNavigator() {
  const { isAuthenticated, isLoading, isNewAccount } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (isLoading) return;

    const currentRoute = segments[0];
    const isPublicRoute =
      currentRoute === undefined ||
      currentRoute === 'index' ||
      currentRoute === 'auth' ||
      currentRoute === 'forgot-password';

    if (!isAuthenticated && !isPublicRoute) {
      router.replace('/auth');
      return;
    }

    // With a session, the welcome and auth screens are skipped
    if (isAuthenticated && isPublicRoute) {
      router.replace(isNewAccount ? '/select-plan' : '/(tabs)/dashboard');
    }
  }, [isAuthenticated, isLoading, isNewAccount, segments, router]);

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
      <AccountGate />
    </BleProvider>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      {/* The app is light, so the clock and battery icons must be dark */}
      <StatusBar style="dark" />
      <AuthProvider>
        <UserProfileProvider>
          <RootNavigator />
        </UserProfileProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}