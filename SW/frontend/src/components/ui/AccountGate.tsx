import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useAuth } from '@/context/AuthContext';
import { useBle } from '@/context/BleContext';
import { useUserProfile } from '@/context/UserProfileContext';
import { ProfileStatus } from '@/components/ui/ProfileStatus';

// Covers the whole app, tab bar included, while there is a session but no user profile.
// It is drawn over the navigator instead of replacing it, so the router stays mounted.
export function AccountGate() {
  const { isAuthenticated, logout } = useAuth();
  const { user, loadFailed, reload } = useUserProfile();
  const { disconnectDevice } = useBle();

  if (!isAuthenticated || user) return null;

  const handleLogout = async () => {
    await disconnectDevice();
    await logout();
  };

  return (
    <View style={StyleSheet.absoluteFill}>
      <ProfileStatus failed={loadFailed} onRetry={reload} onLogout={handleLogout} />
    </View>
  );
}
