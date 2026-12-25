# CorPost Mobile — Frontend (`SW/frontend`)

**CorPost** mobile application built with **React Native**, **Expo Router**, **TypeScript**, and **NativeWind (Tailwind CSS)** for BLE connection with the wearable device, real-time posture visualization, history, and recommendations.

---

## Prerequisites

* **Node.js** and **npm**
* **Expo CLI / EAS CLI** (`npm install -g eas-cli` or using `npx eas`)
* An [Expo](https://expo.dev) account to generate cloud development builds (`eas build`)
* **Android SDK Platform-Tools (`adb`)** if you plan to debug via USB on Windows (`winget install Google.PlatformTools`)

---

## Installation

```bash
cd SW/frontend
npm install
```

To verify that TypeScript is configured properly:

```bash
npx tsc --noEmit
```

*(If you use VS Code on Windows and just installed dependencies, reload/restart the editor window if it still shows stale `expo/tsconfig.base` warnings.)*

---

## EAS Project ID Configuration (important for builds)

This project uses dynamic configuration in **`app.config.js`** so each developer can build with their own Expo **`projectId`** **without modifying `app.json`** in Git.

`app.config.js`:

```js
const appJson = require('./app.json');

module.exports = {
  expo: {
    ...appJson.expo,
    extra: {
      ...appJson.expo.extra,
      eas: {
        ...appJson.expo.extra?.eas,
        projectId:
          process.env.EAS_PROJECT_ID ||
          appJson.expo.extra?.eas?.projectId ||
          '24d65334-bb0b-4d19-a3c5-c74f6a2b8c04',
      },
    },
  },
};
```

### 1. How to get your own `projectId`

If you try to run `eas build` with someone else's `projectId` without permissions on their account/organization, you will get an `Entity Not Authorized` error. To use your own:

1. Sign in at [expo.dev](https://expo.dev) (and check your active CLI user with `eas whoami`).
2. Create a new project in your account or team (click **New project**, e.g., `corpost-mobile`).
3. Optionally, under **Settings → GitHub**, connect your fork/repo and set **Base directory** to `/SW/frontend`.
4. Open **Project details** or **Settings** for the project and copy the **ID** (UUID formatted as `xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx`).
   * *Alternative from the terminal (if not using `app.config.js`):* run `eas init`, though with dynamic config `eas init` cannot automatically write to `app.config.js`.

### 2. Create the local `.env` file

In the root of `SW/frontend/`, create a `.env` file (make sure it is listed in `.gitignore` so it is not committed to the repository):

```env
EAS_PROJECT_ID=your-project-id-here
EXPO_PUBLIC_API_URL=http://localhost:8000
```

* **`EXPO_PUBLIC_API_URL`** defines the base URL of the backend API used by the app (change port `8000` if your FastAPI server listens on a different port).
* When debugging on an **Android device via USB with `adb reverse`**, keep `http://localhost:8000`.
* When debugging over **Wi-Fi (same local network)** without `adb reverse`, replace `localhost` with your PC's local IP address (e.g., `http://192.168.1.50:8000`).
* Restart Expo (`npx expo start --dev-client -c`) whenever you change `EXPO_PUBLIC_*` variables.

> **Note:** Node/Expo do not always load `.env` automatically before EAS CLI evaluates `app.config.js`. Set `EAS_PROJECT_ID` in your system/session **and** in the Expo web dashboard for EAS Build as well.

### 3. Add the environment variable on the Expo web dashboard (EAS Build)

When using `app.config.js` with `EAS_PROJECT_ID`, cloud EAS Builds need access to that variable when evaluating the project; otherwise it may fall back to the ID in `app.json` and fail with a *config mismatch* error.

1. Go to [expo.dev](https://expo.dev) and open your project (`corpost-mobile`).
2. Navigate to **Environment variables**.
3. Create a new variable:
   * **Name:** `EAS_PROJECT_ID`
   * **Value:** `your-project-id-here`
   * **Visibility:** `Plain text`
   * **Environments:** check `development` (and `preview` / `production` if you use them).
4. Save/add the variable before starting the build.

*(Alternative in `eas.json`: add `"env": { "EAS_PROJECT_ID": "your-project-id-here" }` inside the corresponding build profile.)*

### 4. Set `EAS_PROJECT_ID` on your machine

#### Windows (PowerShell)

**For the current terminal session only** (cleared when you close the window):

```powershell
$env:EAS_PROJECT_ID = "your-project-id-here"
```

**Permanently for your Windows user** (so you do not have to set it every time):

```powershell
[Environment]::SetEnvironmentVariable("EAS_PROJECT_ID", "your-project-id-here", "User")
```

After running the permanent command, **close and reopen** your terminal (or editor).

**Verify it was saved:**

```powershell
[Environment]::GetEnvironmentVariable("EAS_PROJECT_ID", "User")
```

#### macOS / Linux (zsh or bash)

**For the current terminal session only:**

```bash
export EAS_PROJECT_ID="your-project-id-here"
```

**Permanently** (add it to `~/.zshrc` on modern macOS or `~/.bashrc` if using bash):

```bash
echo 'export EAS_PROJECT_ID="your-project-id-here"' >> ~/.zshrc
source ~/.zshrc
```

**Verify it was saved:**

```bash
echo $EAS_PROJECT_ID
```

### 5. Verify Expo resolves your ID

```bash
npx expo config --type public --json
```

On Windows (PowerShell), you can filter just the ID:

```powershell
npx expo config --type public --json | Select-String "projectId"
```

---

## Build the Development Build (Android)

```bash
cd SW/frontend
eas whoami
eas build --profile development --platform android
```

---

## Start Metro Bundler & Connect Your Phone

A **Development Build** does not bundle fixed JS inside the APK like a production build: when launched, it needs to connect to the **Metro** dev server. If Metro is not running, you will see `Unable to load script`.

### 1. Start the Metro bundler

```bash
cd SW/frontend
npx expo start --dev-client
```

* If your firewall or network blocks LAN discovery, try `npx expo start --dev-client --tunnel`.

### 2. Connect & verify via USB (Android)

1. Enable **USB debugging** on your phone (*Settings → Developer options → USB debugging*), plug in the cable, and accept the trust prompt on screen.
2. Verify the device is detected and authorized:

```powershell
adb devices
```

*(It should list `<device-id>    device`. If it is empty, check that your cable supports data transfer, verify the USB mode, and run `adb kill-server && adb start-server`.)*

3. Forward the Metro port (`8081`) and the backend API port (`8000`) to your phone, then verify the active reverse tunnels:

```powershell
adb reverse tcp:8081 tcp:8081
adb reverse tcp:8000 tcp:8000
adb reverse --list
```

> **Note:** Reverse tunnels are reset when you unplug the USB cable or restart `adb`, so re-run these commands whenever you reconnect. Make sure the backend server is running and listening on `127.0.0.1:8000` (or `0.0.0.0:8000`).

4. In the CorPost app, tap **Reload** or connect to `http://localhost:8081`.

### 3. Connect & verify via Wi-Fi (same local network)

1. Connect your PC and phone to the **same Wi-Fi network**.
2. Check your PC's local IP address:

```powershell
# Windows (PowerShell)
Get-NetIPAddress -AddressFamily IPv4 | Where-Object { $_.IPAddress -notlike "127.*" -and $_.IPAddress -notlike "169.254.*" } | Select-Object InterfaceAlias, IPAddress
```

```bash
# macOS
ipconfig getifaddr en0
```

3. Verify from your PC that Metro is listening on port `8081`:

```powershell
# Windows (PowerShell)
Test-NetConnection -ComputerName localhost -Port 8081
```

```bash
# macOS
lsof -i :8081
```

4. In `.env`, set `EXPO_PUBLIC_API_URL=http://<your-PC-IP>:8000` (and ensure your firewall allows incoming connections on port `8000`), then restart Expo with `npx expo start --dev-client -c`.
5. In the CorPost app, scan the Metro QR code, tap **Fetch development servers**, or connect manually using `http://<your-PC-IP>:8081`.

---

## Project Structure

```text
SW/frontend/
├── app.json                 # Base Expo configuration
├── app.config.js            # Dynamic configuration (reads EAS_PROJECT_ID)
├── eas.json                 # EAS build profiles
├── global.css / tailwind.config.js
├── tsconfig.json
└── src/
    ├── app/                 # Expo Router routes (thin routes)
    │   ├── _layout.tsx
    │   ├── index.tsx
    │   ├── auth.tsx
    │   ├── select-plan.tsx
    │   ├── setup-ble.tsx
    │   ├── notifications.tsx
    │   ├── weekly-report.tsx
    │   └── (tabs)/          # dashboard, history, ai-coach, settings
    ├── screens/             # Full screens
    ├── components/          # UI grouped by domain (ble, dashboard, history, ai-coach, settings, notifications, auth, onboarding, ui)
    ├── context/             # BleContext.tsx
    ├── hooks/               # State & analytics logic
    ├── services/            # api/ (apiClient, client, authService), storage/tokenStorage, ble/corpostBleService, ai/aiReportService
    ├── constants/           # ble.ts, plan.ts, settings.ts
    ├── types/               # TypeScript contracts
    ├── utils/               # bleCodec.ts
    └── validators/          # authValidators.ts
```

---

## Useful Commands

| Action                               | Command                                                |
| :----------------------------------- | :----------------------------------------------------- |
| Install dependencies                 | `npm install` (or `npm ci`)                        |
| Type-check TypeScript                | `npx tsc --noEmit`                                   |
| View resolved config                 | `npx expo config --type public --json`               |
| Check active Expo user               | `eas whoami`                                         |
| EAS project info                     | `eas project:info`                                   |
| Android dev build                    | `eas build --profile development --platform android` |
| Start Metro (dev client)             | `npx expo start --dev-client`                        |
| List USB devices (`adb`)           | `adb devices`                                        |
| Forward Metro port (8081) over USB   | `adb reverse tcp:8081 tcp:8081`                      |
| Forward backend port (8000) over USB | `adb reverse tcp:8000 tcp:8000`                      |
| List active `adb` forwards         | `adb reverse --list`                                 |
