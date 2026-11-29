// src/hooks/useGuidedSetup.ts
import { useEffect, useState } from 'react';
import { useBle } from '@/context/BleContext';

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