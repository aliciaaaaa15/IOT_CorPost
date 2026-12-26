// src/services/ble/corpostBleService.ts
import { CORPOST_UUIDS } from '@/constants/ble';
import { CorPostDeviceInfo, PostureReading } from '@/types/ble';
import {
  decodeReadingBase64,
  encodeIntervalCommand,
  encodeRecalibrateCommand,
  encodeToleranceCommand,
  encodeUtcTimeBase64,
  encodeVibrationCommand,
} from '@/utils/bleCodec';
import { Buffer } from 'buffer';
import { PermissionsAndroid, Platform } from 'react-native';
import { BleManager, Device, Subscription } from 'react-native-ble-plx';

class CorPostBleService {
  private manager = new BleManager();
  private connectedDevice: Device | null = null;
  private readingSub: Subscription | null = null;
  private disconnectSub: Subscription | null = null;

  async requestPermissions(): Promise<boolean> {
    if (Platform.OS !== 'android') return true;

    const results = await PermissionsAndroid.requestMultiple([
      PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN,
      PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT,
      PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
    ]);

    return Object.values(results).every(
      (res) => res === PermissionsAndroid.RESULTS.GRANTED
    );
  }

  scanForCorPost(timeoutMs = 15000): Promise<Device> {
    return new Promise((resolve, reject) => {
      let settled = false;

      const timer = setTimeout(() => {
        if (!settled) {
          settled = true;
          this.manager.stopDeviceScan();
          reject(new Error('No se encontró ningún dispositivo CorPost cerca.'));
        }
      }, timeoutMs);

      this.manager.startDeviceScan(
        [CORPOST_UUIDS.SERVICE],
        null,
        (error, device) => {
          if (settled) return;
          if (error) {
            settled = true;
            clearTimeout(timer);
            this.manager.stopDeviceScan();
            reject(error);
            return;
          }
          if (device) {
            settled = true;
            clearTimeout(timer);
            this.manager.stopDeviceScan();
            resolve(device);
          }
        }
      );
    });
  }

  stopScan(): void {
    this.manager.stopDeviceScan();
  }

  async connectAndSync(
    device: Device,
    onReading: (reading: PostureReading) => void,
    onDisconnect: () => void
  ): Promise<CorPostDeviceInfo> {
    // 1. Conectar (dispara el diálogo de Passkey en la primera vez)
    let connected = await device.connect();

    // 2. Negociar MTU >= 27 para recibir paquetes de 24 B en Android
    if (Platform.OS === 'android') {
      connected = await connected.requestMTU(247);
    }

    // 3. Descubrir servicio y características
    connected = await connected.discoverAllServicesAndCharacteristics();

    // 4. Escribir hora UTC actual (obligatorio para que el nRF vacíe el búfer)
    const nowEpoch = Math.floor(Date.now() / 1000);
    await connected.writeCharacteristicWithResponseForService(
      CORPOST_UUIDS.SERVICE,
      CORPOST_UUIDS.TIME,
      encodeUtcTimeBase64(nowEpoch)
    );

    // 5. Suscribirse a notificaciones de Reading
    this.readingSub?.remove();
    this.readingSub = connected.monitorCharacteristicForService(
      CORPOST_UUIDS.SERVICE,
      CORPOST_UUIDS.READING,
      (error, characteristic) => {
        if (error || !characteristic?.value) return;
        const decoded = decodeReadingBase64(characteristic.value);
        if (decoded) onReading(decoded);
      }
    );

    // 6. Escuchar desconexiones inesperadas
    this.disconnectSub?.remove();
    this.disconnectSub = this.manager.onDeviceDisconnected(connected.id, () => {
      this.cleanupSubscriptions();
      this.connectedDevice = null;
      onDisconnect();
    });

    this.connectedDevice = connected;

    // Older firmware may not expose the ID: the connection still works
    const deviceId = await connected
      .readCharacteristicForService(CORPOST_UUIDS.SERVICE, CORPOST_UUIDS.DEVICE_ID)
      .then((c) => (c.value ? Buffer.from(c.value, 'base64').toString('ascii').replace(/\0/g, '').trim().toUpperCase() : null))
      .catch(() => null);

    return {
      id: connected.id,
      deviceId,
      name: connected.name ?? 'CorPost Clip',
      rssi: device.rssi ?? null,
    };
  }

  private async sendCommand(base64Payload: string): Promise<void> {
    if (!this.connectedDevice) {
      throw new Error('Dispositivo CorPost no conectado.');
    }
    await this.connectedDevice.writeCharacteristicWithResponseForService(
      CORPOST_UUIDS.SERVICE,
      CORPOST_UUIDS.COMMAND,
      base64Payload
    );
  }

  recalibrate = () => this.sendCommand(encodeRecalibrateCommand());
  setInterval = (seconds: number) => this.sendCommand(encodeIntervalCommand(seconds));
  setTolerance = (degrees: number) => this.sendCommand(encodeToleranceCommand(degrees));
  setVibration = (enabled: boolean) => this.sendCommand(encodeVibrationCommand(enabled));

  async disconnect(): Promise<void> {
    this.cleanupSubscriptions();
    if (this.connectedDevice) {
      await this.connectedDevice.cancelConnection().catch(() => {});
      this.connectedDevice = null;
    }
  }

  private cleanupSubscriptions(): void {
    this.readingSub?.remove();
    this.readingSub = null;
    this.disconnectSub?.remove();
    this.disconnectSub = null;
  }

  async isBluetoothOn(): Promise<boolean> {
  const state = await this.manager.state();
  return state === 'PoweredOn';
}

async getAlreadyConnectedDevice(): Promise<Device | null> {
  const devices = await this.manager.connectedDevices([CORPOST_UUIDS.SERVICE]);
  return devices.length > 0 ? devices[0] : null;
}
}

export const corpostBleService = new CorPostBleService();