import { api } from './client';
import { PostureReading, PostureStatus } from '@/types/ble';

const STATUS_TO_CODE: Record<PostureStatus, number> = {
  OK: 0,
  BAD: 1,
  INVALID: 2,
};

export interface HWCompletePayload {
  timestamp: number;
  acc_x: number;
  acc_y: number;
  acc_z: number;
  gyro_x: number;
  gyro_y: number;
  gyro_z: number;
  angle_deg: number;
  status: number;
}

export interface BatchResponse {
  inserted: number;
  duplicated: number;
  rejected: { timestamp: number; code: string }[];
}

export function toBatchPayload(reading: PostureReading): HWCompletePayload {
  return {
    timestamp: Math.round(reading.ts),
    acc_x: Math.round(reading.acc_mg[0]),
    acc_y: Math.round(reading.acc_mg[1]),
    acc_z: Math.round(reading.acc_mg[2]),
    gyro_x: Math.round(reading.gyr_dps[0] * 16),
    gyro_y: Math.round(reading.gyr_dps[1] * 16),
    gyro_z: Math.round(reading.gyr_dps[2] * 16),
    angle_deg: Number.isFinite(reading.angle_deg) ? reading.angle_deg : 0,
    status: STATUS_TO_CODE[reading.status] ?? 2,
  };
}

export const readingsService = {
  storeBatch: (readings: HWCompletePayload[]) =>
    api.post<BatchResponse>('/readings/batch', { readings }),
};