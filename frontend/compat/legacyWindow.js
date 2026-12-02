// Keeps the app laid out the way Android laid it out before "edge-to-edge" became compulsory.
// Background and how it was checked: docs/SDK_UPGRADE_LOG.md, step 1.4.
//
// Up to Expo SDK 53 (the live app is on SDK 52) Android:
//   - drew the app between the status bar and the navigation bar,
//   - let the code colour the status bar (StatusBar.setBackgroundColor),
//   - shrank the app when the keyboard opened ("adjustResize"), and
//   - reported the window height as "screen minus the navigation bar".
// From SDK 54 Android draws every app behind both bars, ignores the status bar colour, no longer
// shrinks the app for the keyboard, and on Android 15+ reports the full screen as the window height.
//
// The screens were written for the old behaviour: 68 files size things from the window height,
// 34 set the status bar colour, and the chat, login and sign-up screens rely on the keyboard shrink.
// Rather than rewrite them, this file recreates the old behaviour in one place:
//   1. StatusBar.setBackgroundColor(colour) paints a strip behind the status bar.
//   2. Dimensions.get("window").height reports what it used to.
//   3. <LegacyWindowFrame> keeps the screens between the two bars and shrinks them for the keyboard.
//   4. Inside the frame, libraries that ask "how big are the bars?" (the bottom tab bar does) get
//      the old answer, zero, because the screens no longer sit behind the bars.
//   5. Keyboard events give the keyboard's position measured from the top of the screens' area,
//      the same place the screens measure themselves from.
//
// index.js imports this file before anything else, because the screens measure the window the
// moment their file is loaded. index.js also wraps the whole app in <LegacyWindowFrame>.
// iOS is left exactly as it was (the app ships on Android only).

import React, { useEffect, useState, useSyncExternalStore } from "react";
import { Dimensions, Keyboard, Platform, StatusBar, StyleSheet, View, processColor } from "react-native";
import { SafeAreaProvider, initialWindowMetrics, useSafeAreaInsets } from "react-native-safe-area-context";

const isAndroid = Platform.OS === "android";

// The colour app.json gave the status bar ("androidStatusBar.backgroundColor").
const DEFAULT_STATUS_BAR_COLOR = "#16181a";
// Android's own colour for the navigation bar when an app does not choose one, as the live app does.
const NAVIGATION_BAR_COLOR = "#000000";

// ---------------------------------------------------------------------------------------------
// 1. Status bar colour
// ---------------------------------------------------------------------------------------------

let statusBarColor = DEFAULT_STATUS_BAR_COLOR;
const statusBarColorListeners = new Set();

function subscribeToStatusBarColor(listener) {
    statusBarColorListeners.add(listener);
    return () => statusBarColorListeners.delete(listener);
}

function getStatusBarColor() {
    return statusBarColor;
}

if (isAndroid) {
    // Every screen keeps calling StatusBar.setBackgroundColor("#16181a") as before. Android now
    // ignores that call, so it is pointed at the strip drawn by <LegacyWindowFrame> instead.
    StatusBar.setBackgroundColor = (color) => {
        // As before, a value React Native cannot read as a colour changes nothing.
        if (processColor(color) == null) {
            return;
        }
        if (color !== statusBarColor) {
            statusBarColor = color;
            statusBarColorListeners.forEach((listener) => listener());
        }
    };
}

// ---------------------------------------------------------------------------------------------
// 2. Window height
// ---------------------------------------------------------------------------------------------

const realDimensionsGet = Dimensions.get.bind(Dimensions);

// Height of the navigation bar (the back / home / recents area, or the gesture strip), in the same
// units the screens use. The exact value arrives with the first render of <LegacyWindowFrame>;
// until then use what Android has already told us, or work it out from the two sizes it reports.
let navigationBarHeight = firstGuessOfNavigationBarHeight();
const MAX_NAVIGATION_BAR_HEIGHT = 80;

function firstGuessOfNavigationBarHeight() {
    const known = initialWindowMetrics?.insets?.bottom;
    if (typeof known === "number") {
        return known;
    }
    const difference = realDimensionsGet("screen").height - realDimensionsGet("window").height;
    return difference > 0 ? difference : 0;
}

if (isAndroid) {
    // The old window height was "screen height minus the navigation bar" on every Android version.
    // Android 15+ now reports the full screen instead, which would make every screen that sizes
    // itself from the window height too tall. Report the old value. Width, scale and font scale are
    // passed through untouched, and Dimensions.get("screen") is not changed at all.
    Dimensions.get = (dimension) => {
        const real = realDimensionsGet(dimension);
        if (dimension !== "window") {
            return real;
        }
        const legacyHeight = realDimensionsGet("screen").height - navigationBarHeight;
        return { ...real, height: Math.min(real.height, legacyHeight) };
    };
}

// ---------------------------------------------------------------------------------------------
// 5. Where the keyboard is
// ---------------------------------------------------------------------------------------------

// Height of the status bar strip above the screens. The exact value arrives with the first render
// of <LegacyWindowFrame>, like the navigation bar height above.
let statusBarHeight = initialWindowMetrics?.insets?.top ?? 0;

// Keyboard events say where the keyboard starts ("screenY") counted from the top of the screen. The
// screens' keyboard helpers (React Native's KeyboardAvoidingView on 25 screens, and
// react-native-keyboard-aware-scroll-view) compare it with their own position, which they count
// from the top of the screens' area, just below the status bar strip. Counted from different
// places, the two are a status bar apart, so those helpers left the bottom of the form that much
// behind the keyboard. Android used to make up for it by nudging the window; now it no longer
// does. Found on the emulator 2026-12-02: on the sign-up password screen the "Confirm password" box
// and the Next button stayed behind the keyboard. Counting from the same place fixes the helpers,
// and Android's own scroll views then bring the box being typed in above the keyboard again.
function keyboardEventFromScreensTop(event) {
    const end = event?.endCoordinates;
    if (!end || typeof end.screenY !== "number" || statusBarHeight <= 0) {
        return event;
    }
    return { ...event, endCoordinates: { ...end, screenY: end.screenY - statusBarHeight } };
}

if (isAndroid) {
    const realAddListener = Keyboard.addListener.bind(Keyboard);
    Keyboard.addListener = (eventName, listener, context) =>
        realAddListener(eventName, (event) => listener.call(context, keyboardEventFromScreensTop(event)));
}

// ---------------------------------------------------------------------------------------------
// 3. The frame around every screen
// ---------------------------------------------------------------------------------------------

// Height of the open keyboard above the navigation bar, 0 when it is closed. These are the same
// "keyboardDidShow" / "keyboardDidHide" events the screens themselves listen to.
function useKeyboardHeight() {
    const [keyboardHeight, setKeyboardHeight] = useState(0);

    useEffect(() => {
        const onShow = Keyboard.addListener("keyboardDidShow", (event) => {
            setKeyboardHeight(event?.endCoordinates?.height ?? 0);
        });
        const onHide = Keyboard.addListener("keyboardDidHide", () => {
            setKeyboardHeight(0);
        });
        return () => {
            onShow.remove();
            onHide.remove();
        };
    }, []);

    return keyboardHeight;
}

export function LegacyWindowFrame({ children }) {
    const insets = useSafeAreaInsets();
    const color = useSyncExternalStore(subscribeToStatusBarColor, getStatusBarColor);
    const keyboardHeight = useKeyboardHeight();
    // The frame's own height. It normally stays the full screen height; see shrunkByAndroid below.
    const [frameHeight, setFrameHeight] = useState(0);

    if (!isAndroid) {
        return children;
    }

    // The screens are rendered after this line, and they read the window height as their files are
    // loaded, so the exact navigation bar height has to be in place first.
    // While the keyboard is open, Android 15+ adds the keyboard to the bottom inset (24 -> 336 on a
    // Pixel 8a). That is not the navigation bar, so only small values update it (bars are under 80;
    // a keyboard is always taller). Found on the emulator 2026-11-29: counting the keyboard twice
    // pushed the login and sign-up forms off the screen.
    if (insets.bottom < MAX_NAVIGATION_BAR_HEIGHT) {
        navigationBarHeight = insets.bottom;
    }
    statusBarHeight = insets.top;

    // Android should no longer shrink the app for the keyboard on SDK 54+. If it ever does (the
    // frame itself gets shorter while the keyboard is open), do not shrink the screens a second time.
    const screen = realDimensionsGet("screen");
    const shrunkByAndroid =
        keyboardHeight > 0 && frameHeight > 0 && frameHeight < screen.height - keyboardHeight / 2;
    const keyboardSpace = shrunkByAndroid ? 0 : keyboardHeight;

    // What the screens' area looks like to libraries that ask about the bars: no bar overlaps it.
    // Only used for the very first render; after that the inner SafeAreaProvider measures it itself.
    const insideTheBars = {
        insets: { top: 0, right: 0, bottom: 0, left: 0 },
        frame: {
            x: 0,
            y: insets.top,
            width: screen.width,
            height: screen.height - insets.top - insets.bottom,
        },
    };

    return (
        <View style={styles.frame} onLayout={(event) => setFrameHeight(event.nativeEvent.layout.height)}>
            {/* Where the status bar is. Used to be coloured by Android itself. */}
            <View style={{ height: insets.top, backgroundColor: color }} />
            {/* The area the app has always had: between the two bars, above the keyboard. */}
            <SafeAreaProvider style={styles.screens} initialMetrics={insideTheBars}>
                {children}
            </SafeAreaProvider>
            {/* Where the navigation bar is and, while it is open, the keyboard. */}
            {/* The bottom inset may already include the keyboard (see above): count it once. */}
            <View style={{ height: Math.max(insets.bottom, navigationBarHeight + keyboardSpace), backgroundColor: NAVIGATION_BAR_COLOR }} />
        </View>
    );
}

const styles = StyleSheet.create({
    frame: {
        flex: 1,
    },
    screens: {
        flex: 1,
    },
});
