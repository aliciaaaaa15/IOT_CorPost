import React from 'react';
import { ActivityIndicator, Pressable, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

// Full screen shown while the user profile is loading, or if it could not be loaded
export function ProfileStatus({
  failed,
  onRetry,
  onLogout,
}: {
  failed: boolean;
  onRetry: () => void;
  onLogout?: () => void;
}) {
  return (
    <SafeAreaView className="flex-1 bg-white items-center justify-center px-8">
      {failed ? (
        <>
          <Text className="text-sm text-[#64748B] text-center mb-5">
            Could not load your account. Check your connection.
          </Text>
          <Pressable onPress={onRetry} className="bg-[#0754D8] rounded-xl px-8 py-3">
            <Text className="text-white font-bold text-sm">Retry</Text>
          </Pressable>
          {onLogout && (
            <Pressable onPress={onLogout} className="mt-4 px-8 py-3 active:opacity-80">
              <Text className="text-[#DC2626] font-bold text-sm">Log Out</Text>
            </Pressable>
          )}
        </>
      ) : (
        <ActivityIndicator size="large" color="#1D4ED8" />
      )}
    </SafeAreaView>
  );
}
