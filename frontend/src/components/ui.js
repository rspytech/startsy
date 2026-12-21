// Small shared pieces, matching website/src/components/ui.jsx and the .btn / .field / .chip styles in
// website/src/styles.css: text, logo, avatar, buttons, form fields, loading / empty / error states, the
// "waking up" notice and the screen frame.
import React, { useEffect, useState } from "react";
import {
    ActivityIndicator,
    Animated,
    Image,
    Keyboard,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AlertCircle, Eye, EyeOff, RefreshCw } from "./icons";
import { colors, fonts, radius, type } from "../lib/theme";
import { wake } from "../lib/api";
import * as haptics from "../lib/haptics";
import { sized } from "../lib/format";

// Text in the app's body style. Fonts can grow with the phone's setting, up to 1.2x so layouts hold.
export function T({ style, display, muted, soft, ...props }) {
    return (
        <Text
            maxFontSizeMultiplier={1.2}
            style={[type.body, display && { fontFamily: fonts.display }, soft && { color: colors.soft }, muted && { color: colors.muted }, style]}
            {...props}
        />
    );
}

const LOGO = require("../../assets/images/logo.png");

export function Logo({ size = 28, onPress }) {
    const body = (
        <View style={styles.logo} accessibilityRole="header" accessibilityLabel="startsy">
            <Image source={LOGO} style={{ width: size, height: size }} resizeMode="contain" />
            <T display style={{ fontSize: 18, lineHeight: 24 }}>
                startsy
            </T>
        </View>
    );
    return onPress ? <Pressable onPress={onPress}>{body}</Pressable> : body;
}

export function Avatar({ user, size = 40 }) {
    const initial = (user?.name || user?.username || "?").trim()[0]?.toUpperCase() || "?";
    const box = { width: size, height: size, borderRadius: size / 2, backgroundColor: colors.raised };
    if (user?.avatarUrl) return <Image source={{ uri: sized(user.avatarUrl, 160) }} style={box} accessibilityIgnoresInvertColors />;
    return (
        <View style={[box, styles.center]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            <T display style={{ fontSize: size * 0.42, lineHeight: size * 0.55, color: colors.soft }}>
                {user ? initial : "?"}
            </T>
        </View>
    );
}

// variant: "go" (green, main action), "quiet" (outlined), "danger" (red outline), "text" (no frame).
export function Button({ title, onPress, variant = "go", disabled, busy, icon: Icon, size, style, textStyle, accessibilityLabel }) {
    const off = disabled || busy;
    const v = BUTTON[variant] || BUTTON.go;
    return (
        <Pressable
            onPress={onPress}
            disabled={off}
            accessibilityRole="button"
            accessibilityState={{ disabled: !!off, busy: !!busy }}
            accessibilityLabel={accessibilityLabel || title}
            style={({ pressed }) => [
                styles.btn,
                size === "lg" && { minHeight: 48 },
                v.box,
                pressed && v.pressed,
                pressed && { transform: [{ scale: 0.98 }] },
                off && { opacity: 0.5 },
                style,
            ]}
        >
            {Icon && <Icon size={16} color={v.text.color} />}
            {!!title && (
                <T style={[styles.btnText, v.text, textStyle]} numberOfLines={1}>
                    {title}
                </T>
            )}
        </Pressable>
    );
}

const BUTTON = {
    go: { box: { backgroundColor: colors.go }, pressed: { backgroundColor: colors.goPressed }, text: { color: colors.onGo, fontFamily: fonts.display } },
    quiet: { box: { borderWidth: 1, borderColor: colors.lineStrong }, pressed: { backgroundColor: colors.surface }, text: { color: colors.ink } },
    danger: { box: { borderWidth: 1, borderColor: colors.alert }, pressed: { backgroundColor: colors.alert }, text: { color: colors.alert } },
    text: { box: { paddingHorizontal: 0, minHeight: 36, alignSelf: "flex-start" }, pressed: { opacity: 0.7 }, text: { color: colors.muted, fontSize: 13, lineHeight: 18 } },
};

// A labelled text box with an optional hint or error under it. secureTextEntry = a password, with an eye to show it.
export function Field({ label, hint, error, style, inputStyle, multiline, secureTextEntry, onFocus, onBlur, onReveal, ref, ...props }) {
    const [focus, setFocus] = useState(false);
    const [shown, setShown] = useState(false);
    return (
        <View style={[{ gap: 8 }, style]}>
            {!!label && <T style={type.label}>{label}</T>}
            <View>
            <TextInput
                ref={ref}
                secureTextEntry={!!secureTextEntry && !shown}
                accessibilityLabel={label}
                placeholderTextColor={colors.placeholder}
                selectionColor={colors.go}
                cursorColor={colors.go}
                maxFontSizeMultiplier={1.2}
                multiline={multiline}
                onFocus={(e) => (setFocus(true), onFocus?.(e))}
                onBlur={(e) => (setFocus(false), onBlur?.(e))}
                style={[
                    styles.field,
                    multiline && { minHeight: 96, textAlignVertical: "top" },
                    focus && { borderColor: colors.go },
                    !!error && { borderColor: colors.alert },
                    !!secureTextEntry && { paddingRight: 48 },
                    inputStyle,
                ]}
                {...props}
            />
            {!!secureTextEntry && (
                <Pressable
                    onPress={() => (setShown(!shown), onReveal?.(!shown))}
                    accessibilityRole="button"
                    accessibilityLabel={shown ? "Hide password" : "Show password"}
                    style={[styles.center, { position: "absolute", right: 0, top: 0, bottom: 0, width: 48 }]}
                >
                    {shown ? <EyeOff size={18} strokeWidth={1.75} color={colors.muted} /> : <Eye size={18} strokeWidth={1.75} color={colors.muted} />}
                </Pressable>
            )}
            </View>
            {!!(error || hint) && (
                <T style={[type.xs, { color: error ? colors.alert : colors.muted }]} accessibilityLiveRegion={error ? "polite" : "none"}>
                    {error || hint}
                </T>
            )}
        </View>
    );
}

export function FormError({ children }) {
    useEffect(() => {
        if (children) haptics.error();
    }, [children]);
    if (!children) return null;
    return (
        <View style={styles.formError} accessibilityLiveRegion="polite" accessibilityRole="alert">
            <AlertCircle size={16} color={colors.alert} style={{ marginTop: 2 }} />
            <T style={[type.small, { color: colors.alert, flex: 1 }]}>{children}</T>
        </View>
    );
}

// Pill toggle (.chip on the website); white when chosen.
export function Chip({ label, on, onPress, icon: Icon }) {
    return (
        <Pressable
            onPress={() => {
                haptics.tap();
                onPress?.();
            }}
            accessibilityRole="button"
            accessibilityState={{ selected: !!on }}
            style={[styles.chip, on && { backgroundColor: colors.ink, borderColor: colors.ink }]}
        >
            {Icon && <Icon size={14} color={on ? colors.night : colors.soft} />}
            <T style={[type.xs, { fontWeight: "500", color: on ? colors.night : colors.soft }]}>{label}</T>
        </Pressable>
    );
}

export const Spinner = ({ size = "small" }) => <ActivityIndicator size={size} color={colors.go} accessibilityLabel="Loading" />;

// Grey placeholder rows while a list loads (the website's PostSkeleton), gently pulsing.
export function Skeleton({ count = 3, lines = 2 }) {
    const pulse = React.useRef(new Animated.Value(0.6)).current;
    useEffect(() => {
        const loop = Animated.loop(
            Animated.sequence([
                Animated.timing(pulse, { toValue: 1, duration: 700, useNativeDriver: true }),
                Animated.timing(pulse, { toValue: 0.6, duration: 700, useNativeDriver: true }),
            ]),
        );
        loop.start();
        return () => loop.stop();
    }, []);
    const bar = (w) => ({ height: 12, width: w, borderRadius: 6, backgroundColor: colors.raised });
    return (
        <Animated.View style={{ opacity: pulse }} accessibilityLabel="Loading" accessibilityRole="progressbar">
            {Array.from({ length: count }, (_, i) => (
                <View key={i} style={{ borderBottomWidth: 1, borderBottomColor: colors.line, paddingHorizontal: 16, paddingVertical: 16 }}>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
                        <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: colors.raised }} />
                        <View style={{ flex: 1, gap: 8 }}>
                            <View style={bar(128)} />
                            <View style={bar(80)} />
                        </View>
                    </View>
                    {lines > 0 && (
                        <View style={{ marginTop: 16, gap: 8 }}>
                            <View style={bar("100%")} />
                            {lines > 1 && <View style={bar("80%")} />}
                        </View>
                    )}
                </View>
            ))}
        </Animated.View>
    );
}

export const Loading = () => (
    <View style={[styles.center, { flex: 1, minHeight: 200 }]}>
        <Spinner />
    </View>
);

export function Empty({ title, children, action }) {
    return (
        <View style={{ paddingHorizontal: 24, paddingVertical: 48, alignItems: "center" }}>
            <T display style={{ fontSize: 16, lineHeight: 22, textAlign: "center" }}>
                {title}
            </T>
            {!!children && <T muted style={{ marginTop: 8, textAlign: "center", maxWidth: 360 }}>{children}</T>}
            {action && <View style={{ marginTop: 20 }}>{action}</View>}
        </View>
    );
}

export function ErrorState({ error, onRetry }) {
    return (
        <View style={{ paddingHorizontal: 24, paddingVertical: 48, alignItems: "center" }} accessibilityRole="alert">
            <T display style={{ fontSize: 16, lineHeight: 22 }}>{error?.status === 0 ? "No connection" : "That did not load"}</T>
            <T muted style={{ marginTop: 8, textAlign: "center", maxWidth: 360 }}>{error?.message || "Something went wrong."}</T>
            {onRetry && <Button variant="quiet" icon={RefreshCw} title="Try again" onPress={onRetry} style={{ marginTop: 20 }} />}
        </View>
    );
}

// "Waking up startsy…" while the free server starts (the website shows the same line).
export function WakeNotice() {
    const [slow, setSlow] = useState(false);
    useEffect(() => {
        wake(setSlow);
    }, []);
    if (!slow) return null;
    return (
        <View style={styles.wake} accessibilityLiveRegion="polite">
            <View style={styles.wakeDot} />
            <T soft style={type.small}>Waking up startsy. This takes up to a minute after a quiet spell.</T>
        </View>
    );
}

// How much of the app the on-screen keyboard covers right now (0 when closed). Screens add this much space at
// the bottom so text boxes and buttons stay above the keyboard. Android sometimes shrinks the whole app for the
// keyboard itself (Expo Go does: then the app already ends at the keyboard and this is 0) and sometimes draws
// the keyboard over the app (then this is the covered part). The app's outer view (index.js) reports its
// height through onRootLayout, which is what tells the two apart.
// bottom: space the screen already keeps at its own bottom (the tab bar, or the navigation bar strip).
let rootHeight = 0;
const rootListeners = new Set();
export function onRootLayout(e) {
    rootHeight = e.nativeEvent.layout.height;
    rootListeners.forEach((fn) => fn(rootHeight));
}
export function useKeyboardSpace(bottom = 0) {
    const [keyboardTop, setKeyboardTop] = useState(null);
    const [root, setRoot] = useState(rootHeight);
    useEffect(() => {
        const show = Keyboard.addListener("keyboardDidShow", (e) => setKeyboardTop(e?.endCoordinates?.screenY ?? null));
        const hide = Keyboard.addListener("keyboardDidHide", () => setKeyboardTop(null));
        rootListeners.add(setRoot);
        return () => {
            show.remove();
            hide.remove();
            rootListeners.delete(setRoot);
        };
    }, []);
    if (keyboardTop == null || !root) return 0;
    return Math.max(0, Math.round(root - keyboardTop - bottom));
}

// A full screen: dark background, room for the status bar, and (scroll) a scrolling body that stays
// above the keyboard.
export function Screen({ children, scroll, header, contentStyle, refreshControl, bottomInset = true, background, keyboardBottom = 0 }) {
    const insets = useSafeAreaInsets();
    const keyboard = useKeyboardSpace(keyboardBottom);
    const pad = { paddingTop: insets.top, ...(background && { backgroundColor: background }) };
    if (!scroll)
        return (
            <View style={[styles.screen, pad]}>
                {header}
                <View style={[{ flex: 1 }, contentStyle]}>{children}</View>
            </View>
        );
    return (
        <View style={[styles.screen, pad, { paddingBottom: keyboard }]}>
            {header}
            <ScrollView
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={[{ flexGrow: 1, paddingBottom: bottomInset ? insets.bottom + 24 : 24 }, contentStyle]}
                refreshControl={refreshControl}
            >
                {children}
            </ScrollView>
        </View>
    );
}

// Loads data on open and when deps change; retry() loads again. Same as the website's useLoad.
export function useLoad(fn, deps) {
    const [state, setState] = useState({ loading: true, data: null, error: null });
    const [n, setN] = useState(0);
    useEffect(() => {
        let live = true;
        setState((s) => ({ ...s, loading: true, error: null }));
        fn().then(
            (data) => live && setState({ loading: false, data, error: null }),
            (error) => live && setState({ loading: false, data: null, error }),
        );
        return () => {
            live = false;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [...deps, n]);
    return { ...state, retry: () => setN((x) => x + 1), set: (data) => setState((s) => ({ ...s, data })) };
}

export const styles = StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.night },
    center: { alignItems: "center", justifyContent: "center" },
    logo: { flexDirection: "row", alignItems: "center", gap: 8 },
    btn: {
        minHeight: 44,
        paddingHorizontal: 20,
        borderRadius: radius.pill,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: 8,
    },
    btnText: { fontSize: 14, fontWeight: "500" },
    field: {
        minHeight: 44,
        borderRadius: radius.field,
        borderWidth: 1,
        borderColor: colors.lineStrong,
        backgroundColor: colors.night,
        paddingHorizontal: 12,
        paddingVertical: 8,
        color: colors.ink,
        fontSize: 14,
    },
    formError: {
        flexDirection: "row",
        gap: 8,
        alignItems: "flex-start",
        borderWidth: 1,
        borderColor: "rgba(242,109,109,0.4)",
        borderRadius: 8,
        paddingHorizontal: 12,
        paddingVertical: 8,
    },
    chip: {
        minHeight: 36,
        paddingHorizontal: 12,
        borderRadius: radius.pill,
        borderWidth: 1,
        borderColor: colors.lineStrong,
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
    },
    wake: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: 8,
        backgroundColor: colors.surface,
        paddingHorizontal: 16,
        paddingVertical: 8,
    },
    wakeDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.go },
});
