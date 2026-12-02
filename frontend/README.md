# Startsy mobile app (front end)

The Android app users install as an APK. Built with **React Native** using **Expo**.
Android package name: `com.rspytech.startsy`.

- **The live app** runs Expo SDK 52 (React Native 0.76). Its code is the branch `production/frontend`.
- **This folder** (on the `development` branch) started as an exact copy of that code plus a
  behaviour-identical cleanup (`docs/CLEANUP_LOG.md`), and is now being **upgraded to the latest Expo
  SDK**. It is currently on **SDK 58** (React Native 0.88, React 19.3). Every step and how it was
  checked: `docs/SDK_UPGRADE_LOG.md`. The last commit identical to the live app is the local tag
  `pre-sdk-upgrade-2026-11-10`.

Source of the live code: https://github.com/Anshgala333/Startsy (`main`, commit b8f244a), forked to
rspytech/Startsy-Production_Frontend and kept in this repo as branch `production/frontend`.

The app talks to the back end at the address in `config.js` (`https://startsy.onrender.com/`) and
uses a live Socket.IO connection to the same address for chat.

## How to run it on your computer

1. Install [Node.js](https://nodejs.org) (20.19 or newer) and, on an Android phone, the **Expo Go
   version that matches this folder's SDK**. Right now that is SDK 58, the normal Play Store
   version of Expo Go.
2. Install the packages in this `frontend/` folder:
   ```bash
   npm install
   ```
   Do not hand-edit versions in `package.json`: many are pinned on purpose (the reasons are in
   `docs/SDK_UPGRADE_LOG.md`).
3. Start the development server:
   ```bash
   npx expo start
   ```
   Scan the QR code with Expo Go (phone on the same Wi-Fi as the computer). On the founder's Windows
   PC use the longer command in `CLAUDE.md`.

Push notifications cannot be tested in Expo Go on Android (Expo removed that in SDK 53). They need a
real build of the app.

> **Careful:** by default the app talks to the **live** server and database (see `config.js`).
> Anything you post, upvote or delete while testing is real. To use a server on your own computer,
> change `config.js` locally and never commit that change.

## How the APK is built

Builds use Expo's cloud build service (EAS) with `app.json` and `eas.json`. **Do not change these
files or `google-services.json` (Firebase push notifications) unless the upgrade requires it, and
never build or publish without the founder's OK.** Run the build tool with `npx eas-cli@latest`
(it is no longer installed inside the project).

- The app includes **expo-updates**, so JavaScript changes can be pushed to installed apps "over the
  air" with `eas update`. Treat `eas update` like a production release. An SDK upgrade cannot be
  shipped that way: it needs a new APK.
- Push notifications: `app/index.tsx` asks for permission, gets the phone's Expo push token and saves
  it on the server (`POST /api/updateNotificationToken`).

## How the code is organised

```
frontend/
├── index.js               the very first file that runs: loads compat/, then starts the app with
│                          React Navigation (Expo Router was removed in the upgrade)
├── app/index.tsx          START HERE: every screen (navigation stack), push-notification setup
├── compat/                small pieces that keep the app behaving as before on the new SDK:
│   ├── legacyWindow.js    old screen layout (status bar strip, window height, keyboard shrink)
│   ├── interactionManager.js  a React Native function that 0.88 removed
│   ├── Video.js           the old expo-av video player, rebuilt on expo-video
│   └── check-*.cjs        logic tests for the three files above (node compat/check-....cjs)
├── types/                 type information for the type-check only
├── config.js              server address
├── SCREENS/               every screen (see docs/SCREENS.md)
│   ├── greenscreen.js     first screen: welcome / login, or straight to the home screen
│   ├── logintrial.js      welcome screen with Log in / Create account / Terms & Conditions
│   ├── Main2.js           home screen with bottom tabs (used by everyone)
│   ├── Main1.js           older investor home screen (nothing opens it any more)
│   ├── main-1/, main-2/   tabs, feed items and chat screens
│   ├── JASH/              jobs, applicants, group details, terms & conditions, view post
│   └── edit profile pages/  editing profiles
├── Global/                app-wide shared data and the shared chat connection
├── components/, styles/   reusable pieces and shared style sheets
├── assets/                fonts, images, SVG icons
└── app.json, eas.json, google-services.json, react-native.config.js,
    withAndroidSoftInputMode.js   build configuration: change only when the upgrade requires it
```

There is no `babel.config.js` any more. The old one only added the animation library's plugin, which
Expo now adds by itself, so the project uses Expo's default settings.

Expo starter-template leftovers (`constants/Colors.ts`, `hooks/useColorScheme*`, `hooks/useThemeColor.ts`,
`components/navigation/TabBarIcon.tsx`) are not used by the app. The only test
(`components/__tests__/ThemedText-test.tsx`) is already broken in production: the `ThemedText` file it
tests no longer exists.

## Formatting

Style settings are in `.prettierrc.json`. Some screens were deliberately **not** auto-formatted
because the formatter would re-wrap on-screen text (see `docs/CLEANUP_LOG.md`).

## More documentation

- `docs/SCREENS.md`: every screen, what it does and which server endpoints it calls
- `docs/ENDPOINTS.md`: every server endpoint
- `CLAUDE.md`: working rules for this repository
