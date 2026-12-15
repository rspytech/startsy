// Frame for log in, sign up and password reset: logo, one focused column, a way back.
// Same layout as website/src/components/AuthFrame.jsx.
import React from "react";
import { Pressable, View } from "react-native";
import { ChevronLeft } from "./icons";
import { useNavigation } from "@react-navigation/native";
import { colors, type } from "../lib/theme";
import { Logo, Screen, T, WakeNotice } from "./ui";

export default function AuthFrame({ title, intro, step, children, below, back = true }) {
    const navigation = useNavigation();
    const canBack = back && navigation.canGoBack();
    return (
        <Screen scroll header={<WakeNotice />}>
            <View style={{ height: 64, flexDirection: "row", alignItems: "center", paddingHorizontal: 16, gap: 4 }}>
                {canBack && (
                    <Pressable onPress={() => navigation.goBack()} accessibilityRole="button" accessibilityLabel="Back" hitSlop={12} style={{ marginLeft: -6, padding: 4 }}>
                        <ChevronLeft size={24} color={colors.muted} />
                    </Pressable>
                )}
                <Logo />
            </View>
            <View style={{ paddingHorizontal: 16, paddingTop: 24 }}>
                {step && (
                    <T muted style={[type.small, { marginBottom: 12 }]}>
                        Step {step[0]} of {step[1]}
                    </T>
                )}
                <T style={type.title} accessibilityRole="header">
                    {title}
                </T>
                {!!intro && (typeof intro === "string" ? <T soft style={{ marginTop: 8 }}>{intro}</T> : <View style={{ marginTop: 8 }}>{intro}</View>)}
                <View style={{ marginTop: 32 }}>{children}</View>
                {!!below && <View style={{ marginTop: 32 }}>{below}</View>}
            </View>
        </Screen>
    );
}
