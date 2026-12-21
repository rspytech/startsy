// Pop-ups in startsy's own style, used where the website has a dropdown, a "more" menu or a browser prompt:
//   <Select>   a field that opens a list to pick from (the website's Select)
//   <Sheet>    a panel that slides up from the bottom with actions
//   ask()      a question with a text box, e.g. "What is wrong with it?" (replaces window.prompt)
//   confirm()  "Delete this for good?" with Cancel / OK (replaces window.confirm)
import React, { useEffect, useRef, useState } from "react";
import { Animated, Easing, Modal, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors, type } from "../lib/theme";
import { Check, ChevronDown } from "./icons";
import { Button, Field, T } from "./ui";
import * as haptics from "../lib/haptics";

export function Sheet({ open, onClose, title, children }) {
    const insets = useSafeAreaInsets();
    const rise = useRef(new Animated.Value(0)).current;
    useEffect(() => {
        rise.setValue(0);
        if (open) Animated.timing(rise, { toValue: 1, duration: 240, easing: Easing.bezier(0.22, 1, 0.36, 1), useNativeDriver: true }).start();
    }, [open]);
    return (
        <Modal visible={open} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
            <Pressable style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.55)" }} onPress={onClose} accessibilityLabel="Close" />
            <Animated.View
                style={{
                    transform: [{ translateY: rise.interpolate({ inputRange: [0, 1], outputRange: [48, 0] }) }],
                    backgroundColor: colors.raised,
                    borderTopLeftRadius: 16,
                    borderTopRightRadius: 16,
                    borderWidth: 1,
                    borderColor: colors.lineStrong,
                    paddingTop: 8,
                    paddingBottom: insets.bottom + 8,
                    maxHeight: "75%",
                }}
            >
                <View style={{ alignSelf: "center", width: 36, height: 4, borderRadius: 2, backgroundColor: colors.lineStrong, marginBottom: 8 }} />
                {!!title && <T style={[type.label, { paddingHorizontal: 20, paddingVertical: 8 }]}>{title}</T>}
                <ScrollView bounces={false}>{children}</ScrollView>
            </Animated.View>
        </Modal>
    );
}

// One row in a Sheet.
export function SheetItem({ label, icon: Icon, onPress, danger, selected }) {
    const color = danger ? colors.alert : selected ? colors.ink : colors.soft;
    return (
        <Pressable
            onPress={onPress}
            accessibilityRole="menuitem"
            accessibilityState={{ selected: !!selected }}
            style={({ pressed }) => ({
                minHeight: 48,
                paddingHorizontal: 20,
                flexDirection: "row",
                alignItems: "center",
                gap: 12,
                backgroundColor: pressed ? colors.surface : "transparent",
            })}
        >
            {Icon && <Icon size={18} color={color} />}
            <T style={{ flex: 1, color, fontWeight: selected ? "500" : "400" }}>{label}</T>
            {selected && <Check size={18} color={colors.go} />}
        </Pressable>
    );
}

// A dropdown field: shows the current choice, opens a sheet with all choices.
export function Select({ value, onChange, options, label, small, style }) {
    const [open, setOpen] = useState(false);
    const current = options.find((o) => o.value === value) || options[0];
    return (
        <>
            <Pressable
                onPress={() => setOpen(true)}
                accessibilityRole="button"
                accessibilityLabel={label ? `${label}: ${current?.label}` : current?.label}
                style={[
                    {
                        minHeight: small ? 36 : 44,
                        borderRadius: 8,
                        borderWidth: 1,
                        borderColor: open ? colors.go : colors.lineStrong,
                        backgroundColor: colors.night,
                        paddingHorizontal: 12,
                        flexDirection: "row",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: 8,
                    },
                    style,
                ]}
            >
                <T style={small ? type.small : undefined} numberOfLines={1}>
                    {current?.label}
                </T>
                <ChevronDown size={16} color={colors.muted} />
            </Pressable>
            <Sheet open={open} onClose={() => setOpen(false)} title={label}>
                {options.map((o) => (
                    <SheetItem
                        key={o.value}
                        label={o.label}
                        selected={o.value === value}
                        onPress={() => {
                            setOpen(false);
                            if (o.value !== value) onChange(o.value);
                        }}
                    />
                ))}
            </Sheet>
        </>
    );
}

// confirm(), notice() and ask() share one dialog, shown by <AskProvider> (once around the app).
let openDialog = null;
export function confirm(title, message, okLabel = "OK", destructive = true) {
    if (destructive) haptics.warn();
    return openDialog ? openDialog({ title, message, okLabel, destructive, cancel: true }).then((v) => v === true) : Promise.resolve(false);
}
export const notice = (title, message) => openDialog?.({ title, message, okLabel: "OK" });
const ask = (title, placeholder = "", okLabel = "Send") => openDialog({ title, placeholder, okLabel, input: true, cancel: true }).then((v) => v || null);
export const useAsk = () => ask;

export function AskProvider({ children }) {
    const [state, setState] = useState(null);
    const [text, setText] = useState("");
    const resolver = useRef(null);
    useEffect(() => {
        openDialog = (d) => {
            resolver.current?.(null); // a newer question replaces an open one
            setText("");
            setState(d);
            return new Promise((resolve) => (resolver.current = resolve));
        };
        return () => (openDialog = null);
    }, []);
    const close = (value) => {
        setState(null);
        resolver.current?.(value);
        resolver.current = null;
    };
    const d = state || {};
    return (
        <>
            {children}
            <Modal visible={!!state} transparent animationType="fade" onRequestClose={() => close(null)} statusBarTranslucent navigationBarTranslucent>
                <View style={{ flex: 1, justifyContent: "center", alignItems: "center", padding: 24 }}>
                    <Pressable style={[StyleSheet.absoluteFill, { backgroundColor: "rgba(0,0,0,0.6)" }]} onPress={() => close(null)} accessibilityLabel="Close" />
                    <View accessibilityViewIsModal style={{ width: "100%", maxWidth: 360, backgroundColor: colors.raised, borderRadius: 16, borderWidth: 1, borderColor: colors.lineStrong, padding: 20 }}>
                        <T style={type.h3} accessibilityRole="header">{d.title}</T>
                        {!!d.message && <T soft style={{ marginTop: 8 }}>{d.message}</T>}
                        {d.input && <Field style={{ marginTop: 16 }} accessibilityLabel={d.title} value={text} onChangeText={setText} placeholder={d.placeholder} autoFocus maxLength={300} multiline inputStyle={{ minHeight: 72 }} />}
                        <View style={{ marginTop: 20, flexDirection: "row", gap: 8 }}>
                            {d.cancel && <Button variant="quiet" title="Cancel" style={{ flex: 1 }} onPress={() => close(null)} />}
                            <Button variant={d.destructive ? "danger" : "go"} title={d.okLabel} style={{ flex: 1 }} disabled={d.input && !text.trim()} onPress={() => close(d.input ? text.trim() : true)} />
                        </View>
                    </View>
                </View>
            </Modal>
        </>
    );
}
