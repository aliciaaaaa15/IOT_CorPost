// src/hooks/useSystemNotifications.ts
import { useState } from 'react';
import { Alert } from 'react-native';
import { useBle } from '@/context/BleContext';

export function useSystemNotifications() {
  const {
    status,
    latestReading,
    connectDevice,
    recalibrate,
    setIntervalSeconds,
  } = useBle();

  const [dismissedBattery, setDismissedBattery] = useState(false);
  const [dismissedShift, setDismissedShift] = useState(false);
  const [isReconnecting, setIsReconnecting] = useState(false);
  const [isCalibrating, setIsCalibrating] = useState(false);

  const isConnected = status === 'connected';
  const batteryPct = latestReading?.batt_pct ?? 9; // Mock 9% when the PoC runs on USB (null)
  const shiftDelta = latestReading ? latestReading.angle_deg : 14.2;

  const activeAlertsCount =
    (dismissedBattery ? 0 : 1) +
    (isConnected ? 0 : 1) +
    (dismissedShift ? 0 : 1);

  const handleEnablePowerSaver = async () => {
    if (!isConnected) {
      Alert.alert('Power Saver', 'Power Saver (5 min) will apply once the clip reconnects.');
      setDismissedBattery(true);
      return;
    }
    try {
      await setIntervalSeconds(300);
      Alert.alert('Power Saver Enabled', 'Sampling interval set to 5 min (Battery Saver).');
      setDismissedBattery(true);
    } catch {
      Alert.alert('BLE Error', 'Could not update sampling interval.');
    }
  };

  const handleForceReconnect = async () => {
    setIsReconnecting(true);
    try {
      await connectDevice();
    } finally {
      setIsReconnecting(false);
    }
  };

  const handleQuickCalibrate = async () => {
    if (!isConnected) {
      Alert.alert('Device Offline', 'Reconnect your clip before calibrating.');
      return;
    }
    setIsCalibrating(true);
    try {
      await recalibrate();
      Alert.alert('Calibrated', 'New 0° reference posture saved.');
      setDismissedShift(true);
    } catch {
      Alert.alert('BLE Error', 'Could not send calibration command.');
    } finally {
      setIsCalibrating(false);
    }
  };

  return {
    isConnected,
    batteryPct,
    shiftDelta,
    activeAlertsCount,
    showBatteryAlert: !dismissedBattery,
    showDisconnectedAlert: !isConnected,
    showShiftAlert: !dismissedShift,
    isReconnecting,
    isCalibrating,
    dismissBatteryAlert: () => setDismissedBattery(true),
    dismissShiftAlert: () => setDismissedShift(true),
    handleEnablePowerSaver,
    handleForceReconnect,
    handleQuickCalibrate,
  };
}