// src/constants/ble.ts
export const CORPOST_UUIDS = {
  SERVICE: 'bd5f0001-319b-420e-ae78-678d1c7cf46d',
  READING: 'bd5f0002-319b-420e-ae78-678d1c7cf46d', // Notify (24 B)
  COMMAND: 'bd5f0003-319b-420e-ae78-678d1c7cf46d', // Write
  TIME:    'bd5f0004-319b-420e-ae78-678d1c7cf46d', // Write (uint32 LE)
  DEVICE_ID: 'bd5f0005-319b-420e-ae78-678d1c7cf46d', // Read (16 ASCII hex chars)
} as const;

export const CORPOST_OPCODES = {
  SET_INTERVAL:  0x01, // uint16 LE (5-3600 s)
  SET_TOLERANCE: 0x02, // uint8 (1-90°)
  RECALIBRATE:   0x03, // sin parámetro
  SET_VIBRATION: 0x04, // uint8 (0 o 1)
} as const;