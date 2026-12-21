// A scrolling feed of PostCards with loading, empty, error and "show more" states, as
// website/src/components/FeedList.jsx. `header` items scroll above the posts; the item at `stickyIndex`
// (the filter bar) stays at the top while scrolling. `insert` shows after the first 3 posts.
import React, { useMemo, useRef } from "react";
import { useScrollToTop } from "@react-navigation/native";
import { FlatList, RefreshControl, View } from "react-native";
import { colors, type } from "../lib/theme";
import PostCard from "./PostCard";
import * as haptics from "../lib/haptics";
import { Button, ErrorState, Skeleton, Spinner, T } from "./ui";

const INSERT_AFTER = 3;
const NO_TOPICS = [];

export default function FeedList({ feed, topics = NO_TOPICS, empty, insert = null, header = [], stickyIndex, onRefresh }) {
    const names = useMemo(() => Object.fromEntries(topics.map((t) => [t.slug, t.name])), [topics]);
    const rows = [...header.map((node, i) => ({ key: `h${i}`, node }))];
    if (feed.loading) rows.push({ key: "loading", node: <Skeleton count={3} /> });
    else if (feed.error && !feed.posts.length) rows.push({ key: "error", node: <ErrorState error={feed.error} onRetry={feed.reload} /> });
    else if (!feed.posts.length) rows.push({ key: "empty", node: <View>{insert}{empty}</View> });
    else {
        // Posts remembered from last time stay on screen when the new ones could not load; this line says so.
        if (feed.error)
            rows.push({
                key: "stale",
                node: (
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 16, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: colors.line }}>
                        <T muted style={[type.small, { flex: 1 }]}>Could not load new posts</T>
                        <Button variant="quiet" title="Try again" onPress={feed.reload} />
                    </View>
                ),
            });
        feed.posts.forEach((p, i) => {
            rows.push({ key: p.id, post: p });
            if (i === Math.min(INSERT_AFTER, feed.posts.length) - 1 && insert) rows.push({ key: "insert", node: insert });
        });
    }

    const footer = feed.cursor ? (
        <View style={{ paddingVertical: 24, alignItems: "center" }}>{feed.more ? <Spinner /> : null}</View>
    ) : !feed.loading && feed.posts.length > 5 ? (
        <T muted style={[type.small, { textAlign: "center", paddingVertical: 32 }]}>You're all caught up.</T>
    ) : null;

    const ref = useRef(null);
    useScrollToTop(ref); // tapping the tab you are on scrolls back to the top
    return (
        <FlatList
            ref={ref}
            data={rows}
            keyExtractor={(r) => r.key}
            renderItem={({ item }) =>
                item.post ? <PostCard post={item.post} topics={names} onChange={feed.update} onRemoved={feed.remove} /> : item.node
            }
            stickyHeaderIndices={stickyIndex != null ? [stickyIndex] : undefined}
            onEndReached={() => feed.cursor && feed.loadMore()}
            onEndReachedThreshold={1.5}
            ListFooterComponent={footer}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            refreshControl={<RefreshControl refreshing={!!feed.refreshing} onRefresh={() => (haptics.tap(), (onRefresh || feed.refresh)())} tintColor={colors.go} colors={[colors.go]} progressBackgroundColor={colors.raised} />}
            removeClippedSubviews={false}
            initialNumToRender={6}
            windowSize={9}
        />
    );
}
