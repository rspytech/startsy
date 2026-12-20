// The bar at the top of each signed-in screen: the logo on Home (as on startsy.in on a phone), the page name on the
// other tabs, or a back arrow and a title on screens opened from them. `right` holds the screen's own actions.
// On the tabs, Settings sits as a gear in the top right corner (as on startsy.in since 2026-12-21).
import React from "react";
import { Pressable, View } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { colors } from "../lib/theme";
import { ArrowLeft, Settings } from "./icons";
import { Logo, T } from "./ui";

export default function TopBar({ title, back, right, sub, onBack, left }) {
    const navigation = useNavigation();
    return (
        <View style={{ height: 56, flexDirection: "row", alignItems: "center", borderBottomWidth: 1, borderBottomColor: colors.line, paddingHorizontal: back ? 4 : 16, gap: 4 }}>
            {back ? (
                <>
                    <Pressable onPress={onBack || (() => navigation.goBack())} accessibilityRole="button" accessibilityLabel="Back" style={{ width: 44, height: 44, alignItems: "center", justifyContent: "center" }}>
                        <ArrowLeft size={20} color={colors.muted} />
                    </Pressable>
                    {left}
                    <View style={{ flex: 1, minWidth: 0 }}>
                        {!!title && (
                            <T display style={{ fontSize: 16, lineHeight: 22 }} numberOfLines={1} accessibilityRole="header">
                                {title}
                            </T>
                        )}
                        {!!sub && <T muted style={{ fontSize: 12, lineHeight: 16 }} numberOfLines={1}>{sub}</T>}
                    </View>
                </>
            ) : title ? (
                <T display style={{ flex: 1, fontSize: 18, lineHeight: 24 }} numberOfLines={1} accessibilityRole="header">
                    {title}
                </T>
            ) : (
                <View style={{ flex: 1 }}>
                    <Logo />
                </View>
            )}
            {right}
            {!back && (
                <Pressable onPress={() => navigation.navigate("Settings")} accessibilityRole="button" accessibilityLabel="Settings" hitSlop={4} style={({ pressed }) => ({ width: 44, height: 44, marginRight: -8, borderRadius: 22, alignItems: "center", justifyContent: "center", backgroundColor: pressed ? colors.surface : "transparent" })}>
                    <Settings size={20} strokeWidth={1.75} color={colors.muted} />
                </Pressable>
            )}
        </View>
    );
}
