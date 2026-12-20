// Loads a paged list of posts (20 at a time) and keeps it editable (vote, delete, new post on top).
// Same as website/src/lib/useFeed.js.
import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "./api";
import { saved } from "./saved";

export function useFeed(query) {
    const [state, setState] = useState({ posts: [], cursor: null, loading: true, more: false, refreshing: false, error: null });
    const seq = useRef(0);
    const load = useCallback(
        async (cursor, refreshing = false) => {
            const my = ++seq.current;
            setState((s) => ({ ...s, loading: !cursor && !refreshing, refreshing, more: !!cursor, error: null }));
            // The plain feed opens with the posts seen last time, until the new ones are here.
            const keep = query === "" && !cursor;
            let fresh = false;
            if (keep && !refreshing)
                saved.get("feed").then((posts) => {
                    if (posts?.length && !fresh && my === seq.current) setState((s) => ({ ...s, posts, loading: false }));
                });
            try {
                const d = await api(`/posts?${query}${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ""}`);
                if (my !== seq.current) return;
                fresh = true;
                if (keep) saved.set("feed", d.posts);
                setState((s) => ({ posts: cursor ? [...s.posts, ...d.posts] : d.posts, cursor: d.nextCursor, loading: false, more: false, refreshing: false, error: null }));
            } catch (error) {
                if (my === seq.current) setState((s) => ({ ...s, loading: false, more: false, refreshing: false, error }));
            }
        },
        [query],
    );
    useEffect(() => {
        load();
    }, [load]);
    // These stay the same function between renders, so a post is only drawn again when it changed (see PostCard).
    const update = useCallback((p) => setState((s) => ({ ...s, posts: s.posts.map((x) => (x.id === p.id ? p : x)) })), []);
    const remove = useCallback((id) => setState((s) => ({ ...s, posts: s.posts.filter((x) => x.id !== id) })), []);
    const prepend = useCallback((p) => setState((s) => ({ ...s, posts: [p, ...s.posts] })), []);
    return {
        ...state,
        reload: () => load(),
        refresh: () => load(null, true),
        loadMore: () => state.cursor && !state.more && load(state.cursor),
        update,
        remove,
        prepend,
    };
}

let topicCache = null;
export function useTopics() {
    const [topics, setTopics] = useState(topicCache || []);
    useEffect(() => {
        if (topicCache) return;
        api("/topics", { auth: false })
            .then((d) => {
                topicCache = d.topics;
                setTopics(d.topics);
            })
            .catch(() => {});
    }, []);
    return topics;
}
