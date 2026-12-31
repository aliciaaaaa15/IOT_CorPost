# Integration test plan

## Before opening the app
- [ ] CorPost firmware running and advertising `CorPost`.
- [ ] RTT open on the computer.
- [ ] Passkey visible in RTT for the first pairing.
- [ ] Phone Bluetooth turned on.
- [ ] App installed as a development build (not Expo Go).

## Test 1 – Discovery
- [ ] The app gets the Bluetooth permission.
- [ ] It finds the device by its service UUID.
- [ ] It shows the name, BLE identifier and RSSI.

## Test 2 – Connection and security
- [ ] Connect.
- [ ] The operating system asks to pair if it is the first time.
- [ ] Enter the passkey shown in RTT.
- [ ] RTT shows `BLE: security level 4` and `BLE: pairing complete, bond saved to flash`.
- [ ] The app discovers the service and its characteristics.

## Test 3 – Time
- [ ] The app writes 4 bytes to Time.
- [ ] RTT shows `BLE UTC time = ...`.
- [ ] Check that the value matches the current epoch in seconds.

## Test 4 – Notifications
- [ ] The app enables the Reading subscription.
- [ ] Wait for the next measurement cycle.
- [ ] The app receives 24 bytes.
- [ ] CRC is correct.
- [ ] Accelerometer, gyroscope, angle, status and timestamp values are reasonable.

## Test 5 – Commands
- [ ] Send `03` and check the recalibration (two pulses).
- [ ] Send `011E00` and check the 30 s interval in RTT.
- [ ] Send `020A` and check the 10° tolerance in RTT.
- [ ] Send `0400` and `0401` and check the vibration.

## Test 6 – Reconnection
- [ ] Disconnect from the app.
- [ ] Scan and connect again.
- [ ] Check that the bond avoids entering the passkey again.
- [ ] Check that the readings stored in the buffer are received.

## Evidence to save
- Screenshot of the connected app.
- Screenshot of a received reading with a valid CRC.
- RTT showing the time and the received commands.
- RTT showing `security level 4` and `bond saved to flash`.
