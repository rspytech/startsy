// Your chats, newest first, kept current by live updates (the website's /messages). "New message" picks someone
// you follow each other with; "New group" opens the new-group screen. Same as website/src/pages/app/Messages.jsx.
import React, { useState } from "react";
import { FlatList, Pressable, ScrollView, View } from "react-native";
import { api } from "../lib/api";
import { useLive } from "../lib/live";
import { timeAgo } from "../lib/format";
import { colors, type } from "../lib/theme";
import ContactPicker, { GroupIcon } from "../components/ContactPicker";
import TopBar from "../components/TopBar";
import { PenSquare, Users } from "../components/icons";
import { Avatar, Button, Empty, ErrorState, FormError, Loading, Screen, T, useLoad } from "../components/ui";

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

    const head = (
        <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 12, borderBottomWidth: 1, borderBottomColor: colors.line, paddingHorizontal: 16, paddingVertical: 16 }}>
            <T display style={{ fontSize: 24, lineHeight: 30 }} accessibilityRole="header">Messages</T>
            <View style={{ flexDirection: "row", gap: 8 }}>
                <Button variant="quiet" icon={Users} title="New group" onPress={() => navigation.push("NewGroup")} style={{ minHeight: 40, paddingHorizontal: 16 }} />
                <Button icon={PenSquare} title="New message" onPress={() => setPicking(true)} style={{ minHeight: 40, paddingHorizontal: 16 }} />
            </View>
        </View>
    );
    let body;
    if (loading) body = <Loading />;
    else if (error) body = <ErrorState error={error} onRetry={retry} />;
    else if (!data.chats.length) body = <Empty title="No chats yet">Follow people you want to talk to. Once they follow you back, you can message them or start a group.</Empty>;
    return (
        <Screen header={<TopBar />}>
            {head}
            {body || (
                <FlatList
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
