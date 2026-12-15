// One item in the Community: author (or "Anonymous"), type and topic, the text, and upvote / comment / more.
// Same as website/src/components/PostCard.jsx.
import React, { useRef, useState } from "react";
import { Animated, Image, Linking, Pressable, View } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { api } from "../lib/api";
import * as haptics from "../lib/haptics";
import { Markdown, plain } from "../lib/markdown";
import { roleLabel, timeAgo, TYPE_LABEL } from "../lib/format";
import { colors, type } from "../lib/theme";
import { ArrowBigUp, BadgeCheck, EyeOff, Flag, MessageCircle, MoreHorizontal, Pin, Trash2 } from "./icons";
import { confirm, notice, Sheet, SheetItem, useAsk } from "./sheets";
import { Avatar, T } from "./ui";
import PhotoViewer from "./PhotoViewer";

export function AuthorLine({ author, anonymous, createdAt, extra }) {
    const navigation = useNavigation();
    const open = () => author && navigation.push("Profile", { username: author.username });
    return (
        <Pressable onPress={open} disabled={!author} style={{ flexDirection: "row", alignItems: "center", gap: 12, flexShrink: 1 }} accessibilityRole={author ? "link" : undefined}>
            {author ? (
                <Avatar user={author} size={40} />
            ) : (
                <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: colors.raised, alignItems: "center", justifyContent: "center" }}>
                    <EyeOff size={17} color={colors.muted} />
                </View>
            )}
            <View style={{ flexShrink: 1 }}>
                <T style={[type.small, { fontWeight: "500" }]} numberOfLines={1}>
                    {author ? author.name || author.username : anonymous ? "Anonymous" : "Deleted account"}
                </T>
                <T muted style={[type.small, { marginTop: 1 }]} numberOfLines={1}>
                    {[author && roleLabel(author.roles), timeAgo(createdAt), extra].filter(Boolean).join(" · ")}
                </T>
            </View>
        </Pressable>
    );
}

export function UpvoteButton({ post, onChange }) {
    const [busy, setBusy] = useState(false);
    const pop = useRef(new Animated.Value(1)).current;
    const vote = async () => {
        if (busy) return;
        setBusy(true);
        haptics.press();
        const before = { voted: post.viewerVoted, upvoteCount: post.upvoteCount };
        if (!before.voted)
            Animated.sequence([
                Animated.timing(pop, { toValue: 1.35, duration: 140, useNativeDriver: true }),
                Animated.spring(pop, { toValue: 1, friction: 4, useNativeDriver: true }),
            ]).start();
        onChange({ viewerVoted: !before.voted, upvoteCount: before.upvoteCount + (before.voted ? -1 : 1) }); // shown at once
        try {
            const d = await api(`/posts/${post.id}/vote`, { method: "POST" });
            onChange({ viewerVoted: d.voted, upvoteCount: d.upvoteCount });
        } catch {
            onChange({ viewerVoted: before.voted, upvoteCount: before.upvoteCount });
        } finally {
            setBusy(false);
        }
    };
    const color = post.viewerVoted ? colors.go : colors.muted;
    return (
        <Pressable
            onPress={vote}
            accessibilityRole="button"
            accessibilityState={{ selected: !!post.viewerVoted }}
            accessibilityLabel={`${post.viewerVoted ? "Remove upvote" : "Upvote"}, ${post.upvoteCount}`}
            style={{ minHeight: 40, flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 8 }}
        >
            <Animated.View style={{ transform: [{ scale: pop }] }}>
                <ArrowBigUp size={21} strokeWidth={1.75} color={color} fill={post.viewerVoted ? colors.go : "none"} />
            </Animated.View>
            <T style={[type.small, { color }]}>{post.upvoteCount}</T>
        </Pressable>
    );
}

export async function reportContent(ask, targetType, targetId) {
    const reason = await ask("What is wrong with it?", "Spam, harassment, something else", "Report");
    if (!reason) return false;
    await api("/reports", { method: "POST", body: { targetType, targetId, reason: reason.slice(0, 300) } });
    notice("Reported", "Thanks. Our team will look at it.");
    return true;
}

export function MoreMenu({ isMine, onDelete, onReport, label = "More actions" }) {
    const [open, setOpen] = useState(false);
    return (
        <>
            <Pressable onPress={() => setOpen(true)} accessibilityRole="button" accessibilityLabel={label} hitSlop={6} style={{ width: 40, height: 40, alignItems: "center", justifyContent: "center" }}>
                <MoreHorizontal size={18} color={colors.muted} />
            </Pressable>
            <Sheet open={open} onClose={() => setOpen(false)}>
                {isMine ? (
                    <SheetItem label="Delete" icon={Trash2} danger onPress={() => (setOpen(false), onDelete())} />
                ) : (
                    <SheetItem label="Report" icon={Flag} onPress={() => (setOpen(false), onReport())} />
                )}
            </Sheet>
        </>
    );
}

export default function PostCard({ post, onChange, onRemoved, full = false, topics = {} }) {
    const navigation = useNavigation();
    const ask = useAsk();
    const [flash, setFlash] = useState("");
    const [photo, setPhoto] = useState(null); // index of the photo open full screen
    const open = () => navigation.push("Post", { id: post.id });
    const remove = async () => {
        if (!(await confirm("Delete this for good?", "", "Delete"))) return;
        try {
            await api(`/posts/${post.id}`, { method: "DELETE" });
            onRemoved?.(post.id);
        } catch (e) {
            setFlash(e.message);
        }
    };
    const report = async () => {
        try {
            if (await reportContent(ask, "post", post.id)) setFlash("Reported");
        } catch (e) {
            setFlash(e.message);
        }
    };
    const label = post.type === "post" ? null : TYPE_LABEL[post.type];
    const topic = post.topic && (topics[post.topic] || post.topic);
    const text = post.type === "article" && !full ? plain(post.body).slice(0, 260) + (post.body.length > 260 ? "…" : "") : post.body;
    const many = post.images?.length > 1;

    return (
        <View style={{ borderBottomWidth: 1, borderBottomColor: colors.line, paddingHorizontal: 16, paddingVertical: 20 }}>
            {photo !== null && <PhotoViewer photos={post.images} start={photo} onClose={() => setPhoto(null)} />}
            <View style={{ flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", gap: 8 }}>
                <AuthorLine author={post.author} anonymous={post.anonymous} createdAt={post.createdAt} />
                <MoreMenu isMine={post.isMine} onDelete={remove} onReport={report} />
            </View>
            {(label || topic || post.isOfficial || post.pinned) && (
                <View style={{ marginTop: 12, flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: 8 }}>
                    {post.pinned && (
                        <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
                            <Pin size={13} color={colors.go} />
                            <T style={[type.xs, { color: colors.go }]}>Pinned</T>
                        </View>
                    )}
                    {post.isOfficial && (
                        <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
                            <BadgeCheck size={14} color={colors.go} />
                            <T style={[type.xs, { color: colors.go }]}>From startsy</T>
                        </View>
                    )}
                    {!!label && <T soft style={type.xs}>{label}</T>}
                    {!!label && !!topic && <T muted style={type.xs}>·</T>}
                    {!!topic && <T muted style={type.xs}>{topic}</T>}
                </View>
            )}
            <Pressable onPress={full ? undefined : open} disabled={full}>
                {!!post.title && (
                    <T display style={full ? { marginTop: 8, fontSize: 24, lineHeight: 31 } : { marginTop: 8, fontSize: 18, lineHeight: 24 }} accessibilityRole="header">
                        {post.title}
                    </T>
                )}
                {!!text &&
                    (full || post.type !== "article" ? (
                        <Markdown text={text} big={full && post.type === "article"} lines={full ? undefined : 8} style={{ marginTop: 8 }} />
                    ) : (
                        <T soft style={{ marginTop: 8 }}>{text}</T>
                    ))}
                {post.images?.length > 0 && (
                    <View style={{ marginTop: 12, flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                        {post.images.map((src, i) => (
                            <Pressable key={`${i}-${src}`} onPress={() => setPhoto(i)} accessibilityRole="imagebutton" accessibilityLabel="Open photo" style={{ width: many ? "48.5%" : "100%" }}>
                            <Image
                                source={{ uri: src }}
                                resizeMode={many ? "cover" : "contain"}
                                style={{
                                    width: "100%",
                                    aspectRatio: many ? 1 : 4 / 3,
                                    borderRadius: 12,
                                    borderWidth: 1,
                                    borderColor: colors.line,
                                    backgroundColor: "#000",
                                }}
                                accessibilityLabel="Photo"
                            />
                            </Pressable>
                        ))}
                    </View>
                )}
                {!!post.link && (
                    <T
                        numberOfLines={1}
                        onPress={() => Linking.openURL(post.link).catch(() => {})}
                        accessibilityRole="link"
                        style={[type.small, { marginTop: 12, color: colors.go, borderWidth: 1, borderColor: colors.line, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10 }]}
                    >
                        {post.link.replace(/^https?:\/\//, "")}
                    </T>
                )}
            </Pressable>
            {post.type === "article" && !full && !!post.slug && (
                <T style={[type.small, { marginTop: 8, color: colors.go }]} onPress={open} accessibilityRole="link">
                    Read the article
                </T>
            )}
            <View style={{ marginLeft: -8, marginTop: 12, flexDirection: "row", alignItems: "center", gap: 8 }}>
                <UpvoteButton post={post} onChange={(p) => onChange?.({ ...post, ...p })} />
                <Pressable
                    onPress={open}
                    disabled={full}
                    accessibilityRole="button"
                    accessibilityLabel={`${post.commentCount} comments`}
                    style={{ minHeight: 40, flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 8 }}
                >
                    <MessageCircle size={18} strokeWidth={1.75} color={colors.muted} />
                    <T muted style={type.small}>{post.commentCount}</T>
                </Pressable>
                {post.status === "hidden" && <T style={[type.xs, { marginLeft: "auto", color: colors.alert }]}>Hidden while we review reports</T>}
                {!!flash && <T muted style={[type.xs, { marginLeft: "auto" }]}>{flash}</T>}
            </View>
        </View>
    );
}
