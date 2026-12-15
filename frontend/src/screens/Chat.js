// One chat (the website's /messages/:id). Messages arrive live; tap a message to delete it (yours) or report it
// (others'). Groups have an info panel: members, rename / add / remove (owner), leave (anyone).
// Same as website/src/pages/app/Chat.jsx.
import React, { useCallback, useEffect, useState } from "react";
import { AppState, FlatList, Pressable, ScrollView, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { api } from "../lib/api";
import { useAuth } from "../lib/auth";
import { useLive } from "../lib/live";
import { setOpenChat } from "../lib/push";
import * as haptics from "../lib/haptics";
import { useFocusEffect } from "@react-navigation/native";
import { roleLabel } from "../lib/format";
import { colors, type } from "../lib/theme";
import ContactPicker, { GroupIcon } from "../components/ContactPicker";
import TopBar from "../components/TopBar";
import { Flag, Info, Send, Trash2 } from "../components/icons";
import { confirm, notice, useAsk } from "../components/sheets";
import { Avatar, Button, Chip, Empty, ErrorState, Field, FormError, Loading, Screen, T, useKeyboardSpace } from "../components/ui";

const clock = (d) => new Date(d).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });
const day = (d) => new Date(d).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });
const merge = (list, add) => {
    const byId = new Map(list.map((m) => [m.id, m]));
    for (const m of add) byId.set(m.id, m);
    return [...byId.values()].sort((a, b) => (a.id < b.id ? -1 : 1));
};

function Composer({ chatId, onSent }) {
    const insets = useSafeAreaInsets();
    const [text, setText] = useState("");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    async function send() {
        const body = text.trim();
        if (!body || busy) return;
        setBusy(true);
        setError("");
        try {
            const { message } = await api(`/chats/${chatId}/messages`, { method: "POST", body: { body } });
            haptics.press();
            setText("");
            onSent(message);
        } catch (err) {
            setError(err.message);
        } finally {
            setBusy(false);
        }
    }
    return (
        <View style={{ borderTopWidth: 1, borderTopColor: colors.line, paddingHorizontal: 12, paddingTop: 10, paddingBottom: 10 + insets.bottom, backgroundColor: colors.night }}>
            {!!error && <T style={[type.small, { color: colors.alert, marginBottom: 8 }]} accessibilityRole="alert">{error}</T>}
            <View style={{ flexDirection: "row", alignItems: "flex-end", gap: 8 }}>
                <TextInput
                    accessibilityLabel="Message"
                    multiline
                    maxLength={2000}
                    value={text}
                    onChangeText={setText}
                    placeholder="Write a message"
                    placeholderTextColor={colors.placeholder}
                    selectionColor={colors.go}
                    cursorColor={colors.go}
                    style={{ flex: 1, maxHeight: 128, minHeight: 44, borderRadius: 8, borderWidth: 1, borderColor: colors.lineStrong, backgroundColor: colors.night, paddingHorizontal: 12, paddingVertical: 10, color: colors.ink, fontSize: 15 }}
                />
                <Button icon={Send} accessibilityLabel="Send" busy={busy} disabled={!text.trim()} onPress={send} style={{ width: 44, paddingHorizontal: 0 }} />
            </View>
        </View>
    );
}

function Bubble({ m, prev, group, selected, onSelect, onRemove, onReport }) {
    const newDay = !prev || day(prev.createdAt) !== day(m.createdAt);
    const dayLine = newDay ? <T muted style={{ fontSize: 12, textAlign: "center", paddingVertical: 8 }}>{day(m.createdAt)}</T> : null;
    if (m.kind === "system")
        return (
            <View>
                {dayLine}
                <T muted style={{ fontSize: 12, textAlign: "center", paddingHorizontal: 24, paddingVertical: 4 }}>{m.body}</T>
            </View>
        );
    const showName = group && !m.isMine && (prev?.sender?.id !== m.sender?.id || prev?.kind === "system" || newDay);
    const gone = m.status !== "visible";
    const open = selected === m.id && !gone;
    return (
        <View style={{ marginTop: 6 }}>
            {dayLine}
            <View style={{ alignItems: m.isMine ? "flex-end" : "flex-start" }}>
                {showName && <T muted style={{ fontSize: 12, marginLeft: 12, marginBottom: 2 }}>{m.sender?.name || m.sender?.username || "Former member"}</T>}
                <Pressable
                    onPress={() => !gone && onSelect(open ? null : m.id)}
                    accessibilityRole="button"
                    accessibilityState={{ expanded: open }}
                    style={{
                        maxWidth: "80%",
                        borderRadius: 16,
                        borderBottomRightRadius: m.isMine ? 6 : 16,
                        borderBottomLeftRadius: m.isMine ? 16 : 6,
                        paddingHorizontal: 14,
                        paddingVertical: 8,
                        backgroundColor: gone ? "transparent" : m.isMine ? colors.go : colors.raised,
                        borderWidth: gone ? 1 : 0,
                        borderColor: colors.line,
                    }}
                >
                    <T style={{ color: gone ? colors.muted : m.isMine ? colors.onGo : colors.ink, fontStyle: gone ? "italic" : "normal" }}>
                        {m.status === "deleted" ? "Message deleted" : m.status === "removed" ? "Removed by startsy" : m.body}
                    </T>
                    <T style={{ fontSize: 11, lineHeight: 14, marginTop: 2, textAlign: "right", color: m.isMine && !gone ? "rgba(10,10,10,0.7)" : colors.muted }}>{clock(m.createdAt)}</T>
                </Pressable>
                {open && (
                    <View style={{ marginTop: 4, flexDirection: "row", gap: 4 }}>
                        {m.isMine ? <Chip icon={Trash2} label="Delete message" onPress={() => onRemove(m)} /> : <Chip icon={Flag} label="Report message" onPress={() => onReport(m)} />}
                    </View>
                )}
            </View>
        </View>
    );
}

// Group info: members, and what you may change.
function GroupPanel({ chat, me, onClose, onChange, navigation }) {
    const insets = useSafeAreaInsets();
    const [name, setName] = useState(chat.name);
    const [adding, setAdding] = useState(false);
    const [picked, setPicked] = useState([]);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const run = async (fn) => {
        setBusy(true);
        setError("");
        try {
            await fn();
        } catch (e) {
            setError(e.message);
        } finally {
            setBusy(false);
        }
    };
    const rename = () => run(async () => onChange({ ...(await api(`/chats/${chat.id}`, { method: "PATCH", body: { name: name.trim() } })).chat, canSend: true }));
    const add = () =>
        run(async () => {
            onChange({ ...(await api(`/chats/${chat.id}/members`, { method: "POST", body: { usernames: picked } })).chat, canSend: true });
            setAdding(false);
            setPicked([]);
        });
    const removeMember = async (u) => {
        if (!(await confirm(`Remove ${u.name || u.username} from the group?`, "", "Remove"))) return;
        run(async () => {
            await api(`/chats/${chat.id}/members/${u.username}`, { method: "DELETE" });
            onChange({ ...chat, members: chat.members.filter((x) => x.id !== u.id) });
        });
    };
    const leave = async () => {
        if (!(await confirm("Leave this group?", "You will stop seeing its messages.", "Leave"))) return;
        run(async () => {
            await api(`/chats/${chat.id}/members/${me.username}`, { method: "DELETE" });
            navigation.goBack();
        });
    };

    if (adding)
        return (
            <Screen header={<TopBar back title="Add people" onBack={() => setAdding(false)} />}>
                <ScrollView keyboardShouldPersistTaps="handled">
                    {!!error && <View style={{ paddingHorizontal: 16, paddingTop: 12 }}><FormError>{error}</FormError></View>}
                    <ContactPicker multiple selected={picked} onToggle={(u) => setPicked((p) => (p.includes(u) ? p.filter((x) => x !== u) : [...p, u]))} exclude={chat.members.map((m) => m.username)} />
                </ScrollView>
                <View style={{ borderTopWidth: 1, borderTopColor: colors.line, paddingHorizontal: 16, paddingTop: 12, paddingBottom: insets.bottom + 12 }}>
                    <Button title={`Add ${picked.length || ""} to the group`} disabled={busy || !picked.length} onPress={add} />
                </View>
            </Screen>
        );

    return (
        <Screen scroll header={<TopBar back title="Group info" onBack={onClose} />}>
            <View style={{ gap: 16, paddingHorizontal: 16, paddingVertical: 16 }}>
                <FormError>{error}</FormError>
                {chat.isOwner ? (
                    <View style={{ flexDirection: "row", alignItems: "flex-end", gap: 8 }}>
                        <Field label="Group name" style={{ flex: 1 }} value={name} maxLength={60} onChangeText={setName} />
                        <Button variant="quiet" title="Rename" disabled={busy || !name.trim() || name.trim() === chat.name} onPress={rename} />
                    </View>
                ) : (
                    <T display style={{ fontSize: 20 }}>{chat.name}</T>
                )}
            </View>
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16, paddingBottom: 8 }}>
                <T style={type.label}>{chat.members.length} members</T>
                {chat.isOwner && !chat.startupId && <Chip label="Add people" onPress={() => setAdding(true)} />}
            </View>
            {chat.members.map((u) => (
                <View key={u.id} style={{ flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 16, paddingVertical: 10 }}>
                    <Avatar user={u} size={40} />
                    <Pressable style={{ flex: 1, minWidth: 0 }} onPress={() => navigation.push("Profile", { username: u.username })} accessibilityRole="link">
                        <T numberOfLines={1}>{u.name || u.username}{u.id === me.id ? " (you)" : ""}</T>
                        <T muted style={type.small} numberOfLines={1}>
                            {u.id === chat.ownerId ? "Owner" : `@${u.username}`}
                            {roleLabel(u.roles) ? ` · ${roleLabel(u.roles)}` : ""}
                        </T>
                    </Pressable>
                    {chat.isOwner && !chat.startupId && u.id !== me.id && <Chip label="Remove" onPress={() => !busy && removeMember(u)} />}
                </View>
            ))}
            <View style={{ paddingHorizontal: 16, paddingVertical: 24 }}>
                {/* An HQ's team chat follows the team: people join and leave it through HQ. */}
                {chat.startupId ? (
                    <Button variant="quiet" title="This is your team chat. Manage the team in HQ" onPress={() => navigation.push("Hq", { id: chat.startupId, tab: "team" })} />
                ) : (
                    <Button variant="danger" title="Leave group" disabled={busy} onPress={leave} />
                )}
            </View>
        </Screen>
    );
}

export default function Chat({ route, navigation }) {
    const { id } = route.params;
    const { user: me } = useAuth();
    const ask = useAsk();
    const insets = useSafeAreaInsets();
    const keyboard = useKeyboardSpace(insets.bottom); // the message box already keeps room for the navigation bar
    const [chat, setChat] = useState(null);
    const [messages, setMessages] = useState([]);
    const [hasMore, setHasMore] = useState(false);
    const [error, setError] = useState(null);
    const [panel, setPanel] = useState(false);
    const [selected, setSelected] = useState(null);

    // While this chat is on screen, its messages don't pop up as phone notifications.
    useFocusEffect(
        useCallback(() => {
            setOpenChat(id);
            return () => setOpenChat(null);
        }, [id]),
    );

    const markRead = useCallback(() => {
        if (AppState.currentState === "active") api(`/chats/${id}/read`, { method: "POST" }).catch(() => {});
    }, [id]);

    const load = useCallback(async () => {
        setError(null);
        try {
            const [c, m] = await Promise.all([api(`/chats/${id}`), api(`/chats/${id}/messages`)]);
            setChat(c.chat);
            setMessages(m.messages);
            setHasMore(m.hasMore);
            markRead();
        } catch (e) {
            setError(e);
        }
    }, [id, markRead]);
    useEffect(() => {
        setChat(null);
        setMessages([]);
        setPanel(false);
        load();
    }, [load]);

    // Fetch whatever arrived while the live connection was down.
    const catchUp = useCallback(async () => {
        const last = messages.at(-1);
        if (!last) return load();
        try {
            const [m, c] = await Promise.all([api(`/chats/${id}/messages?after=${last.id}`), api(`/chats/${id}`)]);
            setMessages((list) => merge(list, m.messages));
            setChat(c.chat);
        } catch (e) {
            if (e.status === 404) navigation.goBack();
        }
    }, [id, messages, load, navigation]);

    useLive("message", (d) => {
        if (d.chatId === id) {
            setMessages((list) => merge(list, [d.message]));
            markRead();
        }
    });
    useLive("message:update", (d) => {
        if (d.chatId === id) setMessages((list) => merge(list, [d.message]));
    });
    useLive("chat", (d) => {
        if (d.chat.id === id) setChat((c) => ({ ...d.chat, canSend: c?.canSend ?? true }));
    });
    useLive("chat:removed", (d) => {
        if (d.chatId === id) navigation.goBack();
    });
    useLive("resync", catchUp);

    async function older() {
        const m = await api(`/chats/${id}/messages?before=${messages[0].id}`);
        setMessages((list) => merge(list, m.messages));
        setHasMore(m.hasMore);
    }
    async function remove(m) {
        if (!(await confirm("Delete this message for everyone?", "", "Delete"))) return;
        try {
            await api(`/messages/${m.id}`, { method: "DELETE" });
            setMessages((list) => merge(list, [{ ...m, status: "deleted", body: "" }]));
        } catch (e) {
            notice("That did not work", e.message);
        }
        setSelected(null);
    }
    async function report(m) {
        const reason = await ask("Why are you reporting this message?", "Optional", "Report");
        if (reason === null) return;
        try {
            await api("/reports", { method: "POST", body: { targetType: "message", targetId: m.id, reason } });
            notice("Reported", "Thanks. The startsy team will look at it.");
        } catch (e) {
            notice("That did not work", e.message);
        }
        setSelected(null);
    }

    if (error)
        return (
            <Screen header={<TopBar back title="Chat" />}>
                {error.status === 404 ? <Empty title="Chat not found">You may have left this group, or been removed from it.</Empty> : <ErrorState error={error} onRetry={load} />}
            </Screen>
        );
    if (!chat) return <Screen header={<TopBar back title="Chat" />}><Loading /></Screen>;
    if (panel) return <GroupPanel chat={chat} me={me} navigation={navigation} onClose={() => setPanel(false)} onChange={setChat} />;

    const group = chat.type === "group";
    const reversed = [...messages].reverse(); // the list is drawn bottom-up, newest at the bottom
    const header = (
        <TopBar
            back
            left={group ? <GroupIcon size={36} /> : <Avatar user={chat.other} size={36} />}
            title={chat.name}
            sub={group ? `${chat.members.length} members` : chat.other ? `@${chat.other.username}` : ""}
            right={
                group ? (
                    <Pressable onPress={() => setPanel(true)} accessibilityRole="button" accessibilityLabel="Group info" style={{ width: 44, height: 44, alignItems: "center", justifyContent: "center" }}>
                        <Info size={20} color={colors.muted} />
                    </Pressable>
                ) : chat.other ? (
                    <Pressable onPress={() => navigation.push("Profile", { username: chat.other.username })} accessibilityRole="link" accessibilityLabel="Profile" style={{ width: 8, height: 44 }} />
                ) : null
            }
        />
    );
    return (
        <Screen header={header}>
            <View style={{ flex: 1, paddingBottom: keyboard }}>
                <FlatList
                    inverted
                    data={reversed}
                    keyExtractor={(m) => m.id}
                    contentContainerStyle={{ paddingHorizontal: 12, paddingVertical: 16 }}
                    keyboardShouldPersistTaps="handled"
                    renderItem={({ item: m, index }) => (
                        <Bubble m={m} prev={reversed[index + 1]} group={group} selected={selected} onSelect={setSelected} onRemove={remove} onReport={report} />
                    )}
                    ListFooterComponent={hasMore ? <View style={{ alignItems: "center", marginBottom: 12 }}><Chip label="Load earlier messages" onPress={older} /></View> : null}
                    ListEmptyComponent={<T muted style={{ textAlign: "center", paddingVertical: 40, transform: [{ scaleY: -1 }] }}>Say hello. Messages here are only seen by the people in this chat.</T>}
                />
                {chat.canSend ? (
                    <Composer chatId={id} onSent={(m) => setMessages((list) => merge(list, [m]))} />
                ) : (
                    <T muted style={[type.small, { borderTopWidth: 1, borderTopColor: colors.line, paddingHorizontal: 16, paddingVertical: 16, textAlign: "center" }]}>
                        You can message each other once you both follow each other
                        {chat.other ? (
                            <T style={[type.small, { color: colors.go }]} onPress={() => navigation.push("Profile", { username: chat.other.username })}> (see profile)</T>
                        ) : null}
                        .
                    </T>
                )}
            </View>
        </Screen>
    );
}
