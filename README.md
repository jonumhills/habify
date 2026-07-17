# Habify

A local-first habit tracking app built with React Native + Expo SDK 56. Track daily practice, focus sessions, medicine, exercise, and challenges — all in one place.

---

## Prerequisites

| Tool | Version | Install |
|---|---|---|
| Node.js | 18+ | https://nodejs.org |
| npm | 9+ | bundled with Node |
| Expo CLI | latest | `npm i -g expo-cli` |
| EAS CLI | 14+ | `npm i -g eas-cli` |
| Xcode | 15+ | Mac App Store (iOS only) |
| Android Studio | latest | https://developer.android.com/studio (Android only) |

---

## Setup

```bash
# 1. Clone the repo
git clone <your-repo-url>
cd habify

# 2. Install dependencies
npm install

# 3. Create your environment file
cp .env.example .env.local   # or create .env.local manually
```

Add the following to `.env.local` (required if using Supabase auth):

```
EXPO_PUBLIC_SUPABASE_URL=https://gqymduzotguxyakwozhe.supabase.co
EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_XNL3BIMMV8jFt4XYv4Mo-Q_0uMCFOCi
```

> The app works fully without Supabase — it falls back to local-only mode automatically if the keys are not set.

---

## Run in Development

### iOS Simulator (Mac only)

```bash
npx expo run:ios
```

### Android Emulator

```bash
npx expo run:android
```

### Expo Go (quick preview, limited native features)

```bash
npx expo start
```

Then scan the QR code with the Expo Go app on your phone. Note: push notifications and some native modules require a development build instead of Expo Go.

### Development build on a real device

```bash
# Build the dev client APK / IPA once
eas build --profile development --platform android   # or ios

# Then start the dev server
npx expo start --dev-client
```

---

## Build an APK (Android)

### Option A — EAS Cloud Build (recommended)

```bash
# Log in to your Expo account
eas login

# Build a preview APK (internal distribution)
eas build --profile preview --platform android
```

EAS will print a download link when the build finishes. Install it on any Android device by opening that link in the device browser and enabling "Install from unknown sources" in Settings → Security.

### Option B — Local Build

Requires Android Studio and a configured SDK.

```bash
# Generate native Android project
npx expo prebuild --platform android --clean

# Build debug APK locally
cd android && ./gradlew assembleDebug

# Output: android/app/build/outputs/apk/debug/app-debug.apk
```

Copy the APK to your device via USB or send it to yourself, then open it to install.

---

## Build for iOS

### TestFlight / Ad Hoc (requires Apple Developer account)

```bash
eas build --profile preview --platform ios
```

### App Store

```bash
eas build --profile production --platform ios
eas submit --platform ios
```

---

## Install APK on Android Device

1. Transfer the `.apk` file to your Android device (USB, email, or the EAS download link).
2. On the device go to **Settings → Apps → Special app access → Install unknown apps**.
3. Allow your browser or file manager to install APKs.
4. Tap the `.apk` file and press **Install**.

---

## Project Structure

```
app/
  _layout.tsx          # Root layout — auth + onboarding routing
  onboarding.tsx       # 3-slide onboarding (shown once on first launch)
  sign-in.tsx          # Magic link / email auth
  (tabs)/
    today.tsx          # Dashboard — summary of all 5 habit types
    index.tsx          # Daily Practice scoring
    focus.tsx          # Pomodoro focus timer
    habits.tsx         # Merged: Challenges / Exercise / Medicine
    analytics.tsx      # Charts, heatmap, streaks

components/
  challenge/           # ChallengeCard, AddChallengeModal (2-step wizard)
  exercise/            # ExerciseCard, AddExerciseModal, settings
  medicine/            # MedicineCard, AddMedicineModal
  practice/            # PracticeCard, ScorePicker
  shared/              # HistoryCalendar

constants/
  Colors.ts            # Design tokens
  Typography.ts        # Type scale

utils/
  db.ts                # AsyncStorage CRUD wrappers
  supabase.ts          # Supabase client (optional)
  notifications.ts     # Expo Notifications scheduling
  dateUtils.ts         # Date helpers
```

---

## EAS Build Profiles

| Profile | Purpose | Output |
|---|---|---|
| `development` | Dev client with hot reload | APK (Android) / IPA (iOS) |
| `preview` | Internal testing | APK (Android) / IPA (iOS) |
| `production` | App Store / Play Store | AAB (Android) / IPA (iOS) |

---

## Notifications

The app schedules local push notifications for:
- **Challenges** — interval or set-time reminders
- **Medicine** — daily reminder times per medicine
- **Exercise** — configurable interval during a time window

Notifications are entirely local (no server). They are rescheduled whenever you save a habit.
