# Virtual Air Guitar — Android APK Guide

**Tagline:** Move Your Hands. Create Your Music.  
**Developer:** Ankit Yadav  
**Android Package ID:** `com.ankityadav.virtualairguitar`  
**Version:** `1.0.0` (`versionCode 1`)

Virtual Air Guitar is an offline-capable, two-hand AI gesture musical instrument built with React, TypeScript, Vite, Web Audio API synthesis, MediaPipe Hand Landmarker, and Capacitor Android.

---

## Features Preserved in the Android APK

- **Real-time Two-Hand MediaPipe Tracking:** Local `hand_landmarker.task` and WebAssembly runtime bundled inside the APK (`android/app/src/main/assets/public/mediapipe/`).
- **Independent Two-Hand Music Control:** Left Hand drives Channel A (Cyan); Right Hand drives Channel B (Magenta) simultaneously with polyphonic playback.
- **Built-In Web Audio Synthesis:** Karplus-Strong plucked acoustic, electric, and clean electric guitars plus Piano, Synthesizer, Ambient Synth, and Soft Strings with stereo panning and reverb.
- **Neon Canvas Visuals:** Fingertip lasers, movement trails, particle bursts, shockwaves, and floating musical notes.
- **Native Android Polish:** Runtime `CAMERA` permission handling (no microphone permission requested), dark status/navigation bars, portrait & landscape rotation support, and hardware back-button confirmation during active play.
- **100% Offline Capable:** Works without internet or any AI API key after installation.

---

## Build & Install the APK Using Only Your Android Phone

You do **not** need a laptop, Android Studio, or Termux. GitHub Actions compiles the APK in the cloud for free.

### Step 1: Download the Project from Google AI Studio
1. In Google AI Studio on your Android phone, tap the **Download / Export** project icon to download the project `.zip` file.
2. Open your phone's **Files** app, find the downloaded `.zip` in **Downloads**, and tap **Extract** into a clean folder.

### Step 2: Upload the Project to GitHub from Chrome
1. Open **Chrome** on your Android phone and go to [https://github.com](https://github.com) (sign in to your account).
2. Tap **Chrome's ⋮ menu** and turn on **Desktop site** (this makes file/folder uploading much easier on mobile).
3. Tap **+** (top right) → **New repository**.
4. Name it `virtual-air-guitar`, choose Public or Private, and tap **Create repository** (leave "Add a README" unchecked).
5. On the new empty repository page, tap **uploading an existing file**.
6. Select and upload the project files and folders from your extracted folder:
   - `src/`
   - `public/` (includes `mediapipe/models/hand_landmarker.task` and `mediapipe/wasm/`)
   - `android/` (includes `gradlew`, `gradle/`, `app/`, `build.gradle`, etc.)
   - `.github/` (includes `.github/workflows/android-build.yml`)
   - `capacitor.config.ts`, `index.html`, `metadata.json`, `package.json`, `package-lock.json`, `tsconfig.json`, `vite.config.ts`, `.gitignore`, `README.md`
   - *(Tip: Skip `node_modules/` and `dist/` when uploading — GitHub Actions installs `node_modules` and builds `dist` automatically! Also make sure hidden folders `.github` and `.gitignore` are visible in your file picker by enabling "Show hidden files" in your Android Files app.)*
7. Scroll down and tap **Commit changes** on branch `main`.

> **Alternative (if using GitHub Mobile / Web editor):** If your file manager hides `.github/`, open your repo in GitHub mobile/Chrome → **Add file → Create new file**, type `.github/workflows/android-build.yml`, and paste the workflow file contents directly.

### Step 3: Run the APK Build on GitHub Actions
1. Open your repository on GitHub and tap the **Actions** tab.
2. If prompted that workflows aren't enabled, tap **I understand my workflows, go ahead and enable them**.
3. Tap **Build Android APK** on the left.
4. Tap **Run workflow** → confirm branch `main` → tap **Run workflow**.
5. Wait ~3–5 minutes for **Build Debug APK** to show a green checkmark.

### Step 4: Download the APK Artifact
1. Tap the completed **Build Android APK** workflow run.
2. Scroll down to the **Artifacts** section.
3. Tap **`virtual-air-guitar-debug-apk`** to download it to your phone.
4. *(GitHub wraps artifacts inside a `.zip` download.)* Open your phone's **Files** app → **Downloads** → tap `virtual-air-guitar-debug-apk.zip` → **Extract**. Inside you will see **`app-debug.apk`**.

### Step 5: Install on Your Android Phone
1. Tap **`app-debug.apk`** in your Files app.
2. If Android asks *"For your security, your phone is not allowed to install unknown apps from this source"*:
   - Tap **Settings** in the popup.
   - Turn ON **Allow from this source** (for Files or Chrome).
   - Tap **Back** and tap **Install**.
3. If Google Play Protect asks *"App isn't recognized"* because it is a debug APK, tap **More details → Install anyway**.
4. Open **Virtual Air Guitar** from your home screen or app drawer!

---

## First Launch Tips on Android

1. Tap **Start Playing** on the Welcome screen.
2. When Android asks **"Allow Virtual Air Guitar to take pictures and record video?"**, tap **While using the app**.
3. Tap **Start Audio** (or **Notes & Test → Test Both Hands Sound**) once to unlock Android WebView audio output.
4. Hold both hands in front of the camera—Left Hand appears in **Cyan** (Channel A) and Right Hand appears in **Magenta** (Channel B).

---

## Updating Version Numbers for Future Releases

To ship an update without losing user data or replacing the app identity:
- **Never change** `applicationId` (`com.ankityadav.virtualairguitar`) in `capacitor.config.ts` and `android/app/build.gradle`.
- Open `android/app/build.gradle` and increment:
  - `versionCode` by `+1` (e.g., `1` → `2` → `3` — required by Android & Google Play for every update)
  - `versionName` (e.g., `"1.0.0"` → `"1.1.0"`)

---

## Optional: Signed Release APK & Play Store AAB

The workflow includes an optional `build-release-optional` job that builds:
- `android/app/build/outputs/apk/release/app-release.apk`
- `android/app/build/outputs/bundle/release/app-release.aab`

If you do not add signing secrets, the workflow safely skips release signing and still builds `virtual-air-guitar-debug-apk`.

To enable signed release builds in **GitHub Repository → Settings → Secrets and variables → Actions → New repository secret**, add:
- `ANDROID_KEYSTORE_BASE64`: Base64-encoded contents of your `.jks` / `.keystore` file.
- `ANDROID_KEYSTORE_PASSWORD`: Your keystore password.
- `ANDROID_KEY_ALIAS`: Your key alias name.
- `ANDROID_KEY_PASSWORD`: Your key password.

---

## Troubleshooting

- **Camera stays black or shows "Camera permission denied":** Open Android **Settings → Apps → Virtual Air Guitar → Permissions → Camera** and set it to **Allow only while using the app**, then tap **Retry Camera**.
- **No sound when hands move:** Android WebView requires a tap to start `AudioContext`. Tap **Start Audio** in the bottom bar and verify with **Test Both Hands Sound**. Check that your phone's media volume is turned up and **Mute** is off.
- **GitHub Actions failed at `npm ci`:** Make sure `package-lock.json` was uploaded alongside `package.json`.
- **Workflow didn't appear under Actions:** Verify `.github/workflows/android-build.yml` is located exactly in `.github/workflows/` on your `main` branch.
- **Hands lag on older phones:** Lower **FX Intensity** or **Particle Density** in **Settings**, or turn off **FX** during fast playing.
