// One action item: the brief, who has it, its status, "Submit your work" (text + links with preview cards +
// image/PDF uploads, draft kept on this phone), the hand-ins so far, and the founder's Ship it / Request changes.
// Same as website/src/pages/app/hq/HqItem.jsx.
import React, { useEffect, useRef, useState } from "react";
import { TextInput, View } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as DocumentPicker from "expo-document-picker";
import { api } from "../../lib/api";
import * as haptics from "../../lib/haptics";
import { useLive } from "../../lib/live";
import { Markdown } from "../../lib/markdown";
import { timeAgo } from "../../lib/format";
import { colors, type } from "../../lib/theme";
import TopBar from "../../components/TopBar";
import { Bold, Code, Link2, List, Paperclip, PartyPopper, X } from "../../components/icons";
import { confirm } from "../../components/sheets";
import { Avatar, Button, ErrorState, Field, FormError, Loading, Screen, T, useLoad } from "../../components/ui";
import { Pressable } from "react-native";
import { AttachmentCard, StatusPill, dueLabel } from "./parts";

const MAX = 5000;

function Review({ hqId, itemId, onDone }) {
    const [changes, setChanges] = useState(null);
    const [err, setErr] = useState("");
    const [busy, setBusy] = useState(false);
    const send = async (action) => {
        setErr("");
        setBusy(true);
        try {
            await api(`/hq/${hqId}/items/${itemId}/review`, { method: "POST", body: { action, comment: changes || "" } });
            if (action === "ship") haptics.success();
            onDone(action === "ship");
        } catch (x) {
            setErr(x.message);
        } finally {
            setBusy(false);
        }
    };
    return (
        <View style={{ borderBottomWidth: 1, borderBottomColor: colors.line, backgroundColor: colors.surface, padding: 16 }} accessibilityLabel="Review">
            <T display style={{ fontSize: 18 }}>Waiting for your review</T>
            {changes === null ? (
                <View style={{ marginTop: 12, flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                    <Button title="Ship it" busy={busy} onPress={() => send("ship")} />
                    <Button variant="quiet" title="Request changes" onPress={() => setChanges("")} />
                </View>
            ) : (
                <View style={{ marginTop: 12, gap: 12 }}>
                    <Field label="What needs to change?" multiline maxLength={1000} value={changes} onChangeText={setChanges} autoFocus />
                    <View style={{ flexDirection: "row", gap: 8 }}>
                        <Button title="Send" busy={busy} disabled={!changes.trim()} onPress={() => send("changes")} />
                        <Button variant="quiet" title="Cancel" onPress={() => setChanges(null)} />
                    </View>
                </View>
            )}
            <View style={{ marginTop: err ? 12 : 0 }}><FormError>{err}</FormError></View>
        </View>
    );
}

function Submit({ hqId, itemId, onDone }) {
    const key = `startsy.hq.draft.${itemId}`;
    const [body, setBody] = useState("");
    const [sel, setSel] = useState({ start: 0, end: 0 });
    const [url, setUrl] = useState("");
    const [atts, setAtts] = useState([]); // { provider, url, preview, kind? } — kind marks an upload
    const [err, setErr] = useState("");
    const [busy, setBusy] = useState("");
    const box = useRef(null);
    const loaded = useRef(false);
    useEffect(() => {
        AsyncStorage.getItem(key)
            .then((v) => v && setBody((b) => b || v))
            .catch(() => {})
            .finally(() => (loaded.current = true));
    }, [key]);
    useEffect(() => {
        if (!loaded.current) return;
        (body ? AsyncStorage.setItem(key, body) : AsyncStorage.removeItem(key)).catch(() => {});
    }, [key, body]);

    // Wrap the selected text (or a placeholder) with markdown.
    const wrap = (before, after = before, placeholder = "text") => {
        const { start: s, end: e } = sel;
        const picked = body.slice(s, e) || placeholder;
        const next = body.slice(0, s) + before + picked + after + body.slice(e);
        if (next.length > MAX) return;
        setBody(next);
        box.current?.focus();
    };
    const list = () => {
        const start = body.lastIndexOf("\n", sel.start - 1) + 1;
        setBody(body.slice(0, start) + "- " + body.slice(start));
        box.current?.focus();
    };
    const addLink = async () => {
        const u = url.trim();
        if (!u) return;
        setErr("");
        setBusy("link");
        try {
            const p = await api("/hq/link-preview", { method: "POST", body: { url: /^https?:\/\//i.test(u) ? u : `https://${u}` } });
            setAtts((a) => [...a, p]);
            setUrl("");
        } catch (x) {
            setErr(x.message);
        } finally {
            setBusy("");
        }
    };
    const upload = async () => {
        const res = await DocumentPicker.getDocumentAsync({ type: ["image/*", "application/pdf"], copyToCacheDirectory: true }).catch(() => null);
        const f = res && !res.canceled && res.assets?.[0];
        if (!f) return;
        if (f.size > 10 * 1024 * 1024) return setErr("Choose an image or a PDF under 10 MB.");
        setErr("");
        setBusy("file");
        const form = new FormData();
        form.append("file", { uri: f.uri, name: f.name || "file", type: f.mimeType || "application/octet-stream" });
        try {
            const p = await api(`/hq/${hqId}/upload`, { method: "POST", form });
            setAtts((a) => [...a, { ...p, kind: p.preview.meta === "PDF" ? "pdf" : "image" }]);
        } catch (x) {
            setErr(x.message);
        } finally {
            setBusy("");
        }
    };
    const submit = async () => {
        setErr("");
        setBusy("send");
        try {
            await api(`/hq/${hqId}/items/${itemId}/submit`, {
                method: "POST",
                body: {
                    body,
                    links: atts.filter((a) => !a.kind).map((a) => a.url),
                    files: atts.filter((a) => a.kind).map((a) => ({ url: a.url, title: a.preview.title, kind: a.kind })),
                },
            });
            AsyncStorage.removeItem(key).catch(() => {});
            haptics.success();
            setBody("");
            setAtts([]);
            onDone();
        } catch (x) {
            setErr(x.message);
        } finally {
            setBusy("");
        }
    };
    const tools = [
        [Bold, "Bold", () => wrap("**")],
        [List, "List", list],
        [Link2, "Link", () => wrap("[", "](https://)", "link text")],
        [Code, "Code", () => wrap("`")],
    ];
    const linkCount = atts.filter((a) => !a.kind).length;
    const fileCount = atts.length - linkCount;
    return (
        <View style={{ borderBottomWidth: 1, borderBottomColor: colors.line, padding: 16 }}>
            <T display style={{ fontSize: 18 }} accessibilityRole="header">Submit your work</T>
            <View style={{ marginTop: 12, borderRadius: 12, borderWidth: 1, borderColor: colors.lineStrong, overflow: "hidden" }}>
                <View style={{ flexDirection: "row", gap: 4, borderBottomWidth: 1, borderBottomColor: colors.line, paddingHorizontal: 6, paddingVertical: 4 }} accessibilityRole="toolbar" accessibilityLabel="Formatting">
                    {tools.map(([Icon, label, fn]) => (
                        <Pressable key={label} onPress={fn} accessibilityRole="button" accessibilityLabel={label} style={{ width: 36, height: 36, alignItems: "center", justifyContent: "center", borderRadius: 8 }}>
                            <Icon size={17} color={colors.soft} />
                        </Pressable>
                    ))}
                </View>
                <TextInput
                    ref={box}
                    accessibilityLabel="What did you do?"
                    placeholder="What did you do? Anything the founder should check?"
                    placeholderTextColor={colors.muted}
                    selectionColor={colors.go}
                    multiline
                    maxLength={MAX}
                    value={body}
                    onChangeText={setBody}
                    onSelectionChange={(e) => setSel(e.nativeEvent.selection)}
                    style={{ minHeight: 120, textAlignVertical: "top", paddingHorizontal: 12, paddingVertical: 10, color: colors.ink, fontSize: 15 }}
                />
                <T muted style={{ fontSize: 12, textAlign: "right", paddingHorizontal: 12, paddingBottom: 8 }}>
                    {body.length > MAX - 500 ? `${MAX - body.length} characters left` : body ? "Draft saved on this phone" : ""}
                </T>
            </View>
            {atts.length > 0 && (
                <View style={{ marginTop: 12, gap: 8 }}>
                    {atts.map((a, i) => (
                        <View key={i}>
                            <AttachmentCard a={a} />
                            <Pressable
                                onPress={() => setAtts(atts.filter((_, j) => j !== i))}
                                accessibilityLabel={`Remove ${a.preview?.title || a.url}`}
                                hitSlop={8}
                                style={{ position: "absolute", right: -8, top: -8, width: 28, height: 28, borderRadius: 14, borderWidth: 1, borderColor: colors.lineStrong, backgroundColor: colors.night, alignItems: "center", justifyContent: "center" }}
                            >
                                <X size={14} color={colors.soft} />
                            </Pressable>
                        </View>
                    ))}
                </View>
            )}
            <View style={{ marginTop: 12, gap: 8 }}>
                <Field
                    accessibilityLabel="Paste a link"
                    keyboardType="url"
                    autoCapitalize="none"
                    placeholder="Paste a GitHub, Figma, Canva or any link"
                    value={url}
                    onChangeText={setUrl}
                    onSubmitEditing={addLink}
                    editable={linkCount < 10}
                />
                <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                    <Button variant="quiet" title={busy === "link" ? "Checking…" : "Add link"} disabled={busy === "link" || !url.trim() || linkCount >= 10} onPress={addLink} />
                    <Button variant="quiet" icon={Paperclip} title={busy === "file" ? "Uploading…" : "Image or PDF"} disabled={busy === "file" || fileCount >= 5} onPress={upload} />
                </View>
            </View>
            <View style={{ marginTop: err ? 12 : 0 }}><FormError>{err}</FormError></View>
            <Button style={{ marginTop: 12, alignSelf: "flex-start" }} title={busy === "send" ? "Sending…" : "Hand in for review"} disabled={!!busy || (!body.trim() && !atts.length)} onPress={submit} />
        </View>
    );
}

export default function HqItem({ route, navigation }) {
    const { id, itemId } = route.params;
    const { data, error, loading, retry } = useLoad(() => Promise.all([api(`/hq/${id}`), api(`/hq/${id}/items/${itemId}`)]), [id, itemId]);
    const [err, setErr] = useState("");
    const [shipped, setShipped] = useState(false);
    useLive("hq:removed", (d) => {
        if (d.hqId === id) navigation.goBack();
    });
    if (loading && !data) return <Screen header={<TopBar back title="Action item" />}><Loading /></Screen>;
    if (error) return <Screen header={<TopBar back title="Action item" />}><ErrorState error={error} onRetry={retry} /></Screen>;
    const [{ hq, me }, { item, submissions }] = data;
    const canWork = item.isMine || me.canManage;
    const act = async (fn) => {
        setErr("");
        try {
            await fn();
            retry();
        } catch (x) {
            setErr(x.message);
        }
    };
    const setStatus = (status) => act(() => api(`/hq/${id}/items/${itemId}`, { method: "PATCH", body: { status } }));
    const remove = async () => {
        if (!(await confirm(`Delete "${item.title}"?`, "Everything handed in for it goes too.", "Delete"))) return;
        try {
            await api(`/hq/${id}/items/${itemId}`, { method: "DELETE" });
            navigation.goBack();
        } catch (x) {
            setErr(x.message);
        }
    };
    const due = dueLabel(item);
    return (
        <Screen scroll header={<TopBar back title={hq.name} />}>
            <View style={{ borderBottomWidth: 1, borderBottomColor: colors.line, padding: 16 }}>
                <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 12 }}>
                    <T display style={{ flex: 1, fontSize: 24, lineHeight: 30 }} accessibilityRole="header">{item.title}</T>
                    <View style={{ marginTop: 3 }}><StatusPill status={item.status} /></View>
                </View>
                <T muted style={[type.small, { marginTop: 8 }]}>
                    {item.assignees.map((a) => a.name || a.username).join(", ") || "Unassigned"}
                    {!!due && <T style={[type.small, { color: due.startsWith("Overdue") ? colors.alert : colors.muted }]}> · {due}</T>}
                    {item.priority === "high" && <T style={[type.small, { color: colors.alert }]}> · High priority</T>}
                    {" · "}Week {item.week}
                </T>
                {!!item.brief && <Markdown text={item.brief} style={{ marginTop: 12 }} />}
                <View style={{ marginTop: 16, flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                    {canWork && item.status === "todo" && <Button variant="quiet" title="Start working" onPress={() => setStatus("doing")} />}
                    {canWork && item.status === "doing" && <Button variant="quiet" title="Back to To do" onPress={() => setStatus("todo")} />}
                    {me.canManage && <Button variant="danger" title="Delete" onPress={remove} style={{ marginLeft: "auto" }} />}
                </View>
                <View style={{ marginTop: err ? 12 : 0 }}><FormError>{err}</FormError></View>
            </View>
            {shipped && (
                <View style={{ flexDirection: "row", alignItems: "center", gap: 12, borderBottomWidth: 1, borderBottomColor: colors.line, backgroundColor: "rgba(0,222,98,0.1)", paddingHorizontal: 16, paddingVertical: 12 }} accessibilityLiveRegion="polite">
                    <PartyPopper size={22} color={colors.go} />
                    <T>Shipped. It's in the Ship Log and the team chat.</T>
                </View>
            )}
            {me.canManage && item.status === "in_review" && (
                <Review
                    hqId={id}
                    itemId={itemId}
                    onDone={(ship) => {
                        setShipped(ship);
                        retry();
                    }}
                />
            )}
            {canWork && ["todo", "doing"].includes(item.status) && <Submit hqId={id} itemId={itemId} onDone={retry} />}
            <View style={{ paddingVertical: 16 }}>
                <T display style={{ fontSize: 18, paddingHorizontal: 16 }} accessibilityRole="header">Handed in</T>
                {submissions.length ? (
                    submissions.map((s) => (
                        <View key={s.id} style={{ borderBottomWidth: 1, borderBottomColor: colors.line, padding: 16 }}>
                            <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
                                <Avatar user={s.author} size={32} />
                                <T style={[type.small, { flex: 1 }]}>
                                    <T style={[type.small, { fontWeight: "500" }]}>{s.author?.name || s.author?.username}</T> <T muted style={type.small}>{timeAgo(s.createdAt)}</T>
                                </T>
                                {s.status !== "submitted" && (
                                    <T style={{ fontSize: 12, fontWeight: "500", color: s.status === "approved" ? colors.go : "#F5B83D" }}>{s.status === "approved" ? "Shipped" : "Changes asked"}</T>
                                )}
                            </View>
                            {!!s.body && <Markdown text={s.body} style={{ marginTop: 8 }} />}
                            {s.attachments.length > 0 && <View style={{ marginTop: 12, gap: 8 }}>{s.attachments.map((a, i) => <AttachmentCard key={i} a={a} />)}</View>}
                            {!!s.reviewComment && (
                                <T style={[type.small, { marginTop: 12, borderRadius: 8, borderWidth: 1, borderColor: colors.lineStrong, paddingHorizontal: 12, paddingVertical: 8 }]}>
                                    <T muted style={type.small}>{s.reviewer?.name || "Founder"}: </T>
                                    {s.reviewComment}
                                </T>
                            )}
                        </View>
                    ))
                ) : (
                    <T muted style={[type.small, { paddingHorizontal: 16, paddingTop: 8 }]}>Nothing handed in yet.</T>
                )}
            </View>
        </Screen>
    );
}
