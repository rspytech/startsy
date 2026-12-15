// Your chats, newest first, kept current by live updates (the website's /messages). "New message" picks someone
// you follow each other with; "New group" opens the new-group screen. Same as website/src/pages/app/Messages.jsx.
import React, { useRef, useState } from "react";
import { useScrollToTop } from "@react-navigation/native";
import { FlatList, Pressable, RefreshControl, ScrollView, View } from "react-native";
import { api } from "../lib/api";
import { useLive } from "../lib/live";
import { timeAgo } from "../lib/format";
import { colors, type } from "../lib/theme";
import ContactPicker, { GroupIcon } from "../components/ContactPicker";
import TopBar from "../components/TopBar";
import { PenSquare, Users } from "../components/icons";
import { Avatar, Empty, ErrorState, FormError, Screen, Skeleton, T, useLoad } from "../components/ui";

// The line under a chat's name. One-to-one chats only say "You:" (the row already names the other person).
function preview(m, group) {
    if (!m) return "No messages yet";
    if (m.kind === "system") return m.body;
    const who = m.senderName && (group || m.isMine) ? `${m.senderName}: ` : "";
    return `${who}${m.kind === "deleted" ? "Message deleted" : m.body}`;
}

export default function Messages({ navigation }) {
    const { data, error, loading, retry, set } = useLoad(() => api("/chats"), []);
    const [picking, setPicking] = useState(false);
    const [busy, setBusy] = useState(false);
    const [startError, setStartError] = useState("");
    // Any change to any of your chats: load the list again (quietly, keeping what is on screen).
    useLive(["message", "message:update", "chat", "chat:removed", "read", "resync"], () =>
        api("/chats")
            .then(set)
            .catch(() => {}),
    );

    const [refreshing, setRefreshing] = useState(false);
    const listRef = useRef(null);
    useScrollToTop(listRef);

    async function start(u) {
        setBusy(true);
        setStartError("");
        try {
            const { chat } = await api("/chats/direct", { method: "POST", body: { username: u.username } });
            setPicking(false);
            navigation.push("Chat", { id: chat.id });
        } catch (e) {
            setStartError(e.message);
        } finally {
            setBusy(false);
        }
    }

    if (picking)
        return (
            <Screen header={<TopBar back title="New message" onBack={() => setPicking(false)} />}>
                <ScrollView keyboardShouldPersistTaps="handled">
                    {!!startError && <View style={{ paddingHorizontal: 16, paddingTop: 12 }}><FormError>{startError}</FormError></View>}
                    <ContactPicker onPick={start} busy={busy} />
                </ScrollView>
            </Screen>
        );

    const action = (Icon, label, onPress, primary) => (
        <Pressable
            onPress={onPress}
            accessibilityRole="button"
            accessibilityLabel={label}
            style={({ pressed }) => ({
                width: 40,
                height: 40,
                borderRadius: 20,
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: primary ? (pressed ? colors.goPressed : colors.go) : pressed ? colors.surface : "transparent",
            })}
        >
            <Icon size={19} color={primary ? colors.onGo : colors.ink} />
        </Pressable>
    );
    const right = (
        <View style={{ flexDirection: "row", gap: 8 }}>
            {action(Users, "New group", () => navigation.push("NewGroup"))}
            {action(PenSquare, "New message", () => setPicking(true), true)}
        </View>
    );
    const refresh = () => {
        setRefreshing(true);
        api("/chats")
            .then(set)
            .catch(() => {})
            .finally(() => setRefreshing(false));
    };
    let body;
    if (loading) body = <Skeleton count={4} lines={0} />;
    else if (error) body = <ErrorState error={error} onRetry={retry} />;
    else if (!data.chats.length) body = <Empty title="No chats yet">Follow people you want to talk to. Once they follow you back, you can message them or start a group.</Empty>;
    return (
        <Screen header={<TopBar title="Messages" right={right} />}>
            {body || (
                <FlatList
                    ref={listRef}
                    refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.go} colors={[colors.go]} progressBackgroundColor={colors.raised} />}
                    data={data.chats}
                    keyExtractor={(c) => c.id}
                    renderItem={({ item: c }) => (
                        <Pressable
                            onPress={() => navigation.push("Chat", { id: c.id })}
                            style={({ pressed }) => ({
                                flexDirection: "row",
                                alignItems: "center",
                                gap: 12,
                                borderBottomWidth: 1,
                                borderBottomColor: colors.line,
                                paddingHorizontal: 16,
                                paddingVertical: 14,
                                backgroundColor: pressed || c.unread ? colors.surface : "transparent",
                            })}
                            accessibilityLabel={`${c.name}${c.unread ? ", unread" : ""}`}
                        >
                            {c.type === "group" ? <GroupIcon /> : <Avatar user={c.other} size={44} />}
                            <View style={{ flex: 1, minWidth: 0 }}>
                                <View style={{ flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", gap: 12 }}>
                                    <T style={{ flexShrink: 1, fontWeight: c.unread ? "500" : "400" }} numberOfLines={1}>{c.name}</T>
                                    <T muted style={{ fontSize: 12 }}>{timeAgo(c.lastMessageAt)}</T>
                                </View>
                                <T style={[type.small, { color: c.unread ? colors.soft : colors.muted }]} numberOfLines={1}>{preview(c.lastMessage, c.type === "group")}</T>
                            </View>
                            {c.unread && <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: colors.go }} />}
                        </Pressable>
                    )}
                />
            )}
        </Screen>
    );
}
