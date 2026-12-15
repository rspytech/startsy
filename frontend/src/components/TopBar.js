// The bar at the top of each signed-in screen: the logo on Home (as on startsy.in on a phone), the page name on the
// other tabs, or a back arrow and a title on screens opened from them. `right` holds the screen's own actions.
import React from "react";
import { Pressable, View } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { colors } from "../lib/theme";
import { ArrowLeft } from "./icons";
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
                            <T display style={{ fontSize: 18, lineHeight: 24 }} numberOfLines={1} accessibilityRole="header">
                                {title}
                            </T>
                        )}
                        {!!sub && <T muted style={{ fontSize: 13, lineHeight: 17 }} numberOfLines={1}>{sub}</T>}
                    </View>
                </>
            ) : title ? (
                <T display style={{ flex: 1, fontSize: 22, lineHeight: 28 }} numberOfLines={1} accessibilityRole="header">
                    {title}
                </T>
            ) : (
                <View style={{ flex: 1 }}>
                    <Logo />
                </View>
            )}
            {right}
        </View>
    );
}
