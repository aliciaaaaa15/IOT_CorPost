# corpost_fw – CorPost device firmware (Proof of Concept)

nRF52832 firmware that reads the accelerometer and the gyroscope, decides whether the posture is correct, drives the vibration motor if it is not, and sends every reading to the app over **Bluetooth Low Energy (BLE)** with secure pairing.

This document explains how the code works, which decisions were made and why. Many of those decisions are easier to understand knowing the problems that showed up during testing, which is why they are told in section 4.

---

## Quick summary

- **Hardware:** nRF52-DK (nRF52832) → Arduino Modulino Vibro (I²C, 0x38) → Atmel BNO055 Xplained Pro (I²C, 0x29).
- **Cycle:**
  1. Calibrates the reference posture.
  2. Every 15 s it measures a 2 s window (50 samples at 25 Hz).
  3. Classifies the window as **OK**, **BAD** or **INVALID**.
  4. If it is BAD, it vibrates.
  5. Sends the reading over BLE (24 B packet). If there is no connection, it stores it in a 50-reading buffer and sends it on reconnection.
- **BLE:** custom GATT service with the Reading (Notify), Command (Write), Time (Write) and Device ID (Read) characteristics. Security: LE Secure Connections with passkey, bonding and a single paired phone. See sections 7 and 8.
- **Status:**
  - **Measurement, posture and vibration:** tested on the real assembly. The three states, the vibration, the calibration and the recalibration with the button work (see section 5).
  - **BLE:** it compiles, but **it has not been tested with the phone yet**. The test guide is in section 8.7.

---

## 1. Background concepts

### Zephyr and how the program is built

The microcontroller has no PC operating system. The program is compiled together with **Zephyr**, a small operating system for microcontrollers that is part of the nRF Connect SDK. Everything is written together into the flash memory of the nRF52832. There are three configuration files:

| File | What it is | Analogy |
|---|---|---|
| [CMakeLists.txt](CMakeLists.txt) | Which `.c` files are compiled | The CMake of a C/C++ project |
| [prj.conf](prj.conf) | Which parts of Zephyr are enabled: I²C, GPIO, FPU, RTT console. It is the **Kconfig** system | Compiler flags or global `#define`s |
| [app.overlay](app.overlay) | **Devicetree**: describes the hardware (which peripheral, which pins, at what speed) | A hardware configuration file |

The board already comes with its own devicetree (`nrf52dk`), which says for example "the I²C bus called `arduino_i2c` uses pins P0.26 (SDA) and P0.27 (SCL)". Our `app.overlay` modifies it: it changes the peripheral to **TWIM**, sets the speed to **100 kHz** and enables the **internal pull-ups**. The reason is explained below (TWI, TWIM and EasyDMA) and in section 4.

`west build` compiles everything and generates `zephyr.hex`. The *flash* step writes it over **SWD** using the J-Link built into the DK. **RTT** (Real Time Transfer) is a channel that reads the program's `printk` output through that same J-Link, so no serial port is needed.

### I²C: the bus that connects everything

- **Two wires:** SDA (data) and SCL (clock), plus 3.3 V and GND. The nRF is the **master**, which generates the clock and starts every communication. The BNO055 and the Vibro are **slaves**, each with a 7-bit address (0x29 and 0x38).
- **The lines are "open-drain":** the chips can only pull the line to 0, and a resistor (**pull-up**) brings it back to 1 when nobody is pulling it.
  - With **long wires and weak pull-ups**, the line takes a long time to rise, and the master can read a 1 where there should be a 0 or the other way round.
  - This is important to understand the problems in section 4.
- **Each slave acknowledges with an ACK** every byte it receives. If it does not answer (**NACK**), Zephyr returns the error `-EIO` = **−5**.
  - It is the error you see when a device is not connected or the bus fails.
  - In the first tests with `vibro_test`, the Vibro returned −5 simply because it was disconnected.

### Registers

A sensor like the BNO055 is handled as a small memory: each address (**register**) has a meaning. For example, `0x00` is the chip ID (its value is `0xA0`), `0x08`/`0x09` are the X acceleration and `0x3D` is the operating mode. The operations are:

- **Write a register:** 2 bytes are sent, the register address and the value.
- **Read a register:** the register address is written and, without releasing the bus (*repeated start*), N bytes are read. In Zephyr this is `i2c_write_read`. If several bytes are requested, the sensor returns consecutive registers (a "burst" read).

16-bit values take two registers, **LSB** (low byte) and **MSB** (high byte), in *little-endian*. `sys_get_le16(b)` does `b[0] | (b[1] << 8)` and turns it into an `int16_t`.

### TWI, TWIM and EasyDMA: what they are and why we use TWIM

- **TWI** (*Two-Wire Interface*) is the name Nordic uses for I²C. It is the same protocol, with another name for trademark reasons.
- The nRF52832 has hardware blocks (peripherals) that implement I²C, and each one can work in three variants:

  | Variant | What it does | How the bytes are moved |
  |---|---|---|
  | **TWI** | "Classic" (*legacy*) I²C master | The **CPU** moves each byte: writes a byte into a peripheral register, waits for the interrupt, writes the next one… Nordic considers it *deprecated* on the nRF52832 |
  | **TWIM** | I²C master with **EasyDMA** (the M stands for *Master*) | The peripheral reads and writes the bytes **directly in RAM**, without the CPU |
  | **TWIS** | I²C slave with EasyDMA | We do not use it: the nRF is the master |

- **EasyDMA** is the DMA (*Direct Memory Access*) engine built into Nordic peripherals.
  - The CPU only says "send these N bytes from this buffer and store what you receive in this other buffer" and starts the transfer; the peripheral does the rest.
  - Advantages: less work for the CPU and bus timing that does not depend on how busy the CPU is.
  - Limitations on the nRF52832: the buffers must be in **RAM**, not in flash, and can hold at most **255 bytes** per transfer. Neither affects us.
- **Why TWIM:**
  - The board devicetree uses the legacy **TWI** by default. We changed it to **TWIM** because it is the recommended and maintained variant.
  - It was also useful to rule out the driver as the cause of the read errors (section 4). **It did not fix them**, but we keep it because it is the right option.
  - In the same overlay we set **100 kHz**, the standard mode and the most tolerant with long wires, and enable the **internal pull-ups** of SDA/SCL. They are about 13 kΩ: they help a little, but they do not replace the 4.7 kΩ ones usually added externally.

---

## 2. The modules

C has no classes, so the code is organised in "modules": a `.h` with the public interface and a `.c` with the implementation. Variables and functions marked `static` inside a `.c` are **private to that file**. Errors are returned as `int`: 0 means everything went well and a negative value is an error, for example `-EIO` or `-ENODEV`.

### [src/config.h](src/config.h): parameters

It only contains `#define`s. To tune the behaviour, change them here and rebuild.

| Parameter | Current value | Meaning |
|---|---|---|
| `SAMPLE_PERIOD_MS` / `WINDOW_SAMPLES` | 40 ms / 50 | 2 s window at 25 Hz, as in D3. The motion filter tree was trained with these values: if they change, it must be retrained |
| `MIN_VALID_SAMPLES` | 40 | If more than 10 samples are lost to bus errors, the window is INVALID |
| `MEASURE_INTERVAL_S` | 15 s | **Initial** interval between measurements. It is a development value (D3 says 1, 3 or 5 min); the final one will be decided after testing. The app changes it with command 0x01 (between `MEASURE_INTERVAL_MIN_S` = 5 s and `MEASURE_INTERVAL_MAX_S` = 3600 s) |
| `TOLERANCE_DEG` | 15° | **Initial** tolerance: deviation from the reference above which the posture is BAD. The app changes it with command 0x02 (from 1° to 90°) |
| `BUFFER_SIZE` | 50 | Readings that fit in the circular buffer while there is no BLE connection (D3) |
| `BATTERY_LEVEL` | 0xFF | Value of the "battery" field of the packet. The PoC has no battery, so 0xFF = "not available" is sent |
| `VIB_MIN_INTERVAL_S` | 0 s | Minimum time between two vibrations. 0 in development (it vibrates on every BAD); D3 says 5 min |

### [src/bno055.c](src/bno055.c): the sensor

- **`bno055_init`:**
  1. Tries the two possible BNO055 addresses (0x28 and 0x29) by reading the `CHIP_ID` register, and keeps the one that returns `0xA0`. In our assembly it is **0x29**.
  2. Puts the chip in **CONFIG mode**, because only in this mode does it accept configuration changes.
  3. Configures the units: acceleration in **mg** (1 LSB = 1 mg, includes gravity) and rotation in **°/s** (1 LSB = 1/16 °/s).
  4. On **page 1** of the register map (switched with `PAGE_ID`), configures the range and the **internal low-pass filter**: accelerometer ±4 g and 15.6 Hz, gyroscope ±2000 °/s and 12 Hz. The reason for the filter is in section 4.
  5. Goes back to page 0 and enables **ACCGYRO** mode: accelerometer and gyroscope, without the chip's sensor fusion.

  `err |= wr(...)` accumulates the errors: if any write fails, `err` stops being 0 and the function reports it.
- **`read_i16_once`:** reads the 2 bytes (LSB + MSB) of one axis in **a single 2-byte transaction**. If the bus returns an error, it retries up to 3 times.
- **`read_i16`:** calls `read_i16_once` twice in a row and only accepts the value if both reads are similar (difference ≤ 200 LSB). It is a protection against corrupted bytes.
- **`bno055_read`:** reads the 6 axes (3 of acceleration and 3 of rotation) calling `read_i16` for each one.

  Reading each axis separately instead of the 12 bytes at once is a *workaround*: with the current wiring, reads of more than 2 consecutive bytes get corrupted (section 4).
- **`stats`:** counts the retries, the mismatches (double reads that did not agree) and the lost samples. They are the `bus:` lines in the log.

### [src/vibro.c](src/vibro.c): the actuator

The Modulino Vibro has **its own microcontroller**. We do not control the motor directly: we send it a 12-byte order (frequency, duration in ms and power from 0 to 100, each one as a little-endian `uint32`) and it takes care of vibrating.

- **`vibro_init`:** only checks that the Vibro answers at address 0x38.
- **`vibro_pulse`:** sends the order, with retries. **It does not block:** the Vibro vibrates on its own for the given ms while the nRF carries on.
- **`vibro_alert`:** the bad posture warning, two separate 300 ms pulses. This function does wait (`k_msleep`) so that the second pulse does not overlap the first.

### [src/posture.c](src/posture.c): the posture logic

- **`posture_window_stats`** computes over the valid samples of the window:
  - **The mean acceleration vector.** With the user still, the accelerometer only measures **gravity**, so this vector shows where "down" is from the sensor's point of view. That gives the orientation and therefore the posture.
  - **The motion filter** (`moving`). If there are fewer than 40 valid samples, the window is marked as motion. Otherwise it calls [src/motion.c](src/motion.c), which computes 6 features and passes them to the **decision tree** in [src/decision_tree.h](src/decision_tree.h).
- **`posture_set_reference`:** stores the mean vector of the calibration as the **0°** posture.
- **`angle_between`:** the angle between two vectors, `cos θ = (a·b) / (|a|·|b|)`, so `θ = acos(...)`.
  - It clamps the cosine to [−1, 1], because rounding could give 1.0000001 and `acos` would return NaN.
  - Since the angle is measured **relative to the reference** and not to the vertical, it does not matter how the sensor is oriented on the clothes.
- **`posture_eval`** decides the state:
  1. If the motion filter says `moving`, the window is **INVALID**: the user is moving (or too many samples were lost) and the measurement is not reliable.
  2. Otherwise it computes the angle relative to the reference: if it is over 15° it is **BAD**; if not, **OK**.

  The `enum` values (OK = 0, BAD = 1, INVALID = 2) match the "status" field of the BLE packet defined in D3.

### [src/ble.c](src/ble.c): Bluetooth Low Energy

Everything related to BLE: the GATT service, advertising, security and the reading buffer. It is explained in detail in section 8; here, only the interface used by `main.c`:

- **`ble_init`:** registers the security *callbacks*, starts Bluetooth (`bt_enable`), loads the stored pairings from flash (`settings_load`) and starts advertising.
- **`ble_submit`:** stores a reading in the circular buffer. If the buffer is full, it overwrites the oldest one.
- **`ble_flush`:** if the link is ready, sends all pending readings as 24 B notifications. "Ready" means: connected, with security level 4, with notifications enabled, with enough MTU and with the UTC time received.
- **`ble_clear_bonds`:** deletes the stored pairings.
- **The app commands** arrive on the Bluetooth thread and are passed to `main.c` through the `ble_cmd_handlers` structure, which holds function pointers. Those functions only store the value or set a *flag*, like the button interrupt, and the main loop does the work.

### [src/main.c](src/main.c): the main program

- **Global hardware variables**, obtained with devicetree macros:
  - `DEVICE_DT_GET(DT_NODELABEL(arduino_i2c))` is, **at compile time**, a pointer to the driver of the I²C bus described in the devicetree.
  - `GPIO_DT_SPEC_GET(DT_ALIAS(sw0), gpios)` does the same with **Button 1** of the DK: port, pin and whether it is active high or low. `sw1` is **Button 2**.
- **The buttons use interrupts:**
  - `on_button1` and `on_button2` are *callbacks* that Zephyr calls when a button is pressed. They only set a *flag* (`recalibrate` or `clear_bonds`), and the main loop does the work. It is the usual practice: code running inside an interrupt must be minimal.
  - The variables are `volatile` because they are modified by an interrupt or by the Bluetooth thread. This way the compiler does not "optimise" them by reading them only once.
- **The BLE commands** (`cmd_set_interval`, `cmd_set_tolerance`, `cmd_recalibrate`, `cmd_set_vibration`) follow the same idea: they store the new value in a variable and the loop uses it on the next iteration.
- **`capture_window`:** takes 50 samples, one every 40 ms, using a ***deadline***.
  - It adds 40 ms to `next` and sleeps only what is left until that instant (`next − now`). This way, if a read takes longer than usual (because of retries, for example), the 25 Hz rate does not drift.
  - `win_ok[i]` marks which samples were read correctly.
- **`calibrate`:** repeats windows until it finds one in which the user is still, stores its mean vector as the reference and gives a short vibration pulse as confirmation.
- **`main`:**
  1. Waits 3 s, to give time to connect the RTT viewer and for the BNO055 to boot (it needs about 650 ms).
  2. Scans the bus and prints the devices found.
  3. Initialises the sensor and the Vibro. If the Vibro does not respond, it carries on without vibration.
  4. Starts BLE. If it fails, it carries on without sending data.
  5. Calibrates.
  6. Repeats the loop:
     - recalibrate if the button was pressed or the app asked for it;
     - capture the window and evaluate it;
     - print the result;
     - vibrate if it is BAD, vibration is enabled and `VIB_MIN_INTERVAL_S` is respected;
     - store the reading in the buffer (`ble_submit`) and try to send it (`ble_flush`);
     - print the bus statistics;
     - wait until the next interval.

     The wait is done in 100 ms chunks. This way the button can interrupt it and, on each chunk, `service_ble` sends what is pending (for example, the buffer burst right after reconnecting) and handles Button 2.
- **Minor details:**
  - `print_f1` exists because Zephyr's `printk` does not print `float` numbers by default. It prints one decimal using integers.
  - `last_vib` starts at a negative value so that the **first** time a BAD appears it vibrates even if the minimum interval has not passed.

### [src/motion.c](src/motion.c) and [src/decision_tree.h](src/decision_tree.h): the motion filter

- **What it does:** decides whether the 2 s window is of a still user or a moving one with a **decision tree** of depth 3, trained with our recordings ([`ai_movment_test`](../ai_movment_test) project).
- **Features** (the same as `window_features()` in `har_common.py`, orientation-independent mode):
  - standard deviation and range of the acceleration magnitude (g);
  - standard deviation and range of the gyroscope magnitude (rad/s);
  - angle between the gravity vector of the first and the last sample (°);
  - maximum angle of a sample relative to the mean gravity vector (°).
- **Adaptations with respect to Python:**
  - Converts the BNO055 units into the training ones: mg → g and 1/16 dps → rad/s.
  - Uses only the valid samples. The start-to-end angle uses the first and last **valid** samples.
  - Computes the variances in two passes (mean, then deviations) to avoid losing precision in `float`.
- **Current tree:** almost all the weight is on the gyroscope variation. If `gyro_mag_std` is above ~0.042 rad/s (~2.4 °/s), it is motion; otherwise it is only motion if the gravity vector rotated more than ~2.4° between the start and the end of the window **and** some sample deviates more than ~4.1° from the mean.
- **Results** (81 recordings, leave-one-person-out validation, 3 people, 25 Hz): 5.2 % of motion windows accepted as still and 4.6 % of still windows discarded.
- **Port verification:** reproducing `motion.c` in float32 over the 8846 windows of the previous dataset, the decision matched the Python one in 99.98 % of them (the differences come from the BNO055 integer rounding) and in 99.6 % when simulating 10 of 50 lost samples. It has not been repeated with the current tree; the feature code has not changed.
- **How to update it:** retrain with `python run_own.py --data ./mis_grabaciones --out ./out_own --orientation-free` and copy `out_own/decision_tree.h` to `src/decision_tree.h`. It is not edited by hand.
- **Limitation:** the tree was trained with data from a **phone**, not from the BNO055. The noise and the filters are different, so it should be checked on the real assembly and, if needed, recorded with the BNO055 and retrained.

---

## 3. Known limitations

- **The motion filter tree was trained with phone data**, not BNO055 data (see the `motion.c` section). It has not been tested on the real assembly yet.
- **`vibro_alert` blocks for about 0.8 s.** It does not affect BLE: the radio is managed by the Nordic controller on its own, and commands arrive on the Bluetooth thread, not on the main one.
- **BLE is compiled but has not been tested with the phone yet** (section 8.7).
- **The passkey is "displayed" over RTT**, so pairing needs the PC with the RTT viewer open. A real product would use a screen or a code printed on the device (section 8.3).
- **The measurement interval and the minimum time between vibrations have development values** (15 s and 0). D3 says 1, 3 or 5 min and 5 min.
- **The 2-byte reads per axis are a workaround for the current wiring** (section 4). With short wires and correct pull-ups, burst reads could be used again.

---

## 4. History of problems found during testing

This section explains why the code is the way it is. The tests were done with intermediate projects (`bno055_test`, in the parent folder) before creating this one.

1. **The BNO055 is at address 0x29, not 0x28.** The chip supports both depending on how the board is wired. That is why `bno055_init` tries both.
2. **Burst reads got corrupted.**
   - When reading the 18 data bytes at once, only the **first 2** were correct and the rest arrived as `0xFF` or `0x00`. There were also intermittent −5 errors.
   - Reading **byte by byte**, the values were correct and stable: about 1000 mg on the vertical axis and rotation close to 0 at rest.
   - Conclusion: the sensor works and the problem is in the transport over the bus.
   - Most likely cause, **not verified** because we had no oscilloscope or logic analyser: **long wires and weak or missing pull-ups**, plus the fact that the BNO055 does *clock stretching* (it holds the bus clock while it prepares the data).
3. **Changing the driver did not fix it.**
   - We moved from TWI to TWIM, set 100 kHz and enabled the internal pull-ups (`app.overlay`). The failure was identical, which rules out the driver as the cause.
   - These settings are kept because they are the right ones anyway.
4. **Adopted solution (workaround): read each axis in a 2-byte transaction,** which was reliable, with **retries** if the bus returns an error and a **double read** to detect corrupted bytes.
   - With the sensor still: 1 sample out of 625 was lost (0.16 %), and about 2 % of the reads needed a retry, which always recovered.
5. **With the sensor moving errors appear; at rest they do not.**
   - In a capture of about 45 s at rest there were 0 retries. When moving the sensor, retries, mismatches and some lost sample appeared, close to 1 %.
   - Most likely **moving the sensor also moves the wires**, causing momentary contact failures. Not verified.
   - It is not serious for the posture: posture is measured with the user still, and a window with movement has to be INVALID anyway. The firmware detects and discards failed reads instead of using corrupted data.
6. **Isolated spikes when moving.**
   - When moving the sensor we saw values that jumped a lot from one sample to the next and came back (for example, −251 → −2200 → −219).
   - We thought it could be *aliasing*, that is, fast vibrations that show up as jumps when sampling at 25 Hz. To check it, the sensor's internal filter was lowered to 15.6 Hz (accelerometer) and 12 Hz (gyroscope).
   - **The spikes did not decrease**, so the cause is still unclear: they can be real knocks or contact failures.
   - The filter is kept because it is the right practice when sampling at 25 Hz.
   - Note: the training data of the tree (recorded with the phone) did not go through this filter. It is another reason to retrain with data from the device itself.
7. **The daisy-chained assembly works:** nRF → Vibro → BNO055. The BNO055 is connected to the second connector of the Vibro, and both devices, 0x29 and 0x38, appear in the scan.

---

## 5. Final test result

Sequence tested with the daisy-chained assembly. This test was run with an earlier version of the motion filter, based on the standard deviation of the acceleration (`std_mg`):

| Action | Result in the log |
|---|---|
| Still for about 5 s (calibration) | First window rejected because of movement (`std_mg=235`); the second one is taken as the reference |
| Same posture as the reference | `OK angle=0.1` / `0.7` |
| Leaning more than 15° and still | `BAD angle=39.4` … `60.3` → vibration (two pulses) |
| Shaken while measuring | `INVALID std_mg=144.9` / `193.0`, no vibration |
| Back to the initial position | `OK angle=3.3` |

In the whole test, about 150 s long, 1 sample was lost and no window was affected.

---

## 6. How to build, flash and see the output

- **Build:** with the nRF Connect for VS Code extension, or from an nRF Connect SDK terminal:
  ```
  west build -p always -b nrf52dk/nrf52832
  ```
- **Flash:** with nRF Connect for VS Code, or with `west flash`.
- **See the output:** with J-Link RTT Viewer, or with the extension's RTT terminal.
  - The program waits 3 s on boot to give time to connect.
  - If the first lines are lost, reset the board with the viewer already open.
- **RTT is essential for pairing**, because the pairing code (passkey) appears there.
- **Buttons:**
  - **Button 1:** recalibrate.
  - **Button 2:** delete the stored pairing (to pair another phone).
- **Flashing does not delete the pairing**, because it is in another area of the flash (the `storage` partition). To start from scratch, press Button 2 or erase the whole chip (`west flash --erase`).
- **Connections:**
  - The nRF52-DK connects to the Modulino Vibro through **P0.26 (SDA)**, **P0.27 (SCL)**, **3.3 V** and **GND**.
  - The BNO055 Xplained Pro goes to the second connector of the Vibro (same I²C bus).

---

## 7. What BLE is and how it works

### 7.1 What it is

**Bluetooth Low Energy** (BLE, or Bluetooth LE) is the low-power version of Bluetooth, introduced in Bluetooth 4.0. **It is not an improvement of the "classic" Bluetooth** of headphones and speakers: it is a different protocol that shares the name and the 2.4 GHz band with it.

| | Classic Bluetooth | BLE |
|---|---|---|
| Designed for | Continuous streams (audio, files) | Small, sporadic data |
| Power consumption | High, radio almost always on | Very low, radio almost always asleep |
| Speed | ~2-3 Mbit/s | 1 Mbit/s over the air (2 Mbit/s with BLE 5), much less of useful data |
| Typical use | Headphones, car | Bands, sensors, wearables |

It fits CorPost because the device sends a few bytes every X seconds and no radio is needed between one send and the next.

**The key idea of BLE is that the radio is off almost all the time** and wakes up at agreed moments for a few hundred microseconds.

### 7.2 The layers that matter to us

BLE is organised in layers, from bottom to top:

| Layer | What it does | Do we touch it? |
|---|---|---|
| Physical (PHY) | 2.4 GHz radio on 40 channels of 2 MHz: 3 for advertising and 37 for data | No |
| Link Layer | Connection timing, channel hopping, acknowledgements and retries, AES-CCM encryption | No: Nordic's *SoftDevice Controller* does it |
| L2CAP | Splits and reassembles the messages of the upper layers | No |
| **ATT** | Attribute protocol: "read the attribute with handle X", "write Y into handle Z" | Indirectly, through the **MTU** |
| **SMP** | Pairing and key generation | Yes: we configure it (**security**) |
| **GAP** | **How devices find each other and connect** | Yes |
| **GATT** | **How data is organised and exchanged** once connected | Yes |

In practice we work with **GAP**, **GATT** and the **SMP** configuration. The Bluetooth stack handles the rest.

### 7.3 GAP: discovering and connecting

**Roles:**
- **Peripheral:** announces that it exists and waits for someone to connect. **It is the CorPost nRF52.**
- **Central:** looks for devices and decides to connect. **It is the phone with the React Native app.**

**Advertising:** the peripheral periodically broadcasts, on the 3 advertising channels, a small packet with up to 31 bytes of data. That packet carries:
- the name, for example "CorPost";
- the service UUID, which identifies what type of device it is;
- *flags* (for example, "BLE only, no classic Bluetooth") and, optionally, other data.

The phone does **scanning** (listens on those channels), sees the advertisement, filters by the UUID to show only CorPost devices and requests the connection.

The advertising interval is a trade-off: if it is shorter, the phone finds it sooner, but more energy is spent.

**The connection and its parameters.** Once connected, the two devices are synchronised and "meet" periodically. Each meeting is called a *connection event*. There are three key parameters:

- **Connection interval** (7.5 ms - 4 s): how often both wake up to exchange packets. Outside those meetings, the radio sleeps.
- **Slave latency** (peripheral latency): how many meetings the peripheral can skip if it has nothing to send. It saves battery without losing the connection.
- **Supervision timeout:** if this time passes without hearing from the other side, the connection is considered lost. **It is what triggers the disconnection** and, in our design, the use of the buffer.

**The central (the phone) is in charge** of these parameters. The peripheral can only propose the ones it prefers, and Android and iOS usually impose their own.

### 7.4 GATT: how the data is organised

Once connected, the roles get other names:
- **GATT server:** the one that **has** the data. It is the nRF52.
- **GATT client:** the one that **reads or writes** it. It is the phone.

GATT and GAP are independent: normally the peripheral is the server, but it is not mandatory. For example, our nRF also acts as a client for a moment to request the MTU (section 8.1, step 4).

The server data is organised in a hierarchy:

```
Service (UUID)                                   → e.g. "CorPost Service"
 ├─ Characteristic (UUID, properties, value)     → e.g. "Reading"
 │   └─ Descriptor (e.g. CCCD)
 ├─ Characteristic …
```

- **Service:** a group of related data, identified by a UUID.
- **Characteristic:** a specific piece of data, with its UUID, its **value** (bytes) and its **properties** (what can be done with it).
- **Descriptor:** metadata of a characteristic. The important one is the **CCCD** (next section). Another one is the **CUD**, a readable name that apps like nRF Connect show.

Underneath, each element is an **attribute** with a number (*handle*). ATT operations work with those handles, which is why the client does a **service discovery** when connecting: it finds out which handle corresponds to each UUID.

**UUIDs:**
- The standard Bluetooth SIG services use short 16-bit UUIDs. For example, 0x180F is "Battery Service".
- Custom services, like ours, use randomly generated **128-bit UUIDs**, so they do not clash with anyone.

### 7.5 The ways of exchanging data

| Operation | Direction | Confirmation | Use in CorPost |
|---|---|---|---|
| **Read** | The phone asks and the nRF answers | Yes | Device ID |
| **Write** | Phone → nRF | Yes (the nRF accepts or returns an error) | Commands and time |
| **Write without response** | Phone → nRF | No | Not used |
| **Notify** | nRF → phone, on its own initiative | Not at application level (the Link Layer does retry) | **Posture readings** |
| **Indicate** | nRF → phone | Yes, the phone confirms each one | Not used (it is slower) |

The important difference is **Read versus Notify**:
- With Read, the phone would have to ask continuously "is there new data?" (*polling*), and that costs energy.
- With **Notify**, the nRF **pushes** the data right when it has a new measurement, which is what we want.

**CCCD: how notifications are enabled.** The nRF cannot send notifications to someone who has not asked for them. The phone **subscribes** by writing `0x0001` into the CCCD (*Client Characteristic Configuration Descriptor*) of the characteristic. From then on, every notification from the nRF reaches it; if it writes `0x0000`, it unsubscribes. In the nRF Connect app it is the button with the three downward arrows.

### 7.6 MTU: how much fits in a message

- The **ATT_MTU** is the maximum size of an ATT message. By default it is **23 bytes**, 3 of which are header (opcode and handle), so **20 bytes of data** fit.
- **Our packet is 24 bytes**, so it does not fit with the default MTU: D3 asks for an MTU of at least 27.
- After connecting, both sides negotiate a larger one (*MTU exchange*): each one says the maximum it supports and the smaller of the two is used.
- It must not be confused with **Data Length Extension** (DLE), which is the size of the Link Layer radio frame: 27 bytes by default and up to 251. If an ATT message does not fit in one frame, L2CAP splits it into several. With DLE, our packet travels in a single frame.

### 7.7 Security: pairing, encryption and bonding

**Without security, BLE encrypts nothing:** anyone with a phone and nRF Connect could connect, read the posture data (which D3 treats as health data) and send commands. Also, someone nearby with a *sniffer* could capture the traffic.

**Pairing:** both devices agree on a key to encrypt the link. The **SMP** layer handles it. There are two generations:

- **LE Legacy Pairing (BLE 4.0/4.1):** the key is derived from a value that an attacker listening to the pairing can break. **It must not be used.**
- **LE Secure Connections (BLE 4.2+):** uses **ECDH** with the P-256 curve. Each side generates a public and private key pair, they exchange the public ones and both compute the same secret without it ever travelling over the air. Even if someone listens to the whole pairing, they cannot obtain the key. It is what D3 asks for.

**Authentication: am I talking to who I think?** ECDH protects against eavesdroppers, but not against an attacker who gets **in the middle** (*man-in-the-middle*, MITM) and acts as the "device" towards the phone and as the "phone" towards the device. To prevent it, the user must confirm something the attacker cannot see. The method depends on what each device has (its **I/O capabilities**):

| Method | What the user does | Protects against MITM? |
|---|---|---|
| Just Works | Nothing | **No** |
| Numeric Comparison | Checks that both devices show the same 6-digit number | Yes (both need a screen) |
| **Passkey Entry** | One shows a 6-digit code and the user types it into the other | **Yes** |
| Out of Band (OOB) | The key is exchanged by other means, for example NFC | Yes |

**Security levels** (LE mode 1):
- Level 1: no security.
- Level 2: encrypted but not authenticated (Just Works).
- Level 3: encrypted and authenticated, with *legacy pairing*.
- **Level 4: encrypted and authenticated with LE Secure Connections.** It is the one we use.

**Encryption:** with the agreed key, the Link Layer encrypts every packet with **128-bit AES-CCM**. Besides encrypting, CCM adds an integrity code (MIC), so a modified packet is discarded.

**Bonding:** it means **storing** the keys after pairing. On the next connection, both devices simply reactivate encryption with the stored key, without repeating the pairing or asking for the code again.

**Privacy (resolvable private addresses, RPA):**
- If a device always advertises with the same address, anyone can track the person wearing it.
- With privacy, the address changes periodically (every 15 min by default). Only paired devices, which have the IRK key exchanged during bonding, can recognise that it is the same one.

**Characteristic permissions:** each GATT attribute declares which security level it requires. If the phone tries to read or write without meeting it, the server answers with an error (*Insufficient Authentication*). Phones react to that error by starting pairing automatically.

---

## 8. BLE in CorPost

### 8.1 The full flow

1. The nRF boots and **advertises** as "CorPost", with the service UUID.
2. The app **scans**, finds it by filtering on the UUID and **connects**.
3. The nRF requests **security level 4**:
   - **First time:** **pairing** starts. The nRF shows a 6-digit code (over RTT in the PoC), the user types it on the phone and the **bond** is created.
   - **Following times:** encryption is reactivated with the stored key, without asking anything.
4. The nRF requests an **MTU** of 247 and the phone answers with its own. It only needs to be ≥ 27.
5. The app **discovers** the service and its characteristics.
6. The app **writes the UTC time** to the **Time** characteristic, because the nRF has no real-time clock.
7. The app **subscribes** (CCCD) to **Reading**.
8. Every interval, the nRF measures and sends a **notification** with the 24 B packet.
9. If the user changes the settings, the app **writes** to **Command**: interval, tolerance, recalibrate or vibration.
10. If the connection is lost (**supervision timeout**), the nRF keeps measuring and vibrating, stores the readings in the **buffer** and advertises again. On reconnection steps 3-7 are repeated and the nRF sends everything accumulated in a burst.

### 8.2 GAP: advertising and connection

| Element | Value | Where |
|---|---|---|
| Role | Peripheral, 1 connection at most | `CONFIG_BT_PERIPHERAL`, `CONFIG_BT_MAX_CONN=1` |
| Name | `CorPost` | `CONFIG_BT_DEVICE_NAME` |
| Advertising data | *Flags* (3 B) + 128-bit service UUID (18 B) + name (9 B) = 30 of 31 B | `ad[]` in [ble.c](src/ble.c) |
| Advertising interval | 100-150 ms (`BT_LE_ADV_CONN_FAST_2`) | `adv_work_handler` |
| Preferred connection parameters | Interval 100-200 ms, latency 4, *supervision timeout* 4 s | `CONFIG_BT_PERIPHERAL_PREF_*` in [prj.conf](prj.conf) |

- **About the connection parameters:** with latency 4, the nRF can skip up to 4 meetings in a row if it has nothing to send. The timeout must be greater than `(1 + latency) × interval × 2` = 5 × 200 ms × 2 = 2 s, and 4 s meets it.
- **The phone decides:** Zephyr requests these parameters automatically 5 s after connecting, but the phone may not accept them. The real values appear in RTT (`BLE: updated parameters ...`) and must be written down (section 8.7).
- **After a disconnection** it advertises again automatically, in the `recycled` *callback*, which is called when the previous connection has been released.

### 8.3 Implemented security

| Measure | How | Configuration |
|---|---|---|
| **LE Secure Connections only** | *Legacy pairing* is rejected | `CONFIG_BT_SMP_SC_ONLY=y` |
| **Authenticated (anti-MITM) with passkey** | The nRF has a "screen" (RTT) and no keyboard, so its I/O capability is *DisplayOnly* and the method is Passkey Entry: the nRF generates a random 6-digit code and the user types it on the phone. **Just Works is rejected** | `auth_passkey_display` in [ble.c](src/ble.c) |
| **Level 4 on the whole service** | All the characteristics (and the CCCD) have `*_AUTHEN` permissions. Without pairing it is not possible to read, write or subscribe | `BT_GATT_PERM_*_AUTHEN` |
| **The nRF requests security as soon as it connects** | Pairing starts without waiting for the app to touch a characteristic | `bt_conn_set_security(conn, BT_SECURITY_L4)` in `connected` |
| **Double check before sending** | It only notifies if the link has level ≥ 4. This way, a paired phone that reconnects receives no data until encryption has been reactivated | `link_ready` |
| **Persistent bonding** | The keys are stored in the `storage` partition of the flash and survive resets and reflashes | `CONFIG_BT_SETTINGS`, `CONFIG_NVS` |
| **A single paired phone** | D3 asks for a single link with a single edge. A second phone cannot pair until the current bond is deleted with **Button 2** | `CONFIG_BT_MAX_PAIRED=1` |
| **Privacy** | The nRF advertises with a random address that changes every 15 min. The paired phone recognises it thanks to the IRK | `CONFIG_BT_PRIVACY=y` |
| **Integrity** | Over the air, the AES-CCM MIC. In addition, the CRC-16 of the packet detects errors between the firmware and the app, for example when decoding | 24 B packet |

**Limitations and decisions of the PoC:**
- **The passkey is shown over RTT.** In a real product without a screen, the options would be:
  - a **fixed passkey printed** on the device (weaker: if someone sees it once, they know it forever);
  - **OOB over NFC** (the nRF52832 has NFC);
  - an **LED or vibration** that signals the code.
- **Anyone can connect**, although they cannot pair or read anything. As only one connection is allowed, a connected intruder would block the legitimate phone (denial of service). An improvement would be, once paired, to accept connections only from the bonded phone (advertising filter list).
- **There is no signed firmware update.** D3 mentions it as future work.

### 8.4 GATT: the CorPost service

Base UUID, randomly generated: `bd5fXXXX-319b-420e-ae78-678d1c7cf46d`.

| Element | UUID | Property | Permission | Content |
|---|---|---|---|---|
| **CorPost service** | `bd5f0001-319b-420e-ae78-678d1c7cf46d` | — | — | — |
| **Reading** | `bd5f0002-319b-420e-ae78-678d1c7cf46d` | Notify | CCCD: authenticated read/write | 24 B packet (8.5) |
| **Command** | `bd5f0003-319b-420e-ae78-678d1c7cf46d` | Write | Authenticated write | Opcode (1 B) + parameter (0-2 B) |
| **Time** | `bd5f0004-319b-420e-ae78-678d1c7cf46d` | Write | Authenticated write | uint32 LE, UTC seconds since 1970 |
| **Device ID** | `bd5f0005-319b-420e-ae78-678d1c7cf46d` | Read | Authenticated read | 16 uppercase ASCII hex characters (8 B) |

**Device ID:** it is the unique factory identifier of the chip (`FICR->DEVICEID`, 64 bits), read with `hwinfo_get_device_id()` (`CONFIG_HWINFO=y`). It is the same from any phone. The app reads it after pairing and registers it in the backend with `PUT /me/device {"device_id": "..."}`; the backend validates it (`^[0-9A-F]{16}$`) and it is unique per user. It is also printed over RTT on boot (`BLE: device ID = ...`).

Each characteristic also has a **CUD** descriptor with its name, so that nRF Connect shows it. It is public because it holds no data.

**Commands** (Command characteristic; all values in little-endian):

| Opcode | Command | Parameter | Example (bytes in hex) | Validation |
|---|---|---|---|---|
| `0x01` | Measurement interval | uint16, seconds | `01 1E 00` = 30 s; `01 B4 00` = 180 s | 5-3600 s |
| `0x02` | Tolerance | uint8, degrees | `02 0A` = 10° | 1-90° |
| `0x03` | Recalibrate (0°) | none | `03` | — |
| `0x04` | Vibration | uint8: 0 = off, 1 = on | `04 00` = disable | 0 or 1 |

- **If the command is not valid**, the write fails with an ATT error and the app receives it as a *write* error:
  - unknown opcode or value out of range: *Value Not Allowed*, 0x13;
  - wrong length: *Invalid Attribute Length*, 0x0D.
- **When they are applied:**
  - The interval affects the wait in progress.
  - The tolerance is applied from the next window.
  - Recalibrate interrupts the wait and starts in less than 100 ms. If it arrives during a measurement window, it starts when that window ends.
- **What vibration off does not do:** it only disables the bad posture warning. The calibration confirmation pulse remains.
- **None of this is stored in flash:** on reboot the values in [config.h](src/config.h) are restored. The app should resend the settings on connection.

**Time:** the app writes the phone's UTC time (4 B, LE) on every connection. The nRF stores the pair (received time, uptime at that moment) and from then on computes `time = received_time + (reading_uptime − reception_uptime)`. The uptime is counted by the chip's RTC, which keeps running without a connection.

### 8.5 The reading packet (24 B)

| Offset | Field | Type | Content in the firmware |
|---|---|---|---|
| 0-5 | Acceleration X, Y, Z | 3 × int16 | Window mean, in **mg** (1 LSB = 1 mg, includes gravity) |
| 6-11 | Angular velocity X, Y, Z | 3 × int16 | Window mean, in **1/16 °/s** (BNO055 LSB): divide by 16 |
| 12-15 | Angle | float32 IEEE-754 | Degrees relative to the calibration. **0 if the state is INVALID** |
| 16 | State | uint8 | 0 = OK, 1 = BAD, 2 = INVALID (bits 2-7 are 0) |
| 17 | Battery | uint8 | **0xFF = not available** (the PoC runs on USB). In the product, 0-100 % |
| 18-21 | Timestamp | uint32 | UTC seconds at the end of the window |
| 22-23 | CRC | uint16 | **CRC-16/CCITT-FALSE** of bytes 0-21 |

- **Everything is little-endian.**
- **The CRC** uses polynomial 0x1021, initial value 0xFFFF, no reflection and no final XOR. To check an implementation: the CRC of the ASCII string `"123456789"` must be **0x29B1**. In the firmware it is Zephyr's `crc16_itu_t(0xFFFF, ...)`.
- **The D3 example (section 5.4 of the base document)** sets `batt_pct: 100`. With the PoC 255 will arrive, and the app must treat it as "no data".

Decoding in the app (JavaScript/TypeScript):

```js
function crc16ccittFalse(bytes) {          // bytes: Uint8Array
  let crc = 0xFFFF;
  for (const b of bytes) {
    crc ^= b << 8;
    for (let i = 0; i < 8; i++)
      crc = (crc & 0x8000) ? ((crc << 1) ^ 0x1021) & 0xFFFF : (crc << 1) & 0xFFFF;
  }
  return crc;
}

function decodeReading(buf) {             // buf: 24 B ArrayBuffer
  if (buf.byteLength !== 24) return null;
  const v = new DataView(buf);
  if (crc16ccittFalse(new Uint8Array(buf, 0, 22)) !== v.getUint16(22, true)) return null;
  const batt = v.getUint8(17);
  return {
    acc_mg:  [v.getInt16(0, true), v.getInt16(2, true), v.getInt16(4, true)],
    gyr_dps: [v.getInt16(6, true) / 16, v.getInt16(8, true) / 16, v.getInt16(10, true) / 16],
    angle_deg: v.getFloat32(12, true),
    status: ["OK", "BAD", "INVALID"][v.getUint8(16) & 0b11],
    batt_pct: batt <= 100 ? batt : null,
    ts: v.getUint32(18, true),
  };
}
```

### 8.6 The circular buffer

- **Everything goes through the buffer:** each reading is first stored in the 50-entry buffer (`ble_submit`) and then sending is attempted (`ble_flush`). If it is sent, it leaves the buffer; if not, it stays.
- **When it is sent:** only with the link **ready**, that is:
  - there is a connection;
  - security is level 4;
  - the app is subscribed to Reading;
  - the MTU is ≥ 27;
  - **the time has been received**. Without the time, the timestamp would be 0 and the app, which deduplicates by `(device_id, timestamp)`, would discard all readings but one.
- **Burst on reconnection:** while waiting for the next interval, the loop calls `ble_flush` every 100 ms. As soon as the link is ready, the burst with everything pending goes out. The stack only has 3 send buffers, so in the middle of the burst `bt_gatt_notify` **waits** for one to be freed: the burst advances at the pace of the link and the main thread is busy meanwhile. If the connection drops halfway, `bt_gatt_notify` returns an error, the reading stays in the buffer and is retried on the next connection.
- **Full buffer:** the oldest reading is overwritten (D3) and RTT reports it. The app sees the gap in the timestamps.
- **The uptime is stored, not the UTC time:** this way, readings taken **before** the app writes the time (for example, after rebooting the nRF with no phone nearby) get their correct timestamp when the time arrives.
- **The buffer is in RAM**, so it is lost if the nRF reboots (base document, section 8).
- **Coverage:** with 50 readings, the disconnection that can be covered depends on the interval. With 15 s it is 12.5 min; with 3 min, 2.5 h.

### 8.7 Test guide with nRF Connect (phone)

You need:
- the **nRF Connect for Mobile** app (Android or iOS);
- the DK connected to the PC with the RTT viewer open, because that is where the pairing code appears.

1. **Advertising.** "CorPost" appears in the *Scanner* tab. Write down the RSSI, the advertising interval shown by the app and the service UUID.
2. **Connect.** Press *Connect*:
   - RTT shows `BLE: connected to ...` and `PAIRING CODE: xxxxxx`.
   - The phone asks for a code: type that one.
   - RTT must show `BLE: security level 4` and `BLE: pairing complete, bond saved to flash`.
3. **MTU and parameters.** RTT shows `BLE: MTU updated tx=… rx=…` and, after 5 s, `BLE: updated parameters interval=… latency=… timeout=…`. Write them down.
4. **Service.** Open the unknown service `bd5f0001-…`. Reading, Command, Time and Device ID must appear with their names.
5. **Time.** On Time, press the write arrow:
   - Choose *UINT32* (or *BYTE ARRAY* in little-endian).
   - Write the current UTC time in seconds. It can be obtained, for example, at epochconverter.com or with `python -c "import time;print(int(time.time()))"`.
   - RTT shows `BLE UTC time = …`.
6. **Notifications.** On Reading, press the three-arrow button. After the next measurement a 24 B value arrives and RTT shows `BLE: 1 reading(s) sent, 0 pending`. Check the bytes with the table in section 8.5 (or with `decodeReading`).
7. **Commands.** On Command, write in hexadecimal:
   - `011E00`: 30 s interval;
   - `020A`: 10° tolerance;
   - `03`: recalibrate;
   - `0400`: vibration disabled.

   Each one must appear in RTT and be noticeable in the behaviour. Also try an invalid one, such as `09`: the phone must show an error.
8. **Security.**
   - With another phone (or after deleting the pairing on the phone), try to subscribe or write without pairing: it must fail.
   - With a bond already stored, a second phone cannot pair. RTT shows `BLE: pairing failed` and the Button 2 hint.
9. **Disconnection and buffer.**
   - Disconnect (or move away, or turn off the phone's Bluetooth) for several measurements. RTT shows `BLE: link not ready, N reading(s) in the buffer`.
   - Reconnect, write the time and subscribe: the burst with the N readings must arrive, with timestamps spaced according to the interval.
   - Also check that it **does not ask for the code again** (bonding).
10. **Evidence.** Take screenshots on the phone and save the RTT log: they are useful for the individual deliverable and to fill in section 4 of the base document.

**If it was paired and then the pairing was deleted only on the phone**, the nRF still keeps the old bond and will reject the "new" phone. Press Button 2 on the DK to delete it and pair again.
