// Who follows someone, and whom they follow (the website's /u/:username/followers and /following).
import React, { useCallback, useEffect, useState } from "react";
import { FlatList, Pressable, View } from "react-native";
import { api } from "../lib/api";
import RoleTag, { roleParts } from "../components/RoleTag";
import { colors, type } from "../lib/theme";
import TopBar from "../components/TopBar";
import { Avatar, Button, Chip, Empty, ErrorState, Loading, Screen, T } from "../components/ui";

export default function People({ route, navigation }) {
    const { username, list } = route.params;
    const [state, setState] = useState({ users: [], cursor: null, loading: true, error: null });
    const load = useCallback(
        async (cursor) => {
            setState((s) => ({ ...s, loading: true, error: null }));
            try {
                const d = await api(`/users/${encodeURIComponent(username)}/${list}${cursor ? `?cursor=${cursor}` : ""}`);
                setState((s) => ({ users: cursor ? [...s.users, ...d.users] : d.users, cursor: d.nextCursor, loading: false, error: null }));
            } catch (error) {
                setState((s) => ({ ...s, loading: false, error }));
            }
        },
        [username, list],
    );
    useEffect(() => {
        load();
    }, [load]);

    const tabs = (
        <View style={{ flexDirection: "row", gap: 8, borderBottomWidth: 1, borderBottomColor: colors.line, paddingHorizontal: 16, paddingVertical: 12 }}>
            <Chip label="Followers" on={list === "followers"} onPress={() => navigation.setParams({ list: "followers" })} />
            <Chip label="Following" on={list === "following"} onPress={() => navigation.setParams({ list: "following" })} />
        </View>
    );
    let body;
    if (state.error && !state.users.length) body = <ErrorState error={state.error} onRetry={() => load()} />;
    else if (state.loading && !state.users.length) body = <Loading />;
    else if (!state.users.length) body = <Empty title="No one yet">{list === "followers" ? "No followers yet." : "Not following anyone yet."}</Empty>;
    return (
        <Screen header={<TopBar back title={`@${username}`} />}>
            {tabs}
            {body || (
                <FlatList
                    data={state.users}
                    keyExtractor={(u) => u.id}
                    renderItem={({ item: u }) => (
                        <Pressable
                            onPress={() => navigation.push("Profile", { username: u.username })}
                            style={({ pressed }) => ({ flexDirection: "row", alignItems: "center", gap: 12, borderBottomWidth: 1, borderBottomColor: colors.line, paddingHorizontal: 16, paddingVertical: 12, backgroundColor: pressed ? colors.surface : "transparent" })}
                            accessibilityRole="link"
                        >
                            <Avatar user={u} size={40} />
                            <View style={{ flex: 1, minWidth: 0 }}>
                                <T numberOfLines={1}>{u.name || u.username}</T>
                                <T muted style={type.small} numberOfLines={1}>@{u.username}{roleParts(u).length ? " · " : ""}<RoleTag user={u} /></T>
                            </View>
                        </Pressable>
                    )}
                    ListFooterComponent={state.cursor ? <View style={{ paddingVertical: 16, alignItems: "center" }}><Button variant="quiet" title="Show more" disabled={state.loading} onPress={() => load(state.cursor)} /></View> : null}
                />
            )}
        </Screen>
    );
}
