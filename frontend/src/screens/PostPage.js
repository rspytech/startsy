// One post with its comments (the website's /post/:id, website/src/pages/app/PostPage.jsx).
import React from "react";
import { Linking, View } from "react-native";
import { api } from "../lib/api";
import { SITE } from "../lib/config";
import { useTopics } from "../lib/useFeed";
import { colors, type } from "../lib/theme";
import PostCard from "../components/PostCard";
import Comments from "../components/Comments";
import TopBar from "../components/TopBar";
import { ExternalLink } from "../components/icons";
import { ErrorState, Loading, Screen, T, useLoad } from "../components/ui";

export default function PostPage({ route, navigation }) {
    const { id } = route.params;
    const topics = useTopics();
    const { data, error, loading, retry, set } = useLoad(() => api(`/posts/${id}`), [id]);
    const post = data?.post;
    const label = post ? { post: "Post", question: "Question", article: "Article" }[post.type] : "";
    const right = post?.slug ? (
        <T muted style={[type.small, { paddingHorizontal: 12 }]} onPress={() => Linking.openURL(`${SITE}/blog/${post.slug}`).catch(() => {})} accessibilityRole="link">
            Public page <ExternalLink size={13} color={colors.muted} />
        </T>
    ) : null;
    return (
        <Screen scroll header={<TopBar back title={label} right={right} />}>
            {loading ? (
                <Loading />
            ) : error ? (
                error.status === 404 ? (
                    <View style={{ paddingHorizontal: 24, paddingVertical: 64, alignItems: "center" }}>
                        <T display style={{ fontSize: 18, lineHeight: 24 }}>This post isn't available</T>
                        <T muted style={{ marginTop: 8 }}>It may have been deleted or hidden.</T>
                    </View>
                ) : (
                    <ErrorState error={error} onRetry={retry} />
                )
            ) : (
                <>
                    <PostCard
                        post={post}
                        full
                        topics={Object.fromEntries(topics.map((t) => [t.slug, t.name]))}
                        onChange={(p) => set({ post: p })}
                        onRemoved={() => navigation.goBack()}
                    />
                    <Comments post={post} onCount={(d) => set({ post: { ...post, commentCount: post.commentCount + d } })} />
                </>
            )}
        </Screen>
    );
}
