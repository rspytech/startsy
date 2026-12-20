// Pick people you can message (everyone you follow who follows you back), with a search box.
// multiple: tick boxes (for groups); otherwise each person is a button (for a new one-to-one chat).
// Same as website/src/components/ContactPicker.jsx.
import React, { useState } from "react";
import { Pressable, View } from "react-native";
import { Users } from "./icons";
import { api } from "../lib/api";
import RoleTag, { roleParts } from "./RoleTag";
import { colors, type } from "../lib/theme";
import { Check } from "./icons";
import { Avatar, Empty, ErrorState, Field, Loading, T, useLoad } from "./ui";

export function GroupIcon({ size = 44 }) {
    return (
        <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: colors.raised, alignItems: "center", justifyContent: "center" }}>
            <Users size={size * 0.45} strokeWidth={1.75} color={colors.soft} />
        </View>
    );
}

export function PersonRow({ u, right, onPress, disabled }) {
    return (
        <Pressable
            onPress={onPress}
            disabled={disabled}
            style={({ pressed }) => ({ flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 16, paddingVertical: 8, backgroundColor: pressed ? colors.surface : "transparent", opacity: disabled ? 0.5 : 1 })}
        >
            <Avatar user={u} size={40} />
            <View style={{ flex: 1, minWidth: 0 }}>
                <T numberOfLines={1}>{u.name || u.username}</T>
                <T muted style={type.small} numberOfLines={1}>@{u.username}{roleParts(u).length ? " · " : ""}<RoleTag user={u} /></T>
            </View>
            {right}
        </Pressable>
    );
}

export default function ContactPicker({ multiple = false, selected = [], onToggle, onPick, exclude = [], busy = false }) {
    const { data, error, loading, retry } = useLoad(() => api("/me/contacts"), []);
    const [q, setQ] = useState("");
    if (loading) return <Loading />;
    if (error) return <ErrorState error={error} onRetry={retry} />;
    const all = data.users.filter((u) => !exclude.includes(u.username));
    if (!all.length)
        return (
            <Empty title="No one to add yet">
                You can message people who follow you back. Follow members from their profiles; once they follow you too, they show up here.
            </Empty>
        );
    const needle = q.trim().toLowerCase();
    const shown = needle ? all.filter((u) => `${u.name} ${u.username}`.toLowerCase().includes(needle)) : all;
    return (
        <View>
            <View style={{ paddingHorizontal: 16, paddingVertical: 12 }}>
                <Field placeholder="Search people you follow each other with" accessibilityLabel="Search people" value={q} onChangeText={setQ} autoCapitalize="none" />
            </View>
            {shown.map((u) => {
                const on = selected.includes(u.username);
                return multiple ? (
                    <PersonRow
                        key={u.id}
                        u={u}
                        onPress={() => onToggle(u.username)}
                        right={
                            <View
                                accessibilityLabel={on ? "Picked" : "Not picked"}
                                style={{ width: 24, height: 24, borderRadius: 12, borderWidth: 1, borderColor: on ? colors.go : colors.lineStrong, backgroundColor: on ? colors.go : "transparent", alignItems: "center", justifyContent: "center" }}
                            >
                                {on && <Check size={15} color={colors.onGo} />}
                            </View>
                        }
                    />
                ) : (
                    <PersonRow key={u.id} u={u} disabled={busy} onPress={() => onPick(u)} />
                );
            })}
            {!shown.length && <T muted style={{ paddingHorizontal: 16, paddingVertical: 24, textAlign: "center" }}>No one matches "{q}".</T>}
        </View>
    );
}
