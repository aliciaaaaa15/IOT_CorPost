// src/hooks/useDeviceSettings.ts
import { useBle } from '@/context/BleContext';
import { useUserProfile } from '@/context/UserProfileContext';
import { useState } from 'react';
import { Alert } from 'react-native';

export function useDeviceSettings() {
  const {
    status,
    deviceInfo,
    latestReading,
    setIntervalSeconds,
    setToleranceDegrees,
    recalibrate,
    disconnectDevice,
    discardPendingReadings,
  } = useBle();
  const { user, unlinkDevice } = useUserProfile();

  const [intervalSec, setIntervalSec] = useState<number>(180);
  const [toleranceDeg, setToleranceDeg] = useState<number>(10);
  const [isUpdatingBle, setIsUpdatingBle] = useState<boolean>(false);

  const isConnected = status === 'connected';

  const handleSelectInterval = async (seconds: number) => {
    setIntervalSec(seconds);
    if (!isConnected) return;

    setIsUpdatingBle(true);
    try {
      await setIntervalSeconds(seconds);
    } catch {
      Alert.alert('BLE Error', 'Could not update sampling interval on device.');
    } finally {
      setIsUpdatingBle(false);
    }
  };

  const handleSelectTolerance = async (degrees: number) => {
    setToleranceDeg(degrees);
    if (!isConnected) return;

    setIsUpdatingBle(true);
    try {
      await setToleranceDegrees(degrees);
    } catch {
      Alert.alert('BLE Error', 'Could not update tolerance margin on device.');
    } finally {
      setIsUpdatingBle(false);
    }
  };

  const handleTestBuzz = async () => {
    if (!isConnected) {
      Alert.alert('Device Offline', 'Connect your CorPost clip to test haptic feedback.');
      return;
    }
    try {
      // The current firmware fires a confirmation pulse when recalibrating (0x03)
      await recalibrate();
      Alert.alert('Haptic Sent', 'Confirmation pulse sent to your CorPost clip.');
    } catch {
      Alert.alert('BLE Error', 'Could not send haptic test.');
    }
  };

  const handleUnpair = () => {
    Alert.alert(
      'Unpair Device',
      'Remove this CorPost clip from your account? The readings stored for this clip will be deleted.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Unpair',
          style: 'destructive',
          onPress: async () => {
            try {
              // Before disconnecting, which would upload them
              await discardPendingReadings();
              await disconnectDevice();
              await unlinkDevice();
            } catch (error) {
              Alert.alert(
                'Device not unpaired',
                error instanceof Error ? error.message : 'Please try again.'
              );
            }
          },
        },
      ]
    );
  };

  return {
    isConnected,
    linkedDeviceId: user?.device_id ?? null,
    deviceInfo,
    latestReading,
    intervalSec,
    toleranceDeg,
    isUpdatingBle,
    handleSelectInterval,
    handleSelectTolerance,
    handleTestBuzz,
    handleUnpair,
  };
}