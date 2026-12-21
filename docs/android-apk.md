# Building the Android APK on GitHub

`.github/workflows/android-apk.yml` builds an installable release APK on GitHub's
runners. No Expo account or local Android Studio is needed. A build takes about
20–30 minutes.

The deployed backend for this project is **https://releafnet.sksuccs.com**.
Use that origin as `API_URL` for installed APKs. The repository variable is
configured to this address. The API URL is embedded at build time, so an older
APK pointing to a LAN address needs to be rebuilt and updated on the phone.

## One-time setup

In the GitHub repository: **Settings → Secrets and variables → Actions**.

### Variables tab (visible values)

| Name | Required | Value |
|---|---|---|
| `API_URL` | **yes** | Public origin of the Laravel backend, without `/api/v1`, e.g. `https://api.reliefnet.example`. `localhost` / `10.0.2.2` do not work on a phone. The build stops if this is missing. |
| `ROUTING_URL` | no | Self-hosted OSRM server for evacuation routes. Empty uses the public demo server (development only). |
| `BARANGAY_HOTLINE` | no | Fallback hotline when a barangay has none on record. |
| `EAS_PROJECT_ID` | no | Needed for push notifications (`npx eas-cli init`). |
| `GOOGLE_CLIENT_ID` | no | Google sign-in (the backend does not accept it yet). |
| `SENTRY_ORG`, `SENTRY_PROJECT` | no | Only with `SENTRY_AUTH_TOKEN`, to upload source maps. |

### Secrets tab (hidden values)

| Name | Required | Value |
|---|---|---|
| `GOOGLE_MAPS_API_KEY` | recommended | Key with "Maps SDK for Android" enabled. Without it the map screens show a static illustration. |
| `SENTRY_DSN` | no | Crash reporting. |
| `SENTRY_AUTH_TOKEN` | no | Source map upload. Without it the upload is skipped. |
| `ANDROID_KEYSTORE_BASE64` | for Play Store | Release keystore, base64-encoded (see below). |
| `ANDROID_KEYSTORE_PASSWORD` | with keystore | Keystore password. |
| `ANDROID_KEY_ALIAS` | with keystore | Key alias, e.g. `reliefnet`. |
| `ANDROID_KEY_PASSWORD` | with keystore | Key password. |

Without the four keystore secrets the APK is signed with the project's debug key. It
installs and runs fine for testing, but it cannot be uploaded to Google Play.

### Creating a release keystore

Do this once and **back the file and passwords up somewhere safe**. If the keystore
is lost, installed copies can never be updated with the same app identity.

```bash
keytool -genkeypair -v -keystore reliefnet-release.jks -alias reliefnet \
  -keyalg RSA -keysize 2048 -validity 10000
# macOS / Linux:
base64 -w0 reliefnet-release.jks   # paste the output into ANDROID_KEYSTORE_BASE64
# Windows PowerShell:
[Convert]::ToBase64String([IO.File]::ReadAllBytes("reliefnet-release.jks")) | Set-Clipboard
```

Never commit the `.jks` file (`*.jks` is gitignored).

## Building

- **Any time:** Actions → **android-apk** → **Run workflow**. Type the backend
  address into **Backend URL** (leave it blank to use the `API_URL` variable).
  Optionally add `x86_64` to the architectures to test on a desktop emulator.

### Testing on the same Wi-Fi (backend on your PC)

1. Find the PC's Wi-Fi IP (`ipconfig` → "Wireless LAN adapter Wi-Fi" → IPv4), e.g. `192.168.1.108`.
2. Start the backend so other devices can reach it:
   `php artisan serve --host=0.0.0.0 --port=8001` (in `disasterRelief`).
3. Allow port 8001 through Windows Firewall when Windows asks (Private networks).
4. Check from the phone's browser: `http://192.168.1.108:8001/api/v1/health` should load.
5. Run the workflow with Backend URL `http://192.168.1.108:8001`.

The IP is assigned by the router and can change; if the app stops connecting,
check the IP again and rebuild with the new one.
- **Release:** push a tag, e.g. `git tag v1.0.0 && git push origin v1.0.0`. The
  APK is also attached to a GitHub Release.

When the run finishes, download the APK from the run's **Artifacts** section (kept
for 30 days). Each build gets a higher `versionCode` (the run number), so a newer
APK installs over an older one, as long as both are signed with the same key.

## Installing on a phone

Copy the APK to the phone and open it, allowing "Install unknown apps" for the file
manager or browser when asked. Or, over USB: `adb install -r reliefnet-….apk`.
