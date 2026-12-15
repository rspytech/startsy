// Comments under a post, with one level of replies. Anonymous replies are allowed under questions.
// Same as website/src/components/Comments.jsx.
import React, { useState } from "react";
import { Switch, View } from "react-native";
import { api } from "../lib/api";
import * as haptics from "../lib/haptics";
import { Markdown } from "../lib/markdown";
import { colors, type } from "../lib/theme";
import { AuthorLine, MoreMenu, reportContent } from "./PostCard";
import { confirm, useAsk } from "./sheets";
import { Button, Empty, ErrorState, Field, FormError, Loading, T, useLoad } from "./ui";

function CommentForm({ postId, parentId, canAnon, onAdded, autoFocus, onCancel }) {
    const [body, setBody] = useState("");
    const [anonymous, setAnonymous] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const submit = async () => {
        setBusy(true);
        setError("");
        try {
            const { comment } = await api(`/posts/${postId}/comments`, { method: "POST", body: { body: body.trim(), parentId: parentId || null, anonymous } });
            setBody("");
            haptics.success();
            onAdded(comment);
        } catch (err) {
            setError(err.message);
        } finally {
            setBusy(false);
        }
    };
    return (
        <View style={{ gap: 8 }}>
            <Field
                accessibilityLabel={parentId ? "Reply" : "Comment"}
                multiline
                inputStyle={{ minHeight: parentId ? 64 : 88 }}
                maxLength={2000}
                autoFocus={autoFocus}
                placeholder={parentId ? "Write a reply" : "Add a comment"}
                value={body}
                onChangeText={setBody}
            />
            <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 12 }}>
                {canAnon && (
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                        <Switch value={anonymous} onValueChange={setAnonymous} trackColor={{ false: colors.raised, true: colors.goPressed }} thumbColor={anonymous ? colors.go : colors.muted} />
                        <T soft style={type.small}>Reply anonymously</T>
                    </View>
                )}
                <View style={{ marginLeft: "auto", flexDirection: "row", alignItems: "center", gap: 12 }}>
                    {onCancel && <Button variant="text" title="Cancel" onPress={onCancel} />}
                    <Button title={busy ? "Sending…" : parentId ? "Reply" : "Comment"} busy={busy} disabled={!body.trim()} onPress={submit} />
                </View>
            </View>
            <FormError>{error}</FormError>
        </View>
    );
}

function One({ x, onRemove, onReport }) {
    return (
        <View style={{ paddingVertical: 12 }}>
            <View style={{ flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", gap: 8 }}>
                <AuthorLine author={x.author} anonymous={x.anonymous} createdAt={x.createdAt} extra={x.status === "hidden" ? "hidden for review" : ""} />
                <MoreMenu isMine={x.isMine} onDelete={() => onRemove(x.id)} onReport={() => onReport(x.id)} />
            </View>
            <Markdown text={x.body} style={{ marginTop: 8, paddingLeft: 52 }} />
        </View>
    );
}

function CommentItem({ c, replies, post, onAdded, onRemoved }) {
    const ask = useAsk();
    const [replying, setReplying] = useState(false);
    const [flash, setFlash] = useState("");
    const remove = async (id) => {
        if (!(await confirm("Delete this comment?", "", "Delete"))) return;
        try {
            await api(`/comments/${id}`, { method: "DELETE" });
            onRemoved(id);
        } catch (e) {
            setFlash(e.message);
        }
    };
    const report = async (id) => {
        try {
            if (await reportContent(ask, "comment", id)) setFlash("Reported");
        } catch (e) {
            setFlash(e.message);
        }
    };
    return (
        <View style={{ borderBottomWidth: 1, borderBottomColor: colors.line, paddingHorizontal: 16 }}>
            <One x={c} onRemove={remove} onReport={report} />
            <View style={{ paddingLeft: 52 }}>
                {replies.length > 0 && (
                    <View style={{ borderLeftWidth: 1, borderLeftColor: colors.line, paddingLeft: 16 }}>
                        {replies.map((r) => (
                            <One key={r.id} x={r} onRemove={remove} onReport={report} />
                        ))}
                    </View>
                )}
                {replying ? (
                    <View style={{ paddingBottom: 16 }}>
                        <CommentForm
                            postId={post.id}
                            parentId={c.id}
                            canAnon={post.type === "question"}
                            autoFocus
                            onCancel={() => setReplying(false)}
                            onAdded={(r) => {
                                onAdded(r);
                                setReplying(false);
                            }}
                        />
                    </View>
                ) : (
                    <Button variant="text" title="Reply" onPress={() => setReplying(true)} style={{ marginBottom: 8 }} />
                )}
                {!!flash && <T muted style={[type.xs, { paddingBottom: 12 }]}>{flash}</T>}
            </View>
        </View>
    );
}

export default function Comments({ post, onCount }) {
    const { data, error, loading, retry, set } = useLoad(() => api(`/posts/${post.id}/comments`), [post.id]);
    const comments = data?.comments || [];
    const add = (c) => {
        set({ comments: [...comments, c] });
        onCount(1);
    };
    const removed = (id) => {
        set({ comments: comments.filter((x) => x.id !== id && x.parentId !== id) });
        onCount(-1);
    };
    const top = comments.filter((c) => !c.parentId);
    return (
        <View>
            <View style={{ borderBottomWidth: 1, borderBottomColor: colors.line, paddingHorizontal: 16, paddingVertical: 16 }}>
                <CommentForm postId={post.id} canAnon={post.type === "question"} onAdded={add} />
            </View>
            {loading ? (
                <Loading />
            ) : error ? (
                <ErrorState error={error} onRetry={retry} />
            ) : top.length === 0 ? (
                <Empty title="No comments yet">{post.type === "question" ? "Know the answer? Help them out." : "Start the conversation."}</Empty>
            ) : (
                top.map((c) => <CommentItem key={c.id} c={c} replies={comments.filter((r) => r.parentId === c.id)} post={post} onAdded={add} onRemoved={removed} />)
            )}
        </View>
    );
}
