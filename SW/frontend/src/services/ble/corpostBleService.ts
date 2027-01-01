// src/services/ble/corpostBleService.ts
import { getItemAsync, setItemAsync, deleteItemAsync } from 'expo-secure-store';

import { PermissionsAndroid, Platform } from "react-native";
import { BleManager, Device, Subscription } from "react-native-ble-plx";
import { CORPOST_UUIDS } from "@/constants/ble";
import { CorPostDeviceInfo, PostureReading } from "@/types/ble";
import {
  decodeReadingBase64,
  encodeIntervalCommand,
  encodeRecalibrateCommand,
  encodeToleranceCommand,
  encodeUtcTimeBase64,
  encodeVibrationCommand,
} from "@/utils/bleCodec";
import { toByteArray } from "base64-js";

// Decodes ASCII from base64 without depending on Buffer
function decodeAsciiBase64(b64: string): string {
  const bytes = toByteArray(b64);
  return String.fromCharCode(...bytes)
    .replace(/\0/g, "")
    .trim();
}

const LAST_BLE_ID_KEY = "corpost_last_ble_id";

class CorPostBleService {
  private manager = new BleManager();
  private connectedDevice: Device | null = null;
  private readingSub: Subscription | null = null;
  private disconnectSub: Subscription | null = null;

  async requestPermissions(): Promise<boolean> {
    if (Platform.OS !== "android") return true;

    const results = await PermissionsAndroid.requestMultiple([
      PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN,
      PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT,
      PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
    ]);

    return Object.values(results).every(
      (res) => res === PermissionsAndroid.RESULTS.GRANTED,
    );
  }

  scanForCorPost(timeoutMs = 15000): Promise<Device> {
    return new Promise((resolve, reject) => {
      let settled = false;

      const timer = setTimeout(() => {
        if (!settled) {
          settled = true;
          this.manager.stopDeviceScan();
          reject(new Error("No CorPost device found nearby."));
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
        },
      );
    });
  }

  stopScan(): void {
    this.manager.stopDeviceScan();
  }

  async connectAndSync(
    device: Device,
    onReading: (reading: PostureReading) => void,
    onDisconnect: () => void,
  ): Promise<CorPostDeviceInfo> {
    // 1. Connect (the first time, this opens the passkey dialog)
    const alreadyConnected = await device.isConnected();
    let connected = alreadyConnected ? device : await device.connect();
    // 2. Negotiate MTU >= 27 to receive 24 B packets on Android
    if (!alreadyConnected && Platform.OS === "android") {
      connected = await connected.requestMTU(247);
    }

    // 3. Discover services and characteristics
    connected = await connected.discoverAllServicesAndCharacteristics();

    // 4. Write the current UTC time (required for the nRF to flush its buffer)
    const nowEpoch = Math.floor(Date.now() / 1000);
    await connected.writeCharacteristicWithResponseForService(
      CORPOST_UUIDS.SERVICE,
      CORPOST_UUIDS.TIME,
      encodeUtcTimeBase64(nowEpoch),
    );

    // 5. Subscribe to Reading notifications
    this.readingSub?.remove();
    this.readingSub = connected.monitorCharacteristicForService(
      CORPOST_UUIDS.SERVICE,
      CORPOST_UUIDS.READING,
      (error, characteristic) => {
        if (error || !characteristic?.value) return;
        const decoded = decodeReadingBase64(characteristic.value);
        if (decoded) onReading(decoded);
      },
    );

    // 6. Listen for unexpected disconnections
    this.disconnectSub?.remove();
    this.disconnectSub = this.manager.onDeviceDisconnected(connected.id, () => {
      this.cleanupSubscriptions();
      this.connectedDevice = null;
      onDisconnect();
    });

    this.connectedDevice = connected;
    await setItemAsync(LAST_BLE_ID_KEY, connected.id).catch(() => {});

    let deviceId: string | null = null;
    try {
      const char = await connected.readCharacteristicForService(
        CORPOST_UUIDS.SERVICE,
        CORPOST_UUIDS.DEVICE_ID,
      );
      deviceId = char.value ? decodeAsciiBase64(char.value) : null;
      console.log("[BLE] DEVICE_ID read:", deviceId);
    } catch (err) {
      console.warn("[BLE] Failed to read DEVICE_ID:", err);
      deviceId = null;
    }

    return {
      id: connected.id,
      deviceId,
      name: connected.name ?? "CorPost Clip",
      rssi: device.rssi ?? null,
    };
  }

  private async sendCommand(base64Payload: string): Promise<void> {
    if (!this.connectedDevice) {
      throw new Error("CorPost device not connected.");
    }
    await this.connectedDevice.writeCharacteristicWithResponseForService(
      CORPOST_UUIDS.SERVICE,
      CORPOST_UUIDS.COMMAND,
      base64Payload,
    );
  }

  recalibrate = () => this.sendCommand(encodeRecalibrateCommand());
  setInterval = (seconds: number) =>
    this.sendCommand(encodeIntervalCommand(seconds));
  setTolerance = (degrees: number) =>
    this.sendCommand(encodeToleranceCommand(degrees));
  setVibration = (enabled: boolean) =>
    this.sendCommand(encodeVibrationCommand(enabled));

async disconnect(): Promise<void> {
  this.cleanupSubscriptions();
  if (this.connectedDevice) {
    const id = this.connectedDevice.id;
    await this.connectedDevice.cancelConnection().catch(() => {});
    await this.manager.cancelDeviceConnection(id).catch(() => {});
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
    return state === "PoweredOn";
  }

async getAlreadyConnectedDevice(): Promise<Device | null> {
    const devices = await this.manager.connectedDevices([
      CORPOST_UUIDS.SERVICE,
    ]);
    if (devices.length > 0) return devices[0];

    const savedBleId = await getItemAsync(LAST_BLE_ID_KEY).catch(() => null);
    if (savedBleId) {
      const known = await this.manager.devices([savedBleId]);
      if (known.length > 0) return known[0];

      try {
        return await this.manager.connectToDevice(savedBleId);
      } catch (err) {
        console.warn("[BLE] connectToDevice(savedBleId) falló:", err);
      }
    }

    return null;
  }

  hasActiveConnection(): boolean {
  return this.connectedDevice !== null;
}

  getActiveDeviceInfo(): CorPostDeviceInfo | null {
    if (!this.connectedDevice) return null;
    return {
      id: this.connectedDevice.id,
      deviceId: null,
      name: this.connectedDevice.name ?? 'CorPost Clip',
      rssi: null,
    };
  }
}


export const corpostBleService = new CorPostBleService();
