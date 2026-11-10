# SDK upgrade log (front end)

What changed in `frontend/` while upgrading from Expo SDK 52 to the latest SDK, why, and how each
step was checked. Started 2026-11-10 at the founder's request. Production was **not** changed.

- **Starting point:** `development` @ `d223bed` (local tag `pre-sdk-upgrade-2026-11-10`), where
  `frontend/` was proven program-identical to production (see `docs/CLEANUP_LOG.md`).
- **Goal:** the same app on the latest Expo SDK (58), then a UI polish. No new features.
- **Rules for this work:** `CLAUDE.md`, section "FRONT-END UPGRADE".

## Status

| Stage | What | State |
|---|---|---|
| 1 | SDK 52 → 54 | in progress |
| 2 | SDK 54 → 55 | not started |
| 3 | SDK 55 → 58 | not started |
| 4 | UI polish (no logo, colour or font changes) | not started |

Expo Go version needed on the phone right now: **SDK 52** (changes when stage 1 is ready to test).

## Waiting on the founder

1. **Expo account.** The app is registered under the Expo username `ansh333` (see `owner` in
   `frontend/app.json`), which most likely also holds the Android signing key. Without access, a new
   APK cannot update the app already on people's phones.
2. **Seeing the phone.** Either the founder checks every screen by hand, or the phone is connected by
   USB (Google's `adb` tool plus "USB debugging") so screenshots can be taken and compared.
3. **Test database** before the first phone check, so test sign-ups and posts do not land in the live app.

## How each step is checked

Unlike the cleanup, an upgrade cannot be proven "identical" on paper, because the engine underneath
changes. So each stage has two kinds of checks:

- **On the PC (after every step):**
  - Expo's health check (`npx expo-doctor`).
  - The type-check (`npx tsc --noEmit`) must not get worse than the starting point.
  - A full Android bundle build (`npx expo export --platform android`) must succeed.
- **On a phone (at the end of every stage):** every screen in `docs/SCREENS.md`, compared with how it
  looked and behaved before.

Where a step should change nothing at all (for example removing an unused package), it is proven the
same way as the cleanup: the Android bundle must come out byte-for-byte identical.

## Stage 1: SDK 52 → 54

### 1.0 Starting point

Measured on `d223bed` before touching anything:

- **Android bundle:** builds; 5,028,009 bytes, SHA-256 `0A5BA6E7…AD06EDF5`.
- **Type-check:** 9 errors, all there before the upgrade: 8 in the two entry files
  (`app/index.tsx`, `app/(tabs)/index.tsx`) about screen prop types, and 1 in an unused test file.

### 1.1 Removed 28 unused packages

`frontend/package.json` listed 98 packages. 28 of them are never used by the app and contain no
Android or iOS code, so they were removed. Several were installed by typo (`recat`, `i`, `lottie`,
`npm`, `router`); others are web-only or abandoned libraries that would block the upgrade.

Removed: `@chakra-ui/skeleton`, `@fortawesome/fontawesome-svg-core`, `@fortawesome/react-fontawesome`,
`@fortawesome/react-native-fontawesome`, `@motify/skeleton`, `@react-spring/native`, `@rneui/themed`,
`axios`, `core-js`, `dotenv`, `eas-cli`, `expo-skeleton-loading`, `expo-toast`, `i`, `invariant`,
`lottie`, `npm`, `object-assign`, `object-assign-polyfill`, `react-native-calendar-picker`,
`react-native-elements`, `react-native-loading-skeleton`, `react-native-skeleton-content`,
`react-native-skeleton-placeholder`, `react-navigation-material-bottom-tabs`, `react-tinder-card`,
`recat`, `router`.

How it was checked:
- **Not used:** a scan of all 158 source files found no import of any of them, not even in
  commented-out code. No other installed package needs them (`dotenv`, `invariant` and `object-assign`
  are still installed because other packages bring them in themselves).
- **Code-only:** none of the 28 has an Android or iOS part, so the installed app's native side is
  unaffected.
- **Same app:** the Android bundle built after the removal is byte-for-byte identical to the
  starting point (same size, same SHA-256).
- **Lock file:** 544 entries removed, none of the remaining packages changed version. 10 entries were
  added: platform-specific pieces (for Mac and Linux) that production's lock file was missing, which is
  why `npm ci` used to fail.

Note: `eas-cli` (Expo's build tool) was listed as an app dependency by mistake. Builds now use
`npx eas-cli@latest`, which is what Expo recommends.

**Unused but kept for now** (they have an Android part, so removing them changes what goes into the
APK; to be decided before the first APK build): `@react-native-firebase/app`,
`@react-native-firebase/messaging`, `react-native-fs`, `react-native-document-picker`,
`react-native-date-picker`, `react-native-linear-gradient`, `react-native-keyboard-controller`,
`@react-native-masked-view/masked-view`, `expo-calendar`, `expo-application`, `expo-web-browser`.
