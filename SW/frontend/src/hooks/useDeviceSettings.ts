// src/hooks/useDeviceSettings.ts
import { useState } from 'react';
import { Alert } from 'react-native';
import { useBle } from '@/context/BleContext';

export function useDeviceSettings() {
  const {
    status,
    deviceInfo,
    latestReading,
    setIntervalSeconds,
    setToleranceDegrees,
    recalibrate,
    disconnectDevice,
  } = useBle();

  const [intervalSec, setIntervalSec] = useState<number>(180);
  const [toleranceDeg, setToleranceDeg] = useState<number>(10);
  const [allowAnonymousAi, setAllowAnonymousAi] = useState<boolean>(true);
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
      // El firmware actual dispara un pulso de confirmación al recalibrar (0x03)
      await recalibrate();
      Alert.alert('Haptic Sent', 'Confirmation pulse sent to your CorPost clip.');
    } catch {
      Alert.alert('BLE Error', 'Could not send haptic test.');
    }
  };

  const handleUnpair = () => {
    Alert.alert(
      'Unpair Device',
      'Disconnect your CorPost clip? To pair a different phone, press Button 2 on the hardware.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Unpair', style: 'destructive', onPress: () => disconnectDevice() },
      ]
    );
  };

  const handleDeleteAccount = () => {
    Alert.alert(
      'Irreversible Action',
      'This will permanently wipe all clinical telemetry, profile metrics, and synced clips.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete Account',
          style: 'destructive',
          onPress: () => Alert.alert('Requested', 'Account deletion flow will connect to backend.'),
        },
      ]
    );
  };

  return {
    isConnected,
    deviceInfo,
    latestReading,
    intervalSec,
    toleranceDeg,
    allowAnonymousAi,
    isUpdatingBle,
    setAllowAnonymousAi,
    handleSelectInterval,
    handleSelectTolerance,
    handleTestBuzz,
    handleUnpair,
    handleDeleteAccount,
  };
}