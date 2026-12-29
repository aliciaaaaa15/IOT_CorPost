import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { corpostBleService } from "@/services/ble/corpostBleService";
import { ApiError } from "@/services/api/apiClient";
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
const MAX_PENDING_READINGS = 1000; // oldest readings are dropped beyond this
// Invalid data or no linked device: sending the same batch again cannot succeed
const PERMANENT_ERROR_STATUSES = [400, 409, 422];

// Removes the oldest readings so the queue cannot grow without limit
function trimQueue(queue: HWCompletePayload[]) {
  queue.splice(0, Math.max(0, queue.length - MAX_PENDING_READINGS));
}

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
      const { rejected } = await readingsService.storeBatch(batch);
      if (rejected.length > 0) {
        // Count per error code, e.g. { READING_ANGLE_OUT_OF_RANGE: 2 }
        const byCode: Record<string, number> = {};
        for (const { code } of rejected) byCode[code] = (byCode[code] ?? 0) + 1;
        console.warn(`[BLE] ${rejected.length} lecturas rechazadas por el backend:`, byCode);
      }
    } catch (err) {
      console.warn("[BLE] Error subiendo lecturas a /readings/batch:", err);
      // Network, session and server errors are temporary: requeue the batch
      if (!(err instanceof ApiError && PERMANENT_ERROR_STATUSES.includes(err.status))) {
        pendingReadingsRef.current.unshift(...batch);
        trimQueue(pendingReadingsRef.current);
      }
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
      trimQueue(pendingReadingsRef.current);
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
