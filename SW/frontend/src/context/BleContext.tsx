// src/context/BleContext.tsx
import React, { createContext, useCallback, useContext, useState } from 'react';
import { corpostBleService } from '@/services/ble/corpostBleService';
import {
  BleConnectionStatus,
  CorPostDeviceInfo,
  PostureReading,
} from '@/types/ble';

interface BleContextValue {
  status: BleConnectionStatus;
  deviceInfo: CorPostDeviceInfo | null;
  latestReading: PostureReading | null;
  error: string | null;
  checkExistingConnection: () => Promise<boolean>;
  connectDevice: () => Promise<boolean>;
  disconnectDevice: () => Promise<void>;
  recalibrate: () => Promise<void>;
  setIntervalSeconds: (seconds: number) => Promise<void>;
  setToleranceDegrees: (degrees: number) => Promise<void>;
  setVibrationEnabled: (enabled: boolean) => Promise<void>;
}

const BleContext = createContext<BleContextValue | null>(null);

export function BleProvider({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<BleConnectionStatus>('disconnected');
  const [deviceInfo, setDeviceInfo] = useState<CorPostDeviceInfo | null>(null);
  const [latestReading, setLatestReading] = useState<PostureReading | null>(null);
  const [error, setError] = useState<string | null>(null);

  const checkExistingConnection = useCallback(async (): Promise<boolean> => {
    if (status === 'connected' && deviceInfo) return true;

    const hasPermissions = await corpostBleService.requestPermissions();
    if (!hasPermissions) return false;

    const btOn = await corpostBleService.isBluetoothOn();
    if (!btOn) {
      setError('Activa el Bluetooth del móvil para continuar.');
      return false;
    }

    try {
      const existing = await corpostBleService.getAlreadyConnectedDevice();
      if (!existing) return false;

      setStatus('connecting');
      const info = await corpostBleService.connectAndSync(
        existing,
        (reading) => setLatestReading(reading),
        () => {
          setStatus('disconnected');
          setDeviceInfo(null);
        }
      );

      setDeviceInfo(info);
      setStatus('connected');
      return true;
    } catch {
      setStatus('disconnected');
      return false;
    }
  }, [status, deviceInfo]);

  const connectDevice = useCallback(async (): Promise<boolean> => {
    setError(null);
    const hasPermissions = await corpostBleService.requestPermissions();
    if (!hasPermissions) {
      setError('Permisos de Bluetooth denegados.');
      setStatus('error');
      return false;
    }

    try {
      setStatus('scanning');
      const foundDevice = await corpostBleService.scanForCorPost();

      setStatus('connecting');
      const info = await corpostBleService.connectAndSync(
        foundDevice,
        (reading) => setLatestReading(reading),
        () => {
          setStatus('disconnected');
          setDeviceInfo(null);
        }
      );

      setDeviceInfo(info);
      setStatus('connected');
      return true;
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Error de conexión BLE';
      setError(msg);
      setStatus('error');
      return false;
    }
  }, []);

  const disconnectDevice = useCallback(async () => {
    await corpostBleService.disconnect();
    setDeviceInfo(null);
    setStatus('disconnected');
  }, []);

  const recalibrate = useCallback(() => corpostBleService.recalibrate(), []);
  const setIntervalSeconds = useCallback((s: number) => corpostBleService.setInterval(s), []);
  const setToleranceDegrees = useCallback((d: number) => corpostBleService.setTolerance(d), []);
  const setVibrationEnabled = useCallback((on: boolean) => corpostBleService.setVibration(on), []);

  return (
    <BleContext.Provider
      value={{
        status,
        deviceInfo,
        latestReading,
        error,
        checkExistingConnection,
        connectDevice,
        disconnectDevice,
        recalibrate,
        setIntervalSeconds,
        setToleranceDegrees,
        setVibrationEnabled,
      }}
    >
      {children}
    </BleContext.Provider>
  );
}

export function useBle(): BleContextValue {
  const ctx = useContext(BleContext);
  if (!ctx) throw new Error('useBle debe usarse dentro de un BleProvider');
  return ctx;
}