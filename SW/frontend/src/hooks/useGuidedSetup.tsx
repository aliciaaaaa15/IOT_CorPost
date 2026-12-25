// src/hooks/useGuidedSetup.ts
import { useEffect, useState } from 'react';
import { Alert } from 'react-native';
import { useBle } from '@/context/BleContext';
import { useUserProfile } from '@/context/UserProfileContext';

export type SetupStep = 1 | 2 | 3;

export function useGuidedSetup() {
  const {
    status,
    deviceInfo,
    latestReading,
    error,
    checkExistingConnection,
    connectDevice,
    recalibrate,
  } = useBle();

  const [step, setStep] = useState<SetupStep>(1);
  const [isCheckingInitial, setIsCheckingInitial] = useState(true);
  const [isCalibrating, setIsCalibrating] = useState(false);
  const [isCalibrated, setIsCalibrated] = useState(false);

  const isConnected = status === 'connected';
  const { user, linkDevice } = useUserProfile();
  const linkedId = user?.device_id;

  // Save the clip in the account as soon as it is connected
  useEffect(() => {
    if (!isConnected || !deviceInfo || linkedId === undefined) return;

    if (!deviceInfo.deviceId) {
      Alert.alert('Device not linked', 'Could not read the device ID. Update the clip firmware.');
      return;
    }
    if (deviceInfo.deviceId === linkedId) return;

    linkDevice(deviceInfo.deviceId).catch((e) => {
      Alert.alert('Device not linked', e instanceof Error ? e.message : 'Please try again.');
    });
  }, [isConnected, deviceInfo, linkedId]);

  // Al entrar, detecta si el dispositivo ya está conectado/vinculado
  useEffect(() => {
    let mounted = true;
    (async () => {
      const found = await checkExistingConnection();
      if (mounted) {
        if (found) setStep(2); // Salta a colocación anatómica
        setIsCheckingInitial(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [checkExistingConnection]);

  const handleConnect = async () => {
    const ok = await connectDevice();
    if (ok) setStep(2);
  };

  const handleConfirmPlacement = () => {
    setStep(3);
  };

  const handleCalibrate = async () => {
    if (!isConnected) return;
    setIsCalibrating(true);
    try {
      await recalibrate();
      setIsCalibrated(true);
    } finally {
      setIsCalibrating(false);
    }
  };

  return {
    step,
    isCheckingInitial,
    isConnected,
    status,
    deviceInfo,
    latestReading,
    error,
    isCalibrating,
    isCalibrated,
    handleConnect,
    handleConfirmPlacement,
    handleCalibrate,
  };
}