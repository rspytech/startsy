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

### 1.2 Upgraded to SDK 53 (React 19, React Native 0.79)

An intermediate step, kept as its own commit so a problem found later can be traced to SDK 53 or 54.
It is **not** checked on a phone; the phone check happens at SDK 54.

What changed:
- **Expo's own packages:** 42 packages moved to the versions Expo lists for SDK 53
  (`npx expo install --fix`): Expo 52 → 53, React 18.3 → 19.0, React Native 0.76 → 0.79, Expo Router
  4 → 5, and so on. Test tooling (`jest-expo`, `react-test-renderer`, `@types/react`, `typescript`)
  was moved to match.
- **`react-native-deck-swiper` 2.0.17 → 2.0.19** (the card-swipe library). The old version refuses to
  install next to React 19. The two versions were compared file by file: the code is identical, only
  the version number and the "works with React 19" declaration changed.
- **24 third-party packages pinned** to the exact versions that were installed before (for example
  `@gorhom/bottom-sheet` 5.0.6, `moti` 0.30.0, `react-native-paper` 3.12.0). No version changed; this
  only stops them from silently drifting to newer releases (see "lock file" below).
- **Navigation packages pinned** to the set published together on 2025-05-11, the SDK 53 era:
  `@react-navigation/native` 7.1.9, `native-stack` 7.3.13, `bottom-tabs` 7.3.13, `material-top-tabs`
  7.2.13, `stack` 7.3.2, `react-native-tab-view` 4.1.0, and (through `overrides` in `package.json`)
  `core` 7.9.2, `routers` 7.3.7, `elements` 2.4.2. Reason: left alone, npm picks the newest 2026
  releases, and those no longer include a module (`query-string`) that this SDK's Expo Router needs,
  so the app would not build. `expo.install.exclude` in `package.json` tells Expo's tools the pins are
  deliberate.
- **`app/index.tsx`, three small changes** required by the new notifications package:
  - `shouldShowAlert: true` became `shouldShowBanner: true` + `shouldShowList: true`. SDK 53 split
    the old setting in two; both on is the old behaviour.
  - `Notifications.removeNotificationSubscription(x)` became `x.remove()`. Same effect; newer SDKs no
    longer export the old function.
  - `useRef<...>()` became `useRef<... | null>(null)`. React 19's types require a starting value.

Why the lock file was rebuilt: npm could not move React from 18 to 19 in place, because old entries
in the lock file held each other back. `node_modules` and `package-lock.json` were therefore
regenerated from `package.json`. Pinning the third-party packages first is what kept that from
changing versions the upgrade does not need to touch.

How it was checked:
- **Type-check:** 9 errors, the same 9 as at the starting point. (Two new ones appeared in
  `app/index.tsx` after the upgrade; they are the last two changes listed above.)
- **Full Android build** (Hermes bytecode, the APK format): succeeds, 7.59 MB.
- **Expo health check:** 15 of 18 checks pass. The three notes:
  1. `app.json` contains a field Expo does not know (`android.adaptiveIcon.resizeMode`). It is in
     production too and is ignored. To be tidied when `app.json` has to change anyway (stage 2).
  2. Libraries flagged as unmaintained or untested on React Native's new engine:
     `react-native-keyboard-aware-scroll-view` (used on login, chat and sign-up), `expo-av` (video;
     replaced in stage 2), `react-native-size-matters`, and the unused `react-native-fs` and
     `@react-native-masked-view/masked-view`. These need the phone check.
  3. The navigation pins above (deliberate).
- **Old third-party libraries read for React 19 problems:** React 19 ignores "default settings" on
  one kind of component (function components). Every component the app uses from the old libraries
  (`react-native-paper` 3: Checkbox, ActivityIndicator, List, Avatar, Divider; `react-native-deck-swiper`;
  `react-native-circular-progress`; `react-native-keyboard-aware-scroll-view`) is the other kind
  (class components), where defaults still work. None of them calls a React Native function that
  0.77 to 0.79 removed.

Known items this turned up for later steps:
- `@gorhom/bottom-sheet` 5.0.6 uses animation functions that the next animation library version
  (Reanimated 4, SDK 54) removes. It must be updated in step 1.3.
- `InteractionManager` (removed in SDK 58's React Native) is used by `react-native-deck-swiper` and
  by three app files (`CHATSCREEN.js`, `GROUPCHATSCREEN.js`, `ReactBottomsheet.js`). Stage 3.
- `react-native-paper` 3's Menu and Modal call a function React Native 0.77 removed. The app does not
  use those two components, so nothing breaks, but it is one more reason to replace this library later.
