// The bottom tab bar, as on startsy.in on a phone: icon over label, the active tab green with a short green
// line above it, and a green dot for unread messages or notifications.
import React from "react";
import { Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors } from "../lib/theme";
import { T } from "./ui";
import * as haptics from "../lib/haptics";

export default function TabBar({ state, descriptors, navigation }) {
    const insets = useSafeAreaInsets();
    return (
        <View
            accessibilityRole="tablist"
            style={{
                flexDirection: "row",
                borderTopWidth: 1,
                borderTopColor: colors.line,
                backgroundColor: colors.night,
                paddingBottom: insets.bottom,
            }}
        >
            {state.routes.map((route, i) => {
                const { options } = descriptors[route.key];
                const active = state.index === i;
                const Icon = options.icon;
                const badge = options.badge > 0;
                const press = () => {
                    haptics.tap();
                    const e = navigation.emit({ type: "tabPress", target: route.key, canPreventDefault: true });
                    if (!active && !e.defaultPrevented) navigation.navigate(route.name);
                };
                return (
                    <Pressable
                        key={route.key}
                        onPress={press}
                        accessibilityRole="tab"
                        accessibilityState={{ selected: active }}
                        accessibilityLabel={options.title + (badge ? `, ${options.badge} unread` : "")}
                        style={{ flex: 1, minHeight: 56, alignItems: "center", justifyContent: "center", gap: 2 }}
                    >
                        <View
                            style={{
                                position: "absolute",
                                top: 0,
                                left: "30%",
                                right: "30%",
                                height: 2,
                                borderRadius: 1,
                                backgroundColor: active ? colors.go : "transparent",
                            }}
                        />
                        <View style={{ transform: [{ translateY: active ? -2 : 0 }, { scale: active ? 1.08 : 1 }] }}>
                            <Icon size={21} strokeWidth={1.75} color={active ? colors.go : colors.muted} />
                        </View>
                        <T style={{ fontSize: 11, lineHeight: 14, color: active ? colors.go : colors.muted }} numberOfLines={1}>
                            {options.title}
                        </T>
                        {badge && (
                            <View
                                style={{
                                    position: "absolute",
                                    top: 8,
                                    right: "50%",
                                    marginRight: -18,
                                    width: 8,
                                    height: 8,
                                    borderRadius: 4,
                                    backgroundColor: colors.go,
                                }}
                            />
                        )}
                    </Pressable>
                );
            })}
        </View>
    );
}
