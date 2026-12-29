import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { corpostBleService } from "@/services/ble/corpostBleService";
import {
  readingsService,
  toBatchPayload,
  HWCompletePayload,
} from "@/services/api/readingService";
import {
  BleConnectionStatus,
  CorPostDeviceInfo,
  PostureReading,
} from "@/types/ble";

const MAX_BATCH_READINGS = 20;
const FLUSH_THRESHOLD = 5;
const FLUSH_INTERVAL_MS = 10_000;

interface BleContextValue {
  status: BleConnectionStatus;
  deviceInfo: CorPostDeviceInfo | null;
  latestReading: PostureReading | null;
  error: string | null;
  checkExistingConnection: (autoScanFallback?: boolean) => Promise<boolean>;
  connectDevice: () => Promise<boolean>;
  disconnectDevice: () => Promise<void>;
  recalibrate: () => Promise<void>;
  setIntervalSeconds: (seconds: number) => Promise<void>;
  setToleranceDegrees: (degrees: number) => Promise<void>;
  setVibrationEnabled: (enabled: boolean) => Promise<void>;
}

const BleContext = createContext<BleContextValue | null>(null);

export function BleProvider({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<BleConnectionStatus>("disconnected");
  const [deviceInfo, setDeviceInfo] = useState<CorPostDeviceInfo | null>(null);
  const [latestReading, setLatestReading] = useState<PostureReading | null>(
    null,
  );
  const [error, setError] = useState<string | null>(null);

  const pendingReadingsRef = useRef<HWCompletePayload[]>([]);
  const isFlushingRef = useRef(false);
  const isCheckingRef = useRef(false);

  const flushReadings = useCallback(async () => {
    if (isFlushingRef.current || pendingReadingsRef.current.length === 0)
      return;

    isFlushingRef.current = true;
    const batch = pendingReadingsRef.current.splice(0, MAX_BATCH_READINGS);
    try {
      await readingsService.storeBatch(batch);
    } catch (err) {
      console.warn("[BLE] Error subiendo lecturas a /readings/batch:", err);
      // Reencolamos para no perderlas
      pendingReadingsRef.current.unshift(...batch);
    } finally {
      isFlushingRef.current = false;
    }
  }, []);

  useEffect(() => {
    const id = setInterval(() => {
      flushReadings();
    }, FLUSH_INTERVAL_MS);
    return () => clearInterval(id);
  }, [flushReadings]);

  const handleReading = useCallback(
    (reading: PostureReading) => {
      setLatestReading(reading);
      setStatus((prev) => (prev === "connected" ? prev : "connected"));
      pendingReadingsRef.current.push(toBatchPayload(reading));
      if (pendingReadingsRef.current.length >= FLUSH_THRESHOLD) {
        flushReadings();
      }
    },
    [flushReadings],
  );

  const connectDevice = useCallback(async (): Promise<boolean> => {
    setError(null);
    const hasPermissions = await corpostBleService.requestPermissions();
    if (!hasPermissions) {
      setError("Permisos de Bluetooth denegados.");
      setStatus("error");
      return false;
    }

    try {
      setStatus("scanning");
      const foundDevice = await corpostBleService.scanForCorPost();

      setStatus("connecting");
      const info = await corpostBleService.connectAndSync(
        foundDevice,
        handleReading,
        () => {
          flushReadings();
          setStatus("disconnected");
          setDeviceInfo(null);
        },
      );

      setDeviceInfo(info);
      setStatus("connected");
      return true;
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Error de conexión BLE";
      console.warn('[BLE] connectDevice error:', e);
      setError(msg);
      setStatus("error");
      return false;
    }
  }, [handleReading, flushReadings]);

  const checkExistingConnection = useCallback(
    async (autoScanFallback = false): Promise<boolean> => {
      if (isCheckingRef.current) return false;
      isCheckingRef.current = true;
      try {
        console.log(
          "[BLE] check -> status:",
          status,
          "hasActive:",
          corpostBleService.hasActiveConnection(),
        );
        if (status === "connected" && deviceInfo) return true;

        if (corpostBleService.hasActiveConnection()) {
          const active = corpostBleService.getActiveDeviceInfo();
          if (active) {
            setDeviceInfo((prev) => prev ?? active);
            setStatus("connected");
            return true;
          }
        }

        const hasPermissions = await corpostBleService.requestPermissions();
        if (!hasPermissions) return false;

        const btOn = await corpostBleService.isBluetoothOn();
        if (!btOn) {
          setError("Activa el Bluetooth del móvil para continuar.");
          return false;
        }

        try {
          const existing = await corpostBleService.getAlreadyConnectedDevice();
          if (!existing) {
            if (autoScanFallback) {
              return await connectDevice();
            }
            return false;
          }

          setStatus("connecting");
          const info = await corpostBleService.connectAndSync(
            existing,
            handleReading,
            () => {
              flushReadings();
              setStatus("disconnected");
              setDeviceInfo(null);
            },
          );

          setDeviceInfo(info);
          setStatus("connected");
          return true;
        } catch (err) {
          console.warn("[BLE] Error en checkExistingConnection:", err);
          setStatus("disconnected");
          return false;
        }
      } finally {
        isCheckingRef.current = false;
      }
    },
    [status, deviceInfo, connectDevice, handleReading, flushReadings],
  );

  useEffect(() => {
    if (corpostBleService.hasActiveConnection()) {
      const active = corpostBleService.getActiveDeviceInfo();
      if (active) {
        setDeviceInfo((prev) => prev ?? active);
        setStatus("connected");
        return;
      }
    }
    checkExistingConnection(false);
  }, []);

  const disconnectDevice = useCallback(async () => {
    await flushReadings();
    await corpostBleService.disconnect();
    setDeviceInfo(null);
    setStatus("disconnected");
  }, [flushReadings]);

  const recalibrate = useCallback(() => corpostBleService.recalibrate(), []);
  const setIntervalSeconds = useCallback(
    (s: number) => corpostBleService.setInterval(s),
    [],
  );
  const setToleranceDegrees = useCallback(
    (d: number) => corpostBleService.setTolerance(d),
    [],
  );
  const setVibrationEnabled = useCallback(
    (on: boolean) => corpostBleService.setVibration(on),
    [],
  );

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
  if (!ctx) throw new Error("useBle debe usarse dentro de un BleProvider");
  return ctx;
}
