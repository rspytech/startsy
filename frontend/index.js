// App entry point ("main" in package.json): the very first file that runs.
//
// 1. compat/legacyWindow recreates how Android laid the app out before SDK 54. It has to run before any
//    screen file is loaded, because the screens measure the window as soon as their file is loaded.
// 2. Then the app is started. Until SDK 54 the "Expo Router" library did this part. The app only used
//    it as a wrapper (all screens are listed in app/index.tsx and handled by React Navigation), and from
//    SDK 56 on Expo Router no longer works with the app's screen list, so it was removed. What it did is
//    recreated here: a safe-area provider, React Navigation's container with its default settings, and
//    app/index.tsx inside it. See docs/SDK_UPGRADE_LOG.md, stage 2.
import "./compat/legacyWindow";

import React from "react";
import { registerRootComponent } from "expo";
import { NavigationContainer } from "@react-navigation/native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { LegacyWindowFrame } from "./compat/legacyWindow";
import App from "./app/index";

function Root() {
    return (
        <SafeAreaProvider>
            <NavigationContainer>
                <LegacyWindowFrame>
                    <App />
                </LegacyWindowFrame>
            </NavigationContainer>
        </SafeAreaProvider>
    );
}

registerRootComponent(Root);
