// Pop-ups in startsy's own style, used where the website has a dropdown, a "more" menu or a browser prompt:
//   <Select>   a field that opens a list to pick from (the website's Select)
//   <Sheet>    a panel that slides up from the bottom with actions
//   ask()      a question with a text box, e.g. "What is wrong with it?" (replaces window.prompt)
//   confirm()  "Delete this for good?" with Cancel / OK (replaces window.confirm)
import React, { createContext, useCallback, useContext, useRef, useState } from "react";
import { Alert, Modal, Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors, type } from "../lib/theme";
import { Check, ChevronDown } from "./icons";
import { Button, Field, T } from "./ui";
import * as haptics from "../lib/haptics";

export function Sheet({ open, onClose, title, children }) {
    const insets = useSafeAreaInsets();
    return (
        <Modal visible={open} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
            <Pressable style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.55)" }} onPress={onClose} accessibilityLabel="Close" />
            <View
                style={{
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
            </View>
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
                minHeight: 52,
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

export function confirm(title, message, okLabel = "OK", destructive = true) {
    if (destructive) haptics.warn();
    return new Promise((resolve) =>
        Alert.alert(title, message, [
            { text: "Cancel", style: "cancel", onPress: () => resolve(false) },
            { text: okLabel, style: destructive ? "destructive" : "default", onPress: () => resolve(true) },
        ], { cancelable: true, onDismiss: () => resolve(false) }),
    );
}

export const notice = (title, message) => Alert.alert(title, message);

// ask(): a small dialog with a text box. Needs <AskProvider> once around the app.
const AskContext = createContext(null);
export function AskProvider({ children }) {
    const [state, setState] = useState(null);
    const [text, setText] = useState("");
    const resolver = useRef(null);
    const ask = useCallback((title, placeholder = "", okLabel = "Send") => {
        setText("");
        setState({ title, placeholder, okLabel });
        return new Promise((resolve) => (resolver.current = resolve));
    }, []);
    const close = (value) => {
        setState(null);
        resolver.current?.(value);
        resolver.current = null;
    };
    return (
        <AskContext.Provider value={ask}>
            {children}
            <Modal visible={!!state} transparent animationType="fade" onRequestClose={() => close(null)} statusBarTranslucent>
                <View style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.55)", justifyContent: "center", padding: 24 }}>
                    <View style={{ backgroundColor: colors.raised, borderRadius: 16, borderWidth: 1, borderColor: colors.lineStrong, padding: 20, gap: 16 }}>
                        <T display style={{ fontSize: 18, lineHeight: 24 }}>{state?.title}</T>
                        <Field value={text} onChangeText={setText} placeholder={state?.placeholder} autoFocus maxLength={300} multiline inputStyle={{ minHeight: 72 }} />
                        <View style={{ flexDirection: "row", justifyContent: "flex-end", gap: 8 }}>
                            <Button variant="quiet" title="Cancel" onPress={() => close(null)} />
                            <Button title={state?.okLabel} disabled={!text.trim()} onPress={() => close(text.trim())} />
                        </View>
                    </View>
                </View>
            </Modal>
        </AskContext.Provider>
    );
}
export const useAsk = () => useContext(AskContext);
