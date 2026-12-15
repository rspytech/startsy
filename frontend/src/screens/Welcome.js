// First screen for someone signed out: the startsy word, the website's opening lines, and the two ways in
// (Join as a Founder / Join as a Builder), like the top of startsy.in.
import React from "react";
import { Image, View } from "react-native";
import { colors } from "../lib/theme";
import { Button, Screen, T, WakeNotice } from "../components/ui";

const LOGO = require("../../assets/images/logo.png");

export default function Welcome({ navigation }) {
    return (
        <Screen scroll header={<WakeNotice />} background="#16181A" contentStyle={{ paddingHorizontal: 20 }}>
            <View style={{ flex: 1, justifyContent: "center", paddingVertical: 32 }}>
                <Image source={LOGO} style={{ width: 72, height: 72 }} resizeMode="contain" accessibilityLabel="startsy" />
                <T display style={{ fontSize: 42, lineHeight: 50, marginTop: 32, color: "#fafafa" }} accessibilityRole="header">
                    Starting made easy.
                </T>
                <T style={{ marginTop: 20, fontSize: 18, lineHeight: 28, color: "#cccccc" }}>
                    A first startup rarely stalls on the idea. It stalls on finding the people to build it with.{" "}
                    <T style={{ fontSize: 18, lineHeight: 28, color: colors.ink }}>
                        startsy is where India's first-time founders and builders find each other.
                    </T>
                </T>
                <View style={{ marginTop: 36, gap: 12 }}>
                    <Button
                        size="lg"
                        title="Join as a Founder"
                        onPress={() => navigation.navigate("Signup", { role: "founder" })}
                    />
                    <Button size="lg" variant="quiet" title="Join as a Builder" onPress={() => navigation.navigate("Signup", { role: "builder" })} />
                </View>
                <T style={{ marginTop: 16, fontSize: 14, color: "#cccccc" }}>
                    Building and helping others build? Pick both. Already a member?{" "}
                    <T
                        style={{ fontSize: 14, color: colors.ink, textDecorationLine: "underline" }}
                        onPress={() => navigation.navigate("Login")}
                        accessibilityRole="link"
                    >
                        Log in
                    </T>
                </T>
            </View>
            <T muted style={{ fontSize: 13 }}>© startsy, by RSPY Tech</T>
        </Screen>
    );
}
