// src/types/ble.ts
export type PostureStatus = 'OK' | 'BAD' | 'INVALID';

export type BleConnectionStatus =
  | 'disconnected'
  | 'scanning'
  | 'connecting'
  | 'syncing'
  | 'connected'
  | 'error';

export interface PostureReading {
  acc_mg: [number, number, number];
  gyr_dps: [number, number, number];
  angle_deg: number;
  pitch_deg: number;
  roll_deg: number;
  status: PostureStatus;
  batt_pct: number | null; // null cuando llega 0xFF (PoC por USB)
  ts: number;
}

export interface CorPostDeviceInfo {
  id: string; // Bluetooth address of this connection
  deviceId: string | null; // Factory ID of the clip, the one the backend stores
  name: string;
  rssi: number | null;
}