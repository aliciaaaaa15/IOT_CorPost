// src/utils/bleCodec.ts
import { fromByteArray, toByteArray } from 'base64-js';
import { CORPOST_OPCODES } from '@/constants/ble';
import { PostureReading, PostureStatus } from '@/types/ble';

const STATUS_MAP: PostureStatus[] = ['OK', 'BAD', 'INVALID'];

export function crc16ccittFalse(bytes: Uint8Array): number {
  let crc = 0xffff;
  for (let i = 0; i < bytes.length; i++) {
    crc ^= bytes[i] << 8;
    for (let bit = 0; bit < 8; bit++) {
      crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
    }
  }
  return crc;
}

export function decodeReadingBase64(base64Value: string): PostureReading | null {
  const bytes = toByteArray(base64Value);
  if (bytes.byteLength !== 24) return null;

  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const expectedCrc = view.getUint16(22, true);
  if (crc16ccittFalse(bytes.subarray(0, 22)) !== expectedCrc) return null;

  const ax = view.getInt16(0, true);
  const ay = view.getInt16(2, true);
  const az = view.getInt16(4, true);

  const gx = view.getInt16(6, true) / 16;
  const gy = view.getInt16(8, true) / 16;
  const gz = view.getInt16(10, true) / 16;

  const batt = view.getUint8(17);
  const statusCode = view.getUint8(16) & 0b11;

  // Cálculo de pitch y roll a partir del vector gravedad para la UI de calibración
  const pitch_deg = Math.atan2(ax, Math.sqrt(ay * ay + az * az)) * (180 / Math.PI);
  const roll_deg = Math.atan2(ay, az) * (180 / Math.PI);

  return {
    acc_mg: [ax, ay, az],
    gyr_dps: [gx, gy, gz],
    angle_deg: view.getFloat32(12, true),
    pitch_deg,
    roll_deg,
    status: STATUS_MAP[statusCode] ?? 'INVALID',
    batt_pct: batt <= 100 ? batt : null,
    ts: view.getUint32(18, true),
  };
}

export function encodeUtcTimeBase64(epochSeconds: number): string {
  const bytes = new Uint8Array(4);
  new DataView(bytes.buffer).setUint32(0, epochSeconds, true);
  return fromByteArray(bytes);
}

export function encodeRecalibrateCommand(): string {
  return fromByteArray(new Uint8Array([CORPOST_OPCODES.RECALIBRATE]));
}

export function encodeIntervalCommand(seconds: number): string {
  const bytes = new Uint8Array(3);
  bytes[0] = CORPOST_OPCODES.SET_INTERVAL;
  new DataView(bytes.buffer).setUint16(1, seconds, true);
  return fromByteArray(bytes);
}

export function encodeToleranceCommand(degrees: number): string {
  return fromByteArray(new Uint8Array([CORPOST_OPCODES.SET_TOLERANCE, degrees]));
}

export function encodeVibrationCommand(enabled: boolean): string {
  return fromByteArray(new Uint8Array([CORPOST_OPCODES.SET_VIBRATION, enabled ? 1 : 0]));
}