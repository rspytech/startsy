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
| 1 | SDK 52 → 54 | code done, every PC check passed (never checked on a phone on its own, see below) |
| 2 | SDK 54 → 58 | code done, PC checks pass; **checked on the emulator 2026-11-29** (all main screens work after fixes E1–E5); a check on a real phone is still worth doing before release |
| 3 | UI polish (no logo, colour or font changes) | started 2026-11-29 before the phone check, on the founder's instruction ("start the work now"); see "Stage 3" at the end |

**Change of plan (founder, 2026-11-27):** "get the app to sdk 58". The separate stages 54 → 55 → 58
with a phone check after each were replaced by one jump from 54 to 58 and **one phone check at SDK
58**, using the Expo Go from the Play Store. The SDK 54 phone check never happened.

Expo Go version needed on the phone right now: **SDK 58**, which is the normal Play Store version.

## Commits

| Commit | What |
|---|---|
| `8142e90` | Rules for the upgrade in `CLAUDE.md` |
| `4fa2e2e` | Removed 28 unused packages (bundle proven byte-identical) |
| `83c3015` | SDK 53 |
| `e19ab87` | SDK 54 |
| `f0e1621` | Layout compatibility layer (`compat/legacyWindow.js`) |
| `ebc121b` | Expo Router removed (on SDK 54) |
| `3e5c77e` | Video player replaced (on SDK 54) |
| `1a58977` | SDK 58 |

## Waiting on the founder

1. **Expo account.** The app is registered under the Expo username `ansh333` (see `owner` in
   `frontend/app.json`), which most likely also holds the Android signing key. Without access, a new
   APK cannot update the app already on people's phones.
2. **Seeing the phone.** Either the founder checks every screen by hand, or the phone is connected by
   USB (Google's `adb` tool plus "USB debugging") so screenshots can be taken and compared.
3. **Test database** before the phone check, so test sign-ups and posts do not land in the live app.
4. **Unused packages with an Android part** (list in step 1.1): remove them before the first APK build?
   They do not matter in Expo Go. `react-native-fs` is flagged as untested on React Native's new
   engine, which every SDK from 55 on requires, so it may break an APK build.

## How each step is checked

Unlike the cleanup, an upgrade cannot be proven "identical" on paper, because the engine underneath
changes. So each stage has two kinds of checks:

- **On the PC (after every step):**
  - Expo's health check (`npx expo-doctor`). On 2026-11-11 the newest release of that tool (1.21.7)
    crashed on start, so `npx expo-doctor@1.21.6` was used; on 2026-11-27 `@latest` (1.21.9) worked.
  - The type-check (`npx tsc --noEmit`) must not get worse than the starting point. Only the two
    `.tsx` entry files are type-checked; the screens are plain JavaScript, so they are also scanned
    for functions the new versions removed.
  - A full Android bundle build (`npx expo export --platform android --output-dir dist`) must succeed.
- **On a phone (at the end of every stage):** every screen in `docs/SCREENS.md`, compared with how it
  looked and behaved before.

Where a step should change nothing at all (for example removing an unused package), it is proven the
same way as the cleanup: the Android bundle must come out byte-for-byte identical.

## How one SDK step is done (recipe for future SDKs)

Worked out during stage 1 on the founder's PC (Windows, npm 11). All commands run inside `frontend/`.

1. `npm install expo@~NN.0.0`, then `npx expo install --fix`. The second command writes that SDK's
   versions into `package.json` and then usually stops with an npm "ERESOLVE" error. That is
   expected: npm cannot move React and its neighbours in place.
2. Set by hand what Expo's command leaves out:
   - the test tools (`@types/react`, `jest-expo`, `typescript`, and `react-test-renderer` at the same
     version as `react`);
   - the navigation packages: use the React Navigation versions that were current when that SDK came
     out (look up their publish dates and what they require on the npm registry), with `core`,
     `routers` and `elements` set in the `overrides` block. (Since Expo Router was removed, nothing
     else ties them to Expo, but they still need a matching `react-native-screens` and friends.);
   - any third-party library the new SDK needs a newer version of.
3. Delete `node_modules` and `package-lock.json` and run `npm install`. Because every third-party
   package is pinned to an exact version, this cannot move them silently.
4. Confirm there is a single copy of each navigation package, then run every check in the section
   above, plus the three logic tests in `frontend/compat/` (`check-legacy-window.cjs`,
   `check-video.cjs`, `check-interaction-manager.cjs`) and a dry run of the development server (start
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
  (Replaced in step 2.1: since Expo Router was removed, `index.js` adds the frame itself.)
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

## Stage 2: SDK 54 → 58

Done on 2026-11-27 at the founder's request ("get the app to sdk 58"). The two biggest changes were
made first, while still on SDK 54, so each could be built and checked on its own; then the packages
jumped straight to SDK 58.

### 2.1 Removed Expo Router (on SDK 54), commit `ebc121b`

**Why.** Expo Router was the library that started the app. The app only used it as a wrapper: every
screen is listed in `app/index.tsx` and handled by React Navigation, and the screens only took two
hooks from it (`useFocusEffect`, `useNavigation`), which are React Navigation's own hooks under
another name. From SDK 56 Expo Router no longer works with a React Navigation screen list (its
replacement for the stack the app uses would mean rewriting all ~70 screens as files).

**What changed.**
- `frontend/index.js` now starts the app itself, recreating what Expo Router did: a safe-area
  provider, React Navigation's container with its default settings (same theme as before), the
  layout frame from step 1.4, then `app/index.tsx`. This was read from the source of the exact Expo
  Router version the live app uses (4.0.17).
- 59 screens import the two hooks from `@react-navigation/native`.
- `app/index.tsx`: the one hook call that sat above the navigation is now a plain effect that runs
  after every render (same behaviour; that component is always "focused").
- Deleted `app/_layout.tsx` and the old leftover `app/(tabs)/index.tsx` (nothing opened it), two
  unused imports of Expo Router internals, Expo Router's settings in `app.json`, and the package.

**Small differences, by design.** Expo Router's version of `useFocusEffect` ran each screen's
"on focus" code one render later than React Navigation's (it waited for its own state to load); now
it runs on the first render. Expo Router hid the splash screen when navigation was ready; Expo now
hides it when the app first draws, which is the same moment. Deep links (`myapp://...`) are no longer
turned into screens; nothing in the app or its notifications used them.

### 2.2 Replaced the video player (on SDK 54), commit `3e5c77e`

`expo-av` is unmaintained, was removed from Expo Go in SDK 55 and has no version for SDK 55 or later.
`frontend/compat/Video.js` is a drop-in `<Video>` built on `expo-video`. It accepts exactly what the
feed screens pass (address, size, native controls, "contain"/"cover", looping, play/pause) and the one
method they call (`pauseAsync()` when a video scrolls out of view), so the eight screens only changed
their import line. Checked with a 12-check logic test (`compat/check-video.cjs`).

### 2.3 Upgraded to SDK 58, commit `1a58977`

**Packages.** 41 Expo-managed packages moved to their SDK 58 versions: Expo 58.1.0, React Native
0.88.1, React 19.3.0, the touch library `react-native-gesture-handler` 3.3 (a new major version),
Reanimated 4.7, worklets 0.13, screens 4.30, pager-view 9, `expo-video` 58. React Navigation was pinned
to the set published together on 2026-10-13, two days before SDK 58 (`native` 7.5.1, `native-stack`
and `bottom-tabs` 7.21.0, `material-top-tabs` 7.8.1, `stack` 7.12.1, `react-native-tab-view` 4.3.4,
and through `overrides` `core` 7.24.0, `routers` 7.6.5, `elements` 2.9.45). `@gorhom/bottom-sheet`
5.2.14 (latest). Test tools: TypeScript 6, Jest 30.

**Code changes the upgrade forced:**

| Change | Why |
|---|---|
| `compat/interactionManager.js` (new) | React Native 0.88 removed `InteractionManager`. Three screens (`CHATSCREEN.js`, `GROUPCHATSCREEN.js`, `ReactBottomsheet.js`) and the card-swipe library on the Card screens still call it; without this, leaving a card stack would crash. The stand-in behaves like React Native 0.81's version (runs the task right after the current work). 11-check logic test |
| `index.js`: one `GestureHandlerRootView` around the whole app | Touch library 3 needs it above every sheet and swipe area, and throws in development if one is missing. Several screens already had their own; one at the top, as the library recommends, guarantees it. Invisible |
| `SCREENS/Settings.js` imports `expo-media-library/legacy` | SDK 58 moved the original media-library functions, including the `usePermissions` the Settings screen calls when it opens, to that path. Without it the Settings screen would crash |
| `frontend/.env`: `EXPO_PUBLIC_USE_RN_FETCH=1` | Since SDK 56 Expo replaces React Native's network function (`fetch`) with its own unless this is set. The app's 62 server calls, including 19 photo/video uploads, were written and tested with React Native's |
| `blurMethod` instead of `experimentalBlurMethod` (4 files) | Renamed in SDK 55; same value |
| `app/index.tsx`: dropped the `backgroundColor` setting on its `<StatusBar>` | React Native 0.88 removed it; it had done nothing since SDK 54 |
| `types/react-native-legacy.d.ts`, `tsconfig.json` | Type-check only: React Native 0.88 removed `StatusBar.setBackgroundColor`, which `compat/legacyWindow.js` supplies on Android (so the 34 screens that call it keep working); TypeScript 6 no longer loads the test tool's types unless they are listed |

**Checked and found unaffected:**
- Touch library 3: everything the app renders from it (`GestureHandlerRootView`, its `ScrollView` and
  `TextInput`) still exists, and its new `GestureDetector` still accepts the older gesture style the
  bottom sheets use (read in its source).
- The old keyboard library (login, chat, sign-up): every React Native function it calls still exists
  in 0.88 (some marked "old style").
- `Touchable` (imported but never used by six screens) still exists. The bundler still redirects
  `react-native-vector-icons` (three screens) to Expo's icons. The photo picker's old
  `MediaTypeOptions` still exists.
- The notification settings in `app.json` still pass Expo's checks.

**How it was checked on the PC:**
- **Type-check:** 5 errors, the same 5 as before this stage (the other 4 of the original 9 were in the
  deleted leftover file).
- **Full Android build** (Hermes bytecode): succeeds, 3,204 files, 7 MB.
- **Expo health check** (1.21.9): 18 of 20. The two notes are the old ones: the unknown `app.json`
  field and the unused `react-native-fs`.
- **Logic tests:** layout (20 checks), video (12), `InteractionManager` (11): all pass.
- **Dry run of the development server** as Expo Go uses it: it reports SDK 58, the start-up file loads
  the two compatibility files first, the fetch setting is applied, the card library reads the restored
  `InteractionManager`, and neither Expo Router nor `expo-av` is left in the app.

**Known, not changed (already like this in the live app):** the "Sended post" and "Suggested post"
views use a `<Video>` they never import, plus two undefined values, so a video post there would fail.
Listed in `docs/NOTICED_NOT_CHANGED.md`.

### 2.4 First phone attempt: start-up crash fixed, commit `5dbf942`

On 2026-11-28 the phone showed "Uncaught Error: TypeError: undefined is not a constructor" while the
app loaded. Cause: `framer-motion` 12.0.6 (a web animation library) was imported by four screens that
never used it. When the lock file was rebuilt for the upgrade, its helper `motion-dom` moved from
12.0.0 to 12.43.0, which dropped a class `framer-motion` 12.0.6 builds on, so the library crashed as
soon as it loaded. The four unused import lines and the package were removed.

**Lesson, and the check added for it.** Rebuilding the lock file lets helper packages that are not
listed in `package.json` move to newer versions. The other helpers that moved underneath an unchanged
package were listed: all are bug-fix or minor moves, or false alarms because each user still has its
own matching copy. The two that serve chat were pinned back to the live app's versions anyway
(`engine.io-client` 6.6.3, `socket.io-parser` 4.2.4). New check: `frontend/compat/check-bundle-loads.cjs`
loads the whole development bundle in Node with stand-ins for everything phone-side. On the crashing
bundle it reproduces the phone's error at the same line; on the fixed bundle the whole app loads with
no error. It checks loading only, not how screens look or behave.

Earlier "Blue screen" attempts were not the app: the PC's Wi-Fi address had changed, so the phone was
sent to an empty address. The local `frontend/config.js` now follows the address the app was loaded
from.

### 2.5 Second phone attempt: strict-mode crash fixed

The phone showed "ReferenceError: Property 'Back' doesn't exist". `components/back.js` exported
`Back = () => ...` without declaring `Back`. The older toolchain let that quietly become a global; since
SDK 58 every file runs in strict mode, where it is an error. A scan of all 156 app files
(`frontend/compat/check-undeclared.cjs`) found one more such spot, `SCREENS/commonstyles.js`
(`styles = ...`, used by the four profile-editing screens). Both now declare the name with `const`
before exporting it; nothing visible changes.

The same scan lists 37 names that are read without ever being declared. They fail the same way in the
live app, only when that particular action runs, so they were left as they are and added to
`docs/NOTICED_NOT_CHANGED.md`.

The load check (`check-bundle-loads.cjs`) missed this one, because Node is more lenient than the phone
here. It now also lists globals created by accident; on the crashing bundle it names exactly `Back` and
`styles`, and on the fixed bundle none.

## Phone check

Not done yet. It is the only check that can show "nothing broke": everything above was checked on the
PC. It should use a test database (see "Waiting on the founder"), because it includes signing up,
posting and chatting.

Setup:
1. Expo Go from the Play Store (it is SDK 58).
2. Start the back end and the app with the commands in `CLAUDE.md` ("Local testing setup" and
   "Front-end facts"). Check the PC's Wi-Fi address first; `frontend/config.js` must match it.
3. Compare with the live Startsy app installed on the same phone. It is the reference for "before".

What to look at first (most likely to show a difference), then every screen in `docs/SCREENS.md`:

| Area | What to check |
|---|---|
| Start-up and welcome screen | Logo animation, the two buttons, nothing hidden behind the status bar or the navigation bar |
| Log in | Typing with the keyboard open: fields and the button stay visible |
| Home feed | The tab bar at the bottom: position, icon size, hides while scrolling. Grey placeholders while loading. **Videos play, pause when scrolled away, and show their controls** |
| Sheets | Create post, comments (type a comment with the keyboard open), share, report: they open, slide, and close by swiping down and with the back button |
| Chat | Open a chat, type (the keyboard must not cover the message box), send, receive, group chat |
| Card screens | Swipe cards left and right, then leave the screen (this is where `InteractionManager` is used) |
| Profile | Swiping between the profile tabs, editing the profile, picking a photo, **uploading a post with a photo** |
| Sign-up | Each step with the keyboard, the date picker, sliders, the 6-digit code boxes, document upload |
| Pop-ups | Delete post, choose aspect ratio |
| Back button | On every screen, including closing sheets with it |
| Settings and log out | **Settings opens** (it asks for photo access), change password, log out |

Cannot be checked in Expo Go: **push notifications** (Expo removed them from Expo Go on Android in
SDK 53). They need a real build of the app, which needs the founder's OK and the Expo account.

## Stage 3: UI polish (started 2026-11-29)

The founder asked for the polish to start before the SDK 58 phone check finished, keeping the logo,
colours and fonts. Guidance: the Impeccable and unslop skills, unslop's "polish mode" (keep palette,
type and layout; fix spacing, sizes, alignment and details).

| Step | What | How it was checked |
|---|---|---|
| 3.1 | Merged four near-duplicate colours into their twin (2–4 shades apart, not visible): `#00DF60`→`#00DE62`, `#BBBBBB`→`#B8B8B8`, `#808080`→`#828282`, `#24272A`→`#272A2E` (224 spots, 69 files) | grep: none of the four left; release bundle builds and loads |
| 3.2 | Frosted bottom bar restored (founder's request, as in the live app): each tab screen is wrapped in a `BlurTargetView` (`screenLayout` in `Main2.js`) and the bar's `BlurView` blurs the focused one, re-created on tab change. Replaces E3's solid bar. Wrapping the whole navigator made the bar blur itself and crashed (stack overflow in the renderer) | Emulator: blur visible on feed and notifications, after scrolling and tab switches; no crash |
| 3.3 | Post cards (`styles/post.js`, shared by 12 screens): name 20 → 18; date `#777` → `#828282`; comment count 16 → 14 and centred on its icon (`main-2/Scroll.js`) | Emulator before/after |
| 3.4 | Job and forum cards: title (`com1`) 36 → 26 with line height 32; descriptions (`com2`) line height 21 | Emulator before/after |
| 3.5 | Q&A cards (`main-2/Question.js`): question text `#ccc` → `#E9E9E9`, line height 23; "Anonymous" 18 → 16 in `#B8B8B8`; avatar 40 → 32; date re-centred | Emulator before/after |
| 3.6 | **Icons that showed "?"** (upgrade bug): @expo/vector-icons 15 renamed AntDesign icons. Found by checking every icon name in the app against the installed glyph maps: `pluscircle`/`pluscircleo` → `plus-circle`, `linkedin-square` → `linkedin`, `mobile1` → `mobile` (11 files; `hearto` is only in commented-out code). The create-post button is drawn as a solid green circle with a dark Material `add`, as in the live app (the new set has no filled plus-circle) | Glyph-map check: no unknown names left; emulator |
| 3.7 | Create-post flow (founder's request): the "+" sheet now dims the feed and closes on a tap outside (`backdropComponent`), the four options sit on equal tiles with labels on one line; Forum, Blog and Job Posting screens get a header with back arrow and title (new `components/ScreenHeader.js`, same look as Settings; titles reuse the option names), the floating icon on Blog/Job is dropped, and "Post" is a full-width 48-tall button | Emulator: sheet opens/dims/closes, back arrow returns, nothing posted |
| 3.8 | Final polish, icons: everyday icons moved to one set (Feather, thin even strokes) — post comment (`message-circle`), bookmark outline (`bookmark`, filled "saved" state kept), post menu (`more-vertical`), bottom bar bell and chat (`bell`, `message-square`) — in the 9 screens that draw posts or the bar. Custom upvote arrow, share arrow and the logo kept | Emulator before/after |
| 3.9 | Notification rows (`main-2/Upvotedata.js`): name 18 → 16 so name, role and time fit one line. Chat list already consistent, unchanged | Emulator |

Speed work done at the same time (feed list settings, logs stripped from the APK): `docs/PERFORMANCE_LOG.md`.

## Emulator check of SDK 58 (2026-11-29)

Run on the PC's Android emulator (Pixel 8a, Android 15, Expo Go 58.0.6) against the local back end
and the live database, logged in as the founder (who typed the password). Screens opened and working
after the fixes below: welcome, login, feed (Media, Q&A, Forums, Jobs), a Q&A thread, comments sheet,
post menu sheet, notifications, chat list, a conversation, search (newsletter), own profile,
settings, edit profile (viewed only, nothing saved), saved posts.

| # | Bug found (all caused by the upgrade unless noted) | Fix | Checked |
|---|---|---|---|
| E1 | **Almost no tap worked.** A closed bottom sheet reports its position as -0.99999997 instead of -1 (rounding in Reanimated 4). The sheet library's backdrop checks `<= -1`, decided the sheet was open, and its invisible full-screen backdrop caught every tap (feed tabs, bottom bar, ? button) | New `components/SheetBackdrop.js`: draws the library backdrop only while the sheet position is above -0.9. Used by all six sheets that had a backdrop | Emulator: tabs, bottom bar, sheets open/dim/close |
| E2 | Feed tab names (Media, Q&A, Forums, Jobs) cut off at the top: the "Startsy" title's font draws about 57 tall on SDK 58; the tab bar is placed 45 below the top | `styles/main.js` `headertext`: `lineHeight: 33`, `paddingTop: 8`, `marginBottom: 4` (still 45 in total) | Emulator screenshot |
| E3 | Bottom bar see-through (feed photos visible behind the icons): expo-blur's Android blur now needs a blur target and silently fell back to no blur | `Main2.js` tab bar background: the app's own `#16181a` | Emulator screenshot |
| E4 | Red "Cannot set prop 'cachePolicy'" on every launch: the feed's photos used `cachePolicy="immutable"`, which expo-image does not have (the newer version rejects it) | `"memory-disk"` in `SCREENS/main-2/Scroll.js` | Warning gone |
| E5 | (Also in the live app) `Main2.js` called an undefined `setloading` after loading chat contacts, throwing every time | Removed the line | Error gone from the log |

PC checks after the fixes: release bundle builds, `check-bundle-loads.cjs` passes, logic tests pass,
`check-undeclared.cjs` no new names.

Known, harmless in Expo Go: notification-channel errors (push needs a real build), a list "key"
warning on the chat list.

Emulator notes for next time: start it with `-gpu angle_indirect` (the default froze the display);
open the app through `exp://<PC Wi-Fi IP>:8081`; Expo Go sometimes sticks on "Downloading 100%",
and force-stopping and reopening it fixes that.

### Sign-up and log-in check (2026-11-29, founder's request "is it bug free, account signup and everything?")

Done on the emulator against the local back end (same code as the live server), with a throwaway
account (`qaselftest01`, fake email `@example.invalid`; the sign-up code was read from the database).
The account was deleted afterwards with the app's own delete request; nothing else was touched.

Worked: choose username, password, email code, profile (country, date picker, gender), community
member questions, profile form, Submit, home feed; log out; log in; forgot password (code, new
password, the code is used up, log in with the new password); comment box with the keyboard open;
switch role to Founder (all four Founder steps, server shows role Founder).

| # | Problem found | Fix | How it was checked |
|---|---|---|---|
| E6 | **Log-in and sign-up forms vanished when the keyboard opened** (black area, fields and button off screen). On Android 15+ the bottom inset itself grows by the keyboard (24 -> 336 on a Pixel 8a), and the layout layer added the keyboard again, so screens shrank by two keyboards | `compat/legacyWindow.js`: only small bottom insets count as the navigation bar; the bottom space is `max(inset, navigation bar + keyboard)`, so the keyboard is counted once | New logic test scenario A2 (fails on the old code, passes now); emulator: log-in, password, comment box show their fields above the keyboard |
| E7 | Settings showed an error each time it opened: `MediaLibrary.usePermissions()` now also asks about audio, which the app does not declare | Removed the hook from `SCREENS/Settings.js`; its result was only used in commented-out code | Settings opens without the error |
| E8 | Switch-role cards see-through (the text behind them showed through), same expo-blur change as E3 | `SCREENS/trial-1.js`: the fixed background is a `BlurTargetView`; the three cards blur it (`blurTarget`) | Emulator: cards frosted and readable |

Not checked: the investor sign-up (needs a PAN document upload and admin approval), the job-seeker
switch, and sending chat messages (the test account had no chats). Harmless messages seen only in
Expo Go or in the live app too: notification-channel errors, and `InvalidTokenError` on the welcome
screen when logged out (`greenscreen.js` decodes a missing token; nothing breaks).

### First cloud build failed: package list (2026-11-30)

Merging PR #2 started the Expo Workflow; the build stopped after 30 s at `npm ci`: "Missing:
@react-native-async-storage/async-storage@1.24.0 from lock file". Expo's build server uses npm 10.9;
the PC uses npm 11.8, which accepted the files. Cause: `@firebase/auth` (inside `@react-native-firebase/app`)
names async-storage `^1.18.1` as an optional peer, while the app uses 2.2.0; npm 10 then wants a 1.x copy.
Fix: `overrides` in `frontend/package.json` points firebase at the app's own async-storage
(`"$@react-native-async-storage/async-storage"`). `package-lock.json` is unchanged.
Checked: reproduced with npm 10.9.4 on the PC; after the fix `npm ci` passes with npm 10.9.4 and 11.8;
a real npm 10 install gives the same 1243 packages, same versions, as the PC's `node_modules`.

### Second cloud build failed: unused date-picker package (2026-11-30)

After the fix above the build installed packages and bundled the app, then Gradle stopped while reading
`react-native-date-picker`: its `build.gradle` uses `getDefaultProguardFile('proguard-android.txt')`, which the
Android build tools of SDK 58 reject (even its newest version, 5.0.13, still does). Expo Go never compiles
native code, so only a real build could show this. **No code uses the package** (the only import, in the
leftover `SCREENS/Date.js`, is commented out), so it was uninstalled: one line in `package.json`, its entry in
`package-lock.json`. Checked: no other package depends on it; npm 10.9.4 `npm ci` passes. A scan of every
native package found no other use of that setting; `react-native-fs` and `react-native-linear-gradient` have
no `namespace` (React Native's build plugin normally fills it in from their manifest), so the next build is
the real test. A local Android build was tried but `expo prebuild` hangs on this Windows PC.

### Third cloud build failed: three unused native packages (2026-12-01)

Test build `f0797e67` (from `development` @ cadd7f9) got past installing and well into Gradle, then failed
compiling `react-native-document-picker` 9.3.1: its Java code calls React Native functions that 0.88 removed.
**No code in the app mentions it**, nor `react-native-fs` or `react-native-linear-gradient` (old, unmaintained
native packages flagged above), so all three were uninstalled (three lines in `package.json`, their entries in
`package-lock.json`). File picking uses `expo-document-picker`; gradients use `expo-linear-gradient`.
Checked: no file outside `node_modules` names them; npm 10.9.4 `npm ci --dry-run` passes; full Android bundle
export passes. The build also warned that `android.adaptiveIcon.resizeMode` in `app.json` is no longer a valid
field (harmless; left alone).

### Test build 5: two sign-up bugs found in the real APK (2026-12-02)

Test build `9ba636d2` (from `development` @ bdc136a, production server address) built and installed on the
emulator. Username, password, email code and the details pages all worked against the live server. Two
problems showed up that Expo Go (development mode) does not show:

**E9. "Submit" on the last sign-up page did nothing (no account created).** The cloud build does not read
`frontend/.env`, so it lost `EXPO_PUBLIC_USE_RN_FETCH=1` and the app used Expo's own `fetch`, which rejects
the photo the sign-up form attaches (`"uri" is not supported for React Native's FormData`, in
`expo/src/winter/fetch/convertFormData.ts`). The screen swallows the error. This would have broken every
photo and video upload, not only sign-up. Fixed by putting the same setting in `eas.json` (`env` of the
`development`, `preview` and `production` profiles), which EAS always applies; `.env` stays for Expo Go.
Checked: the same sign-up, run in Expo Go in production mode (`expo start --no-dev --minify`) with the
setting present, completes and lands on the home screen; `eas config` shows the setting in the preview
profile. The real proof is the next cloud build.

**E10. The keyboard hid the lower boxes and buttons on forms** (seen on the sign-up password screen: the
"Confirm password" box and Next stayed behind it). The screens' keyboard helpers (React Native's
`KeyboardAvoidingView` on 25 screens, and `react-native-keyboard-aware-scroll-view`) compare the keyboard's
position, which Android counts from the top of the screen, with their own, which they count from just below
the status bar strip. They were a status bar (46 points on a Pixel 8a) apart, so the helpers left that much
of the form behind the keyboard; the old Android nudged the window to make up for it, the new one does not.
`compat/legacyWindow.js` now gives the screens the keyboard position counted from the same place (point 5 in
its header). Checked: new Scenario F in `compat/check-legacy-window.cjs` (fails on the old file, passes now;
all other scenarios and logic tests still pass); on the emulator in Expo Go, tapping "Confirm password" with
the full keyboard now scrolls the form so the box sits just above the keyboard, and the rest of the form can
be scrolled to. A first attempt that slid the whole screen up was dropped: the scrolling area cut the box off.
Full Android bundle export passes.

Test account `qaselftest03@example.invalid` (created while checking E9) was deleted afterwards.

**Build 6 confirms both fixes (2026-12-02).** Test build `ed5e80e1` (from `development` @ cc2c50c, production
server address) on the emulator against the live server: tapping "Confirm password" with the keyboard open
scrolls the box above the keyboard; a full community-member sign-up without a profile photo (username,
password, email code, details, interests, bio, Submit) creates the account and opens the home feed.
Test account `qaselftest05@example.invalid` was deleted afterwards.
