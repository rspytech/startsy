// App entry point ("main" in package.json): the very first file that runs.
//
// 1. compat/legacyWindow recreates how Android laid the app out before SDK 54. It has to run before any
//    screen file is loaded, because the screens measure the window as soon as their file is loaded.
// 2. Then the app is started. Until SDK 54 the "Expo Router" library did this part. The app only used
//    it as a wrapper (all screens are listed in app/index.tsx and handled by React Navigation), and from
//    SDK 56 on Expo Router no longer works with the app's screen list, so it was removed. What it did is
//    recreated here: a safe-area provider, React Navigation's container with its default settings, and
//    app/index.tsx inside it. See docs/SDK_UPGRADE_LOG.md, stage 2.
// 3. compat/interactionManager puts back a React Native function that version 0.88 removed.
import "./compat/legacyWindow";
// (see point 3 above)
import "./compat/interactionManager";

import React from "react";
import { registerRootComponent } from "expo";
import { NavigationContainer } from "@react-navigation/native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { LegacyWindowFrame } from "./compat/legacyWindow";
import App from "./app/index";

// GestureHandlerRootView: the touch-handling library (version 3 since SDK 58) needs it above every
// slide-up sheet and swipe area. Several screens already add their own; one around the whole app, as
// the library recommends, makes sure none is ever missing. It is an invisible full-screen view.
function Root() {
    return (
        <GestureHandlerRootView style={{ flex: 1 }}>
            <SafeAreaProvider>
                <NavigationContainer>
                    <LegacyWindowFrame>
                        <App />
                    </LegacyWindowFrame>
                </NavigationContainer>
            </SafeAreaProvider>
        </GestureHandlerRootView>
    );
}

registerRootComponent(Root);
