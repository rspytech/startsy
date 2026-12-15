// The one composer for the Community: Post, Question (can be anonymous) or Article (long form, public page).
// Same as website/src/components/Composer.jsx.
import React, { useEffect, useRef, useState } from "react";
import { Image, Pressable, Switch, TextInput, View } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { api } from "../lib/api";
import * as haptics from "../lib/haptics";
import { useAuth } from "../lib/auth";
import { pickImages, uploadImage } from "../lib/upload";
import { colors, type } from "../lib/theme";
import { ImagePlus, Link2, X } from "./icons";
import { Select } from "./sheets";
import { Avatar, Button, Chip, Field, FormError, T } from "./ui";

const TYPES = [
    ["post", "Post", "Share what you are working on, or ask for feedback"],
    ["question", "Question", "Your question"],
    ["article", "Article", "Write it up: what you tried, what worked"],
];
const EMPTY = { title: "", body: "", topic: "", link: "", anonymous: false, isOfficial: false };

function Toggle({ label, value, onChange }) {
    return (
        <Pressable onPress={() => onChange(!value)} style={{ minHeight: 40, flexDirection: "row", alignItems: "center", gap: 8 }} accessibilityRole="switch" accessibilityState={{ checked: value }}>
            <Switch value={value} onValueChange={onChange} trackColor={{ false: colors.raised, true: colors.goPressed }} thumbColor={value ? colors.go : colors.muted} />
            <T soft style={type.small}>{label}</T>
        </Pressable>
    );
}

export default function Composer({ topics, onPosted, preset }) {
    const { user } = useAuth();
    const navigation = useNavigation();
    const [kind, setKind] = useState("post");
    const [f, setF] = useState(EMPTY);
    const [images, setImages] = useState([]);
    const [showLink, setShowLink] = useState(false);
    const [open, setOpen] = useState(false);
    const [busy, setBusy] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [error, setError] = useState("");
    const [done, setDone] = useState(null); // the post just published, for the "Posted" line
    const bodyRef = useRef(null);

    useEffect(() => {
        if (!preset) return;
        setKind(preset.type);
        setF((x) => ({ ...x, body: preset.body || "", title: preset.title || "" }));
        setOpen(true);
        setDone(null);
        setTimeout(() => bodyRef.current?.focus(), 150);
    }, [preset]);

    // Quick endings for the intro draft ("I'm here to …"), shown until one is picked or the line is edited.
    const endings = kind === "post" && /I'm here to\s*$/.test(f.body) ? preset?.endings || [] : [];
    const finish = (e) => {
        setF((x) => ({ ...x, body: x.body.replace(/I'm here to\s*$/, `I'm here to ${e}.`) }));
        bodyRef.current?.focus();
    };

    const maxImages = kind === "article" ? 1 : kind === "post" ? 4 : 0;
    const addPhotos = async () => {
        setError("");
        try {
            const picked = await pickImages({ max: maxImages - images.length });
            if (!picked.length) return;
            setUploading(true);
            for (const a of picked) {
                const { url } = await uploadImage(a);
                setImages((im) => [...im, url].slice(0, maxImages));
            }
        } catch (err) {
            setError(err.message);
        } finally {
            setUploading(false);
        }
    };

    const canPost =
        kind === "article"
            ? f.title.trim().length >= 5 && f.body.trim().length >= 100
            : kind === "question"
              ? (f.title.trim() || f.body.trim()).length >= 5
              : f.body.trim() || images.length || f.link.trim();

    const submit = async () => {
        setBusy(true);
        setError("");
        try {
            const body = {
                type: kind,
                title: kind === "post" ? "" : f.title.trim(),
                body: f.body.trim(),
                topic: f.topic,
                images: maxImages ? images : [],
                link: kind === "post" ? f.link.trim() : "",
                anonymous: kind === "question" && f.anonymous,
            };
            if (kind === "article" && user.isAdmin) body.isOfficial = f.isOfficial;
            const { post } = await api("/posts", { method: "POST", body });
            setF(EMPTY);
            setImages([]);
            setShowLink(false);
            setOpen(false);
            setDone(post);
            haptics.success();
            onPosted?.(post);
        } catch (err) {
            setError(err.message);
        } finally {
            setBusy(false);
        }
    };

    const choose = (v) => {
        setKind(v);
        setOpen(true);
        setDone(null);
        setImages((im) => im.slice(0, v === "article" ? 1 : v === "post" ? 4 : 0));
    };
    const iconBtn = { width: 40, height: 40, alignItems: "center", justifyContent: "center" };

    return (
        <View style={{ borderBottomWidth: 1, borderBottomColor: colors.line, paddingHorizontal: 16, paddingVertical: 16, flexDirection: "row", gap: 12 }}>
            <Avatar user={user} size={40} />
            <View style={{ flex: 1, minWidth: 0 }}>
                <View style={{ flexDirection: "row", gap: 6 }} accessibilityRole="tablist" accessibilityLabel="What are you writing?">
                    {TYPES.map(([v, l]) => (
                        <Chip key={v} label={l} on={kind === v} onPress={() => choose(v)} />
                    ))}
                </View>
                {kind !== "post" && (open || !!f.title) && (
                    <TextInput
                        accessibilityLabel="Title"
                        placeholder={kind === "question" ? "Ask your question" : "Article title"}
                        placeholderTextColor={colors.muted}
                        selectionColor={colors.go}
                        maxLength={140}
                        value={f.title}
                        onChangeText={(title) => setF({ ...f, title })}
                        style={{ marginTop: 12, fontFamily: "Alata", fontSize: 18, color: colors.ink, paddingVertical: 4 }}
                    />
                )}
                <TextInput
                    ref={bodyRef}
                    accessibilityLabel="Text"
                    onFocus={() => (setOpen(true), setDone(null))}
                    multiline
                    maxLength={20000}
                    placeholder={kind === "question" ? "Add details (optional)" : TYPES.find((t) => t[0] === kind)[2]}
                    placeholderTextColor={colors.muted}
                    selectionColor={colors.go}
                    value={f.body}
                    onChangeText={(body) => setF({ ...f, body })}
                    style={{ marginTop: 8, color: colors.ink, fontSize: 15, lineHeight: 23, minHeight: open ? (kind === "article" ? 200 : 92) : 46, textAlignVertical: "top", paddingVertical: 4 }}
                />
                {endings.length > 0 && (
                    <View style={{ marginTop: 4, flexDirection: "row", flexWrap: "wrap", gap: 6 }} accessibilityLabel="Finish the sentence">
                        {endings.map((e) => (
                            <Chip key={e} label={e} onPress={() => finish(e)} />
                        ))}
                    </View>
                )}
                {kind === "article" && open && <T muted style={type.xs}>Markdown works: ## heading, **bold**, - list, [text](https://link). At least 100 characters.</T>}
                {images.length > 0 && (
                    <View style={{ marginTop: 8, flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                        {images.map((src, i) => (
                            <View key={`${i}-${src}`}>
                                <Image source={{ uri: src }} style={{ width: 80, height: 80, borderRadius: 8, borderWidth: 1, borderColor: colors.line }} />
                                <Pressable
                                    onPress={() => setImages(images.filter((_, j) => j !== i))}
                                    accessibilityLabel="Remove image"
                                    hitSlop={8}
                                    style={{ position: "absolute", right: -8, top: -8, width: 24, height: 24, borderRadius: 12, backgroundColor: colors.raised, alignItems: "center", justifyContent: "center" }}
                                >
                                    <X size={14} color={colors.ink} />
                                </Pressable>
                            </View>
                        ))}
                    </View>
                )}
                {showLink && kind === "post" && (
                    <Field style={{ marginTop: 8 }} accessibilityLabel="Link" keyboardType="url" autoCapitalize="none" placeholder="https://" value={f.link} onChangeText={(link) => setF({ ...f, link })} />
                )}
                {open && (
                    <View style={{ marginTop: 12, borderTopWidth: 1, borderTopColor: colors.line, paddingTop: 12, flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 8 }}>
                        {maxImages > images.length && (
                            <Pressable onPress={addPhotos} disabled={uploading} style={iconBtn} accessibilityRole="button" accessibilityLabel={kind === "article" ? "Add a cover image" : "Add photos"}>
                                <ImagePlus size={19} strokeWidth={1.75} color={colors.muted} />
                            </Pressable>
                        )}
                        {kind === "post" && (
                            <Pressable onPress={() => setShowLink(!showLink)} style={iconBtn} accessibilityRole="button" accessibilityLabel="Add a link" accessibilityState={{ selected: showLink }}>
                                <Link2 size={19} strokeWidth={1.75} color={showLink ? colors.ink : colors.muted} />
                            </Pressable>
                        )}
                        <Select small label="Topic" value={f.topic} onChange={(topic) => setF({ ...f, topic })} options={[{ value: "", label: "No topic" }, ...topics.map((t) => ({ value: t.slug, label: t.name }))]} style={{ flexShrink: 1 }} />
                        {kind === "question" && <Toggle label="Ask anonymously" value={f.anonymous} onChange={(anonymous) => setF({ ...f, anonymous })} />}
                        {kind === "article" && user.isAdmin && <Toggle label="Official startsy article" value={f.isOfficial} onChange={(isOfficial) => setF({ ...f, isOfficial })} />}
                        <Button
                            style={{ marginLeft: "auto" }}
                            title={busy ? "Posting…" : kind === "article" ? "Publish" : kind === "question" ? "Ask" : "Post"}
                            busy={busy}
                            disabled={uploading || !canPost}
                            onPress={submit}
                        />
                    </View>
                )}
                {kind === "question" && f.anonymous && open && (
                    <T muted style={[type.xs, { marginTop: 8 }]}>Members won't see who asked. startsy admins can, only to keep the Community safe.</T>
                )}
                {uploading && <T muted style={[type.xs, { marginTop: 8 }]}>Uploading image…</T>}
                {done && (
                    <T soft style={[type.small, { marginTop: 8 }]}>
                        {done.type === "question" ? "Asked." : done.type === "article" ? "Published." : "Posted."} Replies show in your notifications.{" "}
                        <T style={[type.small, { color: colors.ink, textDecorationLine: "underline" }]} onPress={() => navigation.push("Post", { id: done.id })} accessibilityRole="link">
                            View
                        </T>
                    </T>
                )}
                <View style={{ marginTop: error ? 8 : 0 }}>
                    <FormError>{error}</FormError>
                </View>
            </View>
        </View>
    );
}
