// Comments, replies, upvotes, new followers, HQ news and moderation notes (the website's /notifications).
// Opening the screen marks them read. Same as website/src/pages/app/Notifications.jsx.
import React, { useCallback, useEffect, useRef } from "react";
import { FlatList, Pressable, RefreshControl, View } from "react-native";
import { useFocusEffect, useScrollToTop } from "@react-navigation/native";
import { api } from "../lib/api";
import { timeAgo } from "../lib/format";
import { colors, type } from "../lib/theme";
import TopBar from "../components/TopBar";
import { ArrowBigUp, Briefcase, Info, MessageCircle, Reply, Rocket, Sparkles, UserPlus } from "../components/icons";
import { Avatar, Empty, ErrorState, Screen, Skeleton, T, useLoad } from "../components/ui";

const ICON = { comment: MessageCircle, reply: Reply, upvote: ArrowBigUp, moderation: Info, welcome: Sparkles, follow: UserPlus, hq_shipped: Rocket };

const DID = { comment: "commented on your post", reply: "replied to your comment", upvote: "upvoted your post", follow: "started following you" };

// Where tapping a notification goes (same targets as the website's links).
function target(n) {
    if (n.postId) return ["Post", { id: n.postId }];
    if (n.type === "follow" && n.actor) return ["Profile", { username: n.actor.username }];
    if (n.hqId) {
        if (n.itemId) return ["HqItem", { id: n.hqId, itemId: n.itemId }];
        if (n.type === "hq_invite") return ["HqHome", {}];
        return ["Hq", { id: n.hqId, tab: n.type === "hq_added" ? "team" : undefined }];
    }
    return null;
}

export default function Notifications({ navigation }) {
    const { data, error, loading, retry } = useLoad(() => api("/notifications"), []);
    // Load again whenever the tab is opened, as the website does on each visit.
    useFocusEffect(useCallback(() => retry(), []));
    useEffect(() => {
        if (data?.unread) api("/notifications/read", { method: "POST", body: {} }).catch(() => {});
    }, [data]);

    const listRef = useRef(null);
    useScrollToTop(listRef);
    let body;
    if (loading && !data) body = <Skeleton count={5} lines={0} />;
    else if (error) body = <ErrorState error={error} onRetry={retry} />;
    else if (!data.notifications.length) body = <Empty title="Nothing yet">When people follow you, or comment on or upvote your posts, you'll see it here.</Empty>;
    return (
        <Screen header={<TopBar title="Notifications" />}>
            {body || (
                <FlatList
                    ref={listRef}
                    data={data.notifications}
                    keyExtractor={(n) => n.id}
                    refreshControl={<RefreshControl refreshing={false} onRefresh={retry} tintColor={colors.go} colors={[colors.go]} progressBackgroundColor={colors.raised} />}
                    renderItem={({ item: n }) => {
                        const Icon = ICON[n.type] || (n.type.startsWith("hq_") ? Briefcase : Info);
                        const to = target(n);
                        return (
                            <Pressable
                                onPress={to ? () => navigation.push(...to) : undefined}
                                disabled={!to}
                                style={({ pressed }) => ({ flexDirection: "row", gap: 12, borderBottomWidth: 1, borderBottomColor: colors.line, paddingHorizontal: 16, paddingVertical: 12, backgroundColor: pressed || !n.read ? colors.surface : "transparent" })}
                            >
                                {n.actor ? (
                                    <Avatar user={n.actor} size={36} />
                                ) : (
                                    <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: colors.raised, alignItems: "center", justifyContent: "center" }}>
                                        <Icon size={17} color={colors.muted} />
                                    </View>
                                )}
                                <View style={{ flex: 1, minWidth: 0 }}>
                                    <T soft>
                                        {DID[n.type] ? (
                                            <>
                                                <T style={{ fontWeight: "500" }}>{n.actor ? n.actor.name || n.actor.username : "Someone"}</T> {DID[n.type]}
                                            </>
                                        ) : (
                                            n.text
                                        )}
                                    </T>
                                    {!!DID[n.type] && !!n.postTitle && <T muted style={type.small} numberOfLines={1}>{n.postTitle}</T>}
                                    <T muted style={[type.xs, { marginTop: 4 }]}>{timeAgo(n.createdAt)}</T>
                                </View>
                                {!n.read && <View style={{ marginTop: 4, width: 8, height: 8, borderRadius: 4, backgroundColor: colors.go }} accessibilityLabel="Unread" />}
                            </Pressable>
                        );
                    }}
                />
            )}
        </Screen>
    );
}
