// App entry point ("main" in package.json): the very first file that runs. The app itself is src/App.js.
// GestureHandlerRootView: the touch library needs it once around the whole app (for swipes and sheets).
import React from "react";
import { registerRootComponent } from "expo";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";
import App from "./src/App";
import { onRootLayout } from "./src/components/ui";

function Root() {
    return (
        <GestureHandlerRootView style={{ flex: 1, backgroundColor: "#0a0a0a" }} onLayout={onRootLayout}>
            <SafeAreaProvider>
                <App />
            </SafeAreaProvider>
        </GestureHandlerRootView>
    );
}

registerRootComponent(Root);
