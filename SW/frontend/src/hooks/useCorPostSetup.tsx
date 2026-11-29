import { useState, useRef, useEffect } from 'react';
import { Platform, PermissionsAndroid } from 'react-native';
import { BleManager, Device } from 'react-native-ble-plx';
import { Buffer } from 'buffer';
import { CORPOST_UUIDS, CORPOST_OPCODES } from '../constants/ble';

export interface PostureReading {
  angle_deg: number;
  status: 'OK' | 'BAD' | 'INVALID';
  batt_pct: number | null;
  pitch_deg: number;
  roll_deg: number;
}

function crc16ccittFalse(bytes: Uint8Array): number {
  let crc = 0xffff;
  for (const b of bytes) {
    crc ^= b << 8;
    for (let i = 0; i < 8; i++) {
      crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
    }
  }
  return crc;
}

function decodeReading(base64Value: string): PostureReading | null {
  const buf = Buffer.from(base64Value, 'base64');
  if (buf.length !== 24) return null;

  const bytes = new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength);
  const v = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);

  if (crc16ccittFalse(bytes.subarray(0, 22)) !== v.getUint16(22, true)) return null;

  const ax = v.getInt16(0, true);
  const ay = v.getInt16(2, true);
  const az = v.getInt16(4, true);
  const batt = v.getUint8(17);

  // Cálculo aproximado de Pitch y Roll desde acc_mg para la UI
  const pitch = Math.atan2(ax, Math.sqrt(ay * ay + az * az)) * (180 / Math.PI);
  const roll = Math.atan2(ay, az) * (180 / Math.PI);

  return {
    angle_deg: v.getFloat32(12, true),
    status: (['OK', 'BAD', 'INVALID'][v.getUint8(16) & 0b11] as PostureReading['status']) ?? 'INVALID',
    batt_pct: batt <= 100 ? batt : null, // 0xFF en el PoC = null
    pitch_deg: pitch,
    roll_deg: roll,
  };
}

export function useCorPostSetup() {
  const managerRef = useRef(new BleManager());
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [statusText, setStatusText] = useState('Listo para escanear');
  const [device, setDevice] = useState<Device | null>(null);
  const [rssi, setRssi] = useState<number | null>(null);
  const [reading, setReading] = useState<PostureReading | null>(null);
  const [isCalibrated, setIsCalibrated] = useState(false);

  useEffect(() => {
    return () => {
      managerRef.current.stopDeviceScan();
    };
  }, []);

  const requestPermissions = async () => {
    if (Platform.OS === 'android') {
      await PermissionsAndroid.requestMultiple([
        PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN,
        PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT,
        PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
      ]);
    }
  };

  const startScanAndConnect = async () => {
    await requestPermissions();
    setStatusText('Buscando CorPost...');

    managerRef.current.startDeviceScan([CORPOST_UUIDS.SERVICE], null, async (error, scannedDevice) => {
      if (error) {
        setStatusText(`Error escaneo: ${error.message}`);
        return;
      }
      if (scannedDevice) {
        managerRef.current.stopDeviceScan();
        setRssi(scannedDevice.rssi);
        setStatusText('Conectando y emparejando...');

        try {
          let connected = await scannedDevice.connect();
          if (Platform.OS === 'android') {
            connected = await connected.requestMTU(247);
          }
          connected = await connected.discoverAllServicesAndCharacteristics();

          // 1. Escribir hora UTC actual (uint32 little-endian)
          const timeBuf = Buffer.alloc(4);
          timeBuf.writeUInt32LE(Math.floor(Date.now() / 1000), 0);
          await connected.writeCharacteristicWithResponseForService(
            CORPOST_UUIDS.SERVICE,
            CORPOST_UUIDS.TIME,
            timeBuf.toString('base64')
          );

          // 2. Suscribirse a Reading (Notify)
          connected.monitorCharacteristicForService(
            CORPOST_UUIDS.SERVICE,
            CORPOST_UUIDS.READING,
            (err, char) => {
              if (!err && char?.value) {
                const decoded = decodeReading(char.value);
                if (decoded) setReading(decoded);
              }
            }
          );

          setDevice(connected);
          setStatusText('Sincronizado');
          setStep(3); // Avanzamos a calibración (o a step 2 si quieres pausar en colocación)
        } catch (e: any) {
          setStatusText(`Error de conexión: ${e.message}`);
        }
      }
    });
  };

  const triggerCalibration = async () => {
    if (!device) return;
    const cmdBuf = Buffer.from([CORPOST_OPCODES.RECALIBRATE]);
    await device.writeCharacteristicWithResponseForService(
      CORPOST_UUIDS.SERVICE,
      CORPOST_UUIDS.COMMAND,
      cmdBuf.toString('base64')
    );
    setIsCalibrated(true);
  };

  return {
    step,
    setStep,
    statusText,
    device,
    rssi,
    reading,
    isCalibrated,
    startScanAndConnect,
    triggerCalibration,
  };
}