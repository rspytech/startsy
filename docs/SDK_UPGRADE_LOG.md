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
| 1 | SDK 52 → 54 | **code done, every PC check passes, waiting for the phone check** (see "Phone check for stage 1") |
| 2 | SDK 54 → 55 | not started |
| 3 | SDK 55 → 58 | not started |
| 4 | UI polish (no logo, colour or font changes) | not started |

Expo Go version needed on the phone right now: **SDK 54**
(https://expo.dev/go?sdkVersion=54&platform=android&device=true, file `Expo-Go-54.0.8.apk`).
It replaces whatever Expo Go is installed; the Play Store version (SDK 58) will not open this project.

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
  - Expo's health check (`npx expo-doctor`). On 2026-11-11 the newest release of that tool (1.21.7)
    crashed on start, so `npx expo-doctor@1.21.6` was used.
  - The type-check (`npx tsc --noEmit`) must not get worse than the starting point. Only the two
    `.tsx` entry files are type-checked; the screens are plain JavaScript, so they are also scanned
    for functions the new versions removed.
  - A full Android bundle build (`npx expo export --platform android --output-dir dist`) must succeed.
- **On a phone (at the end of every stage):** every screen in `docs/SCREENS.md`, compared with how it
  looked and behaved before.

Where a step should change nothing at all (for example removing an unused package), it is proven the
same way as the cleanup: the Android bundle must come out byte-for-byte identical.

## How one SDK step is done (recipe for stages 2 and 3)

Worked out during stage 1 on the founder's PC (Windows, npm 11). All commands run inside `frontend/`.

1. `npm install expo@~NN.0.0`, then `npx expo install --fix`. The second command writes that SDK's
   versions into `package.json` and then usually stops with an npm "ERESOLVE" error. That is
   expected: npm cannot move React and its neighbours in place.
2. Set by hand what Expo's command leaves out:
   - the test tools (`@types/react`, `jest-expo`, `typescript`, and `react-test-renderer` at the same
     version as `react`);
   - the navigation packages: use the versions that were current when that SDK came out (look up
     their publish dates and what they require on the npm registry), with `core`, `routers` and
     `elements` set in the `overrides` block;
   - any third-party library the new SDK needs a newer version of.
3. Delete `node_modules` and `package-lock.json` and run `npm install`. Because every third-party
   package is pinned to an exact version, this cannot move them silently.
4. Confirm there is a single copy of each navigation package, then run every check in the section
   above, plus `node compat/check-legacy-window.cjs` and a dry run of the development server (start
   it with the documented command, ask it for the app with the header `expo-platform: android`, and
   download the bundle it points to).
5. One commit per SDK. Log it here. No new stage before the phone check of the previous one passes.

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

### 1.3 Upgraded to SDK 54 (React Native 0.81, React 19.1)

What changed:
- **Expo's own packages:** 42 packages moved to the versions Expo lists for SDK 54: Expo 53 → 54,
  React Native 0.79 → 0.81, React 19.0 → 19.1, Expo Router 5 → 6, and the animation library
  Reanimated 3 → 4. Reanimated 4 needs a companion package, `react-native-worklets`, which was added
  at the version Expo lists (0.5.1). Test tooling was moved to match.
- **`@gorhom/bottom-sheet` 5.0.6 → 5.2.8** (the slide-up sheets: create post, comments, share, report).
  5.0.6 uses animation functions that Reanimated 4 removed. 5.2.8 is the last release made while SDK
  54 was the current SDK.
- **Navigation packages** moved from the SDK 53 set to the set that was current when SDK 54 came out
  (published 2025-08-02 to 2025-08-31): `@react-navigation/native` 7.1.17, `native-stack` 7.3.26,
  `bottom-tabs` 7.4.7, `material-top-tabs` 7.3.7, `stack` 7.4.8, `react-native-tab-view` 4.1.3, and
  through `overrides`: `core` 7.12.4, `routers` 7.5.1, `elements` 2.6.4. Same reason as in 1.2.
- **`babel.config.js` removed.** It held Expo's standard setting plus one line for the animation
  library's plugin. Expo now adds that plugin by itself (listing it again would run it twice), which
  left the file as a copy of Expo's default, and Expo uses the same default when the file is absent.
  Keeping it would also have broken the build, because npm 11 installs the standard setting in a
  place the file cannot reach.
- **Lock file** regenerated again, for the same reason as in 1.2. Nothing pinned moved.
- `app.json`, `eas.json` and `google-services.json` are unchanged.

How it was checked:
- **Type-check:** 9 errors, the same 9 as at the starting point.
- **Full Android build** (Hermes bytecode): succeeds, 3,284 files, 7.91 MB. The development version
  of the bundle (the one Expo Go loads) builds too.
- **Lock file:** `npm ci` (the strict install that build servers use) accepts it. Production's lock
  file never passed this.
- **Expo health check:** 16 of 18 checks pass. The two notes: the unknown `app.json` field already
  listed in 1.2, and the unused `react-native-fs` being unmaintained.
- **Animation functions:** every function that `moti` 0.30.0, `@gorhom/bottom-sheet` 5.2.8 and the
  app itself take from Reanimated still exists in Reanimated 4.1.7.
- **App code scanned for 12 things React 19 and React Native 0.77 to 0.81 removed** (old-style
  references, removed listener functions, and so on): none are used.
- **Options the app passes to the photo picker, blur and video components** are still accepted by
  the SDK 54 versions (they are marked "old style" there, and go away in later SDKs).

One warning remains in every build: `SCREENS/Settings.js` imports `moti` by a file path the library
does not officially offer. It still works (the bundler falls back to the file). Left as is.

### 1.4 Kept the screens laid out as before ("edge-to-edge")

**Why this was needed.** SDK 54 follows Android 16's rules, and four things the screens rely on
changed underneath them:

| Before (the live app, SDK 52) | From SDK 54 | What depends on it |
|---|---|---|
| The app is drawn between the status bar and the navigation bar | The app is drawn behind both bars | Every screen: nothing in the code leaves room for the bars |
| The code can colour the status bar | That call is ignored | 34 files call it (always `#16181a`, except `#1e1e1e` on `Signup10`) |
| Android shrinks the app when the keyboard opens | It no longer does | Chat, login, sign-up, comments. The chat screens have no other keyboard handling at all, so the keyboard would cover the message box |
| The "window height" given to the code is the screen minus the navigation bar | On Android 15+ it is the full screen | 68 files size or position things from it (the home screen's tab bar, the welcome screen's two halves, and more) |

Rewriting about 70 screens without being able to see them would be the opposite of "nothing breaks",
so the old behaviour is recreated in one place instead.

**What was added** (no existing screen file was changed):
- `frontend/compat/legacyWindow.js`: the compatibility layer itself. Heavily commented.
- `frontend/index.js`: the app's new first file (`"main"` in `package.json` now points to it). It
  loads the compatibility layer and then starts Expo Router exactly as before. The order matters:
  screens measure the window the moment their file is loaded.
- `frontend/app/_layout.tsx`: wraps every screen in the frame from the compatibility layer.
  Without this file Expo Router used the same empty wrapper on its own.
- `frontend/compat/check-legacy-window.cjs`: a test of the layer's logic (run it with
  `node compat/check-legacy-window.cjs` inside `frontend/`).

**What the layer does:**
1. Paints a strip behind the status bar and re-points `StatusBar.setBackgroundColor(...)` at it, so
   the 34 files keep working unchanged.
2. Makes `Dimensions.get("window").height` report the old value again (screen minus navigation bar).
3. Keeps all screens between the two bars, and makes that area shorter while the keyboard is open,
   by the keyboard's height, like Android used to.
4. Tells libraries that ask "how big are the bars?" the old answer, zero, inside that area. Without
   this the bottom tab bar would add the navigation bar's height as padding inside its fixed 55-point
   height and squash its icons.

It only acts on Android. `Dimensions.get("screen")`, widths and font scale are untouched.

**How it was checked on the PC:**
- **Logic test, 20 checks, all pass:** with stand-in numbers for an Android 15+ phone, an older
  phone, a cold start where Android has not reported the bar sizes yet, a phone that still shrinks
  the app itself, and iOS, the layer produces the right strip heights, colours and window height.
- **Load order:** in the built bundle the entry file loads the layer first and Expo Router second.
- **Dry run of what Expo Go does:** the development server was started with the documented command,
  asked for the app the way Expo Go asks (it answered: SDK 54, name Startsy), and the bundle it served
  was downloaded and inspected: 17.5 MB, contains the real screens, the layer and the three route
  files. So the "Welcome to Expo" problem seen on the older front end does not occur.
- **Sources read rather than guessed:** how React Native 0.81 reports the window size and keyboard
  events, how it treats the status bar and pop-up dialogs in this mode, how the tab bar uses the bar
  sizes, how the safe-area library measures an area that is not full-screen, and how Expo Router 6
  loads screen files (all at once in development, one by one in a real build).

**What only a phone can confirm** (the layer is a reconstruction; nobody has seen it run yet):
- **Navigation bar strip colour.** Painted black, Android's default when an app chooses none, which
  is what the live app does. Some phones may have shown something else.
- **Keyboard timing.** The screens now shrink a moment after the keyboard starts opening, not in the
  same instant. If the keyboard changes height while open (for example the emoji panel), the screens
  follow only the next time it opens.
- **Pop-up dialogs** (delete post, choose aspect ratio, suggestion; 8 files). They now cover the
  whole screen including the bars. Their boxes are centred, so they may sit a few points differently.
- Everything in 1.3 that concerns behaviour rather than building: the new animation engine with
  `moti` (the grey loading placeholders) and the sheets, React 19 with the older libraries, and the
  newer navigation versions.

## Phone check for stage 1

Not done yet. It needs the founder's phone, and it should use a test database (see "Waiting on the
founder"), because the check includes signing up, posting and chatting.

Setup:
1. Install Expo Go for SDK 54 on the phone (link in the Status section).
2. Start the back end and the app with the commands in `CLAUDE.md` ("Local testing setup" and
   "Front-end facts"). The start commands did not change.
3. Compare with the live Startsy app installed on the same phone. It is the reference for "before".

What to look at first (most likely to show a difference), then every screen in `docs/SCREENS.md`:

| Area | What to check |
|---|---|
| Start-up and welcome screen | Logo animation, the two buttons, nothing hidden behind the status bar or the navigation bar |
| Log in | Typing with the keyboard open: fields and the button stay visible |
| Home feed | The tab bar at the bottom: position, icon size, hides while scrolling. Grey placeholders while loading. Videos play |
| Sheets | Create post, comments (type a comment with the keyboard open), share, report |
| Chat | Open a chat, type (the keyboard must not cover the message box), send, receive, group chat |
| Profile | Swiping between the profile tabs, editing the profile, picking a photo |
| Sign-up | Each step with the keyboard, the date picker, sliders, the 6-digit code boxes, document upload |
| Pop-ups | Delete post, choose aspect ratio |
| Back button | On every screen, including closing sheets with it |
| Settings and log out | Open, change password, log out |

Cannot be checked in Expo Go: **push notifications** (Expo removed them from Expo Go on Android in
SDK 53). They need a real build of the app, which needs the founder's OK and the Expo account.
