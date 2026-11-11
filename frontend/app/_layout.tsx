// Root layout. Expo Router shows the matching screen file (app/index.tsx) where <Slot /> is.
//
// Without this file Expo Router uses the same <Slot /> on its own. The only addition is the frame
// around it, which keeps every screen between Android's status bar and navigation bar and above the
// keyboard, the way the app was laid out before SDK 54. See compat/legacyWindow.js.

import { Slot } from "expo-router";
import { LegacyWindowFrame } from "../compat/legacyWindow";

export default function RootLayout() {
    return (
        <LegacyWindowFrame>
            <Slot />
        </LegacyWindowFrame>
    );
}
