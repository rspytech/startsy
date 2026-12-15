// The Community (the website's /home): a first-login checklist and people to follow for new members, posts an
// admin pinned, the composer, filters and the feed. Same as website/src/pages/app/Home.jsx.
import React, { useEffect, useMemo, useRef, useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useNavigation } from "@react-navigation/native";
import { api } from "../lib/api";
import * as haptics from "../lib/haptics";
import { useAuth } from "../lib/auth";
import { roleLabel, timeAgo } from "../lib/format";
import { useFeed, useTopics } from "../lib/useFeed";
import { colors, type } from "../lib/theme";
import Composer from "../components/Composer";
import FeedList from "../components/FeedList";
import PostCard from "../components/PostCard";
import TopBar from "../components/TopBar";
import { Check, X } from "../components/icons";
import { Select } from "../components/sheets";
import { Avatar, Button, Chip, Empty, Screen, T, useLoad, WakeNotice } from "../components/ui";
import { justJoined } from "./Signup";

const FILTERS = [["", "All"], ["post", "Posts"], ["question", "Questions"], ["article", "Articles"]];
const WELCOMED_KEY = "startsy.welcomed";

// The four first steps, ticked off as they are done (checked on the server). Hidden once all are done or closed.
function Checklist({ user, onIntro, onAsk, onFollow, onClose }) {
    const navigation = useNavigation();
    const list = useLoad(() => api("/me/checklist"), []);
    const steps = list.data?.steps;
    if (!steps || list.data.done) return null;
    const small = { minHeight: 36, paddingHorizontal: 14 };
    const items = [
        ["profile", "Add a photo or a short bio", <Button key="p" variant="quiet" style={small} textStyle={type.small} title="Complete profile" onPress={() => navigation.navigate("Settings")} />],
        ["introduced", "Introduce yourself", <Button key="i" style={small} textStyle={type.small} title="Write intro" onPress={onIntro} />],
        ["followed", `Follow 3 people (${Math.min(list.data.following, 3)} of 3)`, <Button key="f" variant="quiet" style={small} textStyle={type.small} title="See suggestions" onPress={onFollow} />],
        ["asked", "Ask your first question", <Button key="a" variant="quiet" style={small} textStyle={type.small} title="Ask" onPress={onAsk} />],
    ];
    const done = items.filter(([k]) => steps[k]).length;
    return (
        <View style={{ borderBottomWidth: 1, borderBottomColor: colors.line, backgroundColor: colors.surface, paddingHorizontal: 16, paddingVertical: 20 }}>
            <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel="Hide the checklist" style={{ position: "absolute", right: 8, top: 8, width: 40, height: 40, alignItems: "center", justifyContent: "center", zIndex: 1 }}>
                <X size={18} color={colors.muted} />
            </Pressable>
            <T display style={{ fontSize: 20, lineHeight: 26 }} accessibilityRole="header">
                Welcome, {user.name.split(" ")[0]}.
            </T>
            <T soft style={{ marginTop: 4 }}>Get started: {done} of 4 done.</T>
            <View style={{ marginTop: 16, gap: 12 }}>
                {items.map(([k, label, action]) => (
                    <View key={k} style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
                        <View style={{ flexDirection: "row", alignItems: "center", gap: 10, flexShrink: 1 }}>
                            <View
                                style={{
                                    width: 20,
                                    height: 20,
                                    borderRadius: 10,
                                    borderWidth: 1,
                                    borderColor: steps[k] ? colors.go : colors.lineStrong,
                                    backgroundColor: steps[k] ? colors.go : "transparent",
                                    alignItems: "center",
                                    justifyContent: "center",
                                }}
                            >
                                {steps[k] && <Check size={13} strokeWidth={3} color={colors.onGo} />}
                            </View>
                            <T style={{ flexShrink: 1, color: steps[k] ? colors.muted : colors.ink, textDecorationLine: steps[k] ? "line-through" : "none" }}>
                                {label}
                            </T>
                        </View>
                        {!steps[k] && action}
                    </View>
                ))}
            </View>
        </View>
    );
}

// People to follow: same college or city, or the other role. Follow right here.
function Suggested() {
    const navigation = useNavigation();
    const list = useLoad(() => api("/users/suggested"), []);
    const [followed, setFollowed] = useState({});
    const people = list.data?.people || [];
    if (!people.length) return null;
    const follow = async (u) => {
        haptics.press();
        setFollowed((f) => ({ ...f, [u.username]: true }));
        try {
            await api(`/users/${u.username}/follow`, { method: "POST" });
        } catch {
            setFollowed((f) => ({ ...f, [u.username]: false }));
        }
    };
    return (
        <View style={{ borderBottomWidth: 1, borderBottomColor: colors.line, paddingVertical: 20 }}>
            <T display style={{ fontSize: 18, paddingHorizontal: 16 }} accessibilityRole="header">
                People you may want to know
            </T>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, gap: 12, marginTop: 12 }}>
                {people.map((u) => (
                    <View key={u.id} style={{ width: 176, borderRadius: 12, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface, padding: 12 }}>
                        <Pressable onPress={() => navigation.push("Profile", { username: u.username })} style={{ flex: 1, gap: 8 }} accessibilityRole="link">
                            <Avatar user={u} size={44} />
                            <T style={{ fontWeight: "500" }} numberOfLines={1}>{u.name || u.username}</T>
                            <T muted style={{ fontSize: 12, lineHeight: 16 }} numberOfLines={1}>
                                {roleLabel(u.roles)}
                                {u.place ? ` · ${u.place}` : ""}
                            </T>
                            {!!u.line && <T soft style={type.small} numberOfLines={2}>{u.line}</T>}
                        </Pressable>
                        <Button
                            variant={followed[u.username] ? "quiet" : "go"}
                            style={{ marginTop: 12, minHeight: 36 }}
                            textStyle={type.small}
                            title={followed[u.username] ? "Following" : "Follow"}
                            disabled={followed[u.username]}
                            onPress={() => follow(u)}
                        />
                    </View>
                ))}
            </ScrollView>
        </View>
    );
}

// New members' first posts and questions nobody has answered yet. A first reply is what makes a newcomer stay.
function Waiting() {
    const navigation = useNavigation();
    const list = useLoad(() => api("/posts/waiting"), []);
    const posts = list.data?.posts || [];
    if (!posts.length) return null;
    return (
        <View style={{ borderBottomWidth: 1, borderBottomColor: colors.line, paddingHorizontal: 16, paddingVertical: 20 }}>
            <T display style={{ fontSize: 18 }} accessibilityRole="header">Waiting for a reply</T>
            <T muted style={[type.small, { marginTop: 4 }]}>New members and open questions. A quick reply goes a long way.</T>
            <View style={{ marginTop: 12 }}>
                {posts.map((p) => (
                    <Pressable
                        key={p.id}
                        onPress={() => navigation.push("Post", { id: p.id })}
                        style={({ pressed }) => ({ flexDirection: "row", alignItems: "flex-start", gap: 12, paddingVertical: 10, paddingHorizontal: 8, marginHorizontal: -8, borderRadius: 8, backgroundColor: pressed ? colors.surface : "transparent" })}
                    >
                        {p.author ? (
                            <Avatar user={p.author} size={32} />
                        ) : (
                            <View style={{ width: 32, height: 32, borderRadius: 16, borderWidth: 1, borderColor: colors.lineStrong, alignItems: "center", justifyContent: "center" }}>
                                <T muted style={{ fontSize: 12 }}>?</T>
                            </View>
                        )}
                        <View style={{ flex: 1 }}>
                            <T muted style={type.small}>
                                {p.author ? p.author.name || p.author.username : "Anonymous"} · {p.type === "question" ? "asked" : "new here"} · {timeAgo(p.createdAt)}
                            </T>
                            <T soft numberOfLines={2}>{p.text}</T>
                        </View>
                    </Pressable>
                ))}
            </View>
        </View>
    );
}

// Posts an admin pinned (at most 3), above the feed when no filter is on.
function Pinned({ topics }) {
    const list = useLoad(() => api("/posts/pinned"), []);
    const names = Object.fromEntries(topics.map((t) => [t.slug, t.name]));
    const posts = list.data?.posts || [];
    if (!posts.length) return null;
    return (
        <View style={{ borderBottomWidth: 1, borderBottomColor: colors.lineStrong }}>
            {posts.map((p) => (
                <PostCard key={p.id} post={p} topics={names} onChange={() => list.retry()} onRemoved={() => list.retry()} />
            ))}
        </View>
    );
}

export default function Home() {
    const { user } = useAuth();
    const topics = useTopics();
    const [f, setF] = useState({ type: "", topic: "", sort: "latest", following: "" });
    const [welcome, setWelcome] = useState(justJoined.value);
    const [preset, setPreset] = useState(null);
    const [posted, setPosted] = useState(0); // re-checks the checklist after a post
    const [round, setRound] = useState(0); // pull to refresh reloads the side sections too
    const filtered = !!(f.type || f.topic || f.following || f.sort === "top");
    const query = useMemo(
        () =>
            Object.entries({ type: f.type, topic: f.topic, sort: f.sort === "top" ? "top" : "", following: f.following })
                .filter(([, v]) => v)
                .map(([k, v]) => `${k}=${encodeURIComponent(v)}`)
                .join("&"),
        [f],
    );
    const feed = useFeed(query);
    const listKey = useRef(0);

    useEffect(() => {
        if (justJoined.value) return;
        AsyncStorage.getItem(WELCOMED_KEY)
            .then((v) => !v && setWelcome(true))
            .catch(() => {});
    }, []);
    const setFilter = (k, v) => setF((x) => ({ ...x, [k]: v }));
    const closeWelcome = () => {
        justJoined.value = false;
        AsyncStorage.setItem(WELCOMED_KEY, "1").catch(() => {});
        setWelcome(false);
    };
    const intro = () => {
        const place = user.college || user.city;
        const bits = [
            `Hi, I'm ${user.name}${place ? ` from ${place}` : ""}`,
            user.founder?.startupName && `I'm building ${user.founder.startupName}${user.founder.oneLiner ? `: ${user.founder.oneLiner.replace(/\.$/, "")}` : ""}`,
            user.builder?.skills?.length && `I can help with ${user.builder.skills.join(", ")}`,
        ].filter(Boolean);
        const founder = user.roles?.includes("founder");
        const builder = user.roles?.includes("builder");
        const endings = [
            ...(founder ? ["find a co-founder", "find people to build with", "get feedback on my idea"] : []),
            ...(builder ? ["join a startup", "work on real products", "meet founders"] : []),
            "learn from people doing the same",
        ];
        setPreset({ type: "post", body: `${bits.join(". ")}.\n\nI'm here to `, endings });
    };

    const filters = (
        <View style={{ backgroundColor: colors.night, borderBottomWidth: 1, borderBottomColor: colors.line, paddingVertical: 12 }}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, gap: 6 }}>
                {FILTERS.map(([v, l]) => (
                    <Chip key={l} label={l} on={f.type === v} onPress={() => setFilter("type", v)} />
                ))}
            </ScrollView>
            <View style={{ marginTop: 10, paddingHorizontal: 16, flexDirection: "row", alignItems: "center", gap: 8 }}>
                <Select small label="Topic" style={{ flex: 1 }} value={f.topic} onChange={(v) => setFilter("topic", v)} options={[{ value: "", label: "All topics" }, ...topics.map((t) => ({ value: t.slug, label: t.name }))]} />
                <Chip label="Following" on={!!f.following} onPress={() => setFilter("following", f.following ? "" : "1")} />
                <Select small label="Sort" value={f.sort} onChange={(v) => setFilter("sort", v)} options={[{ value: "latest", label: "Latest" }, { value: "top", label: "Top this week" }]} />
            </View>
        </View>
    );

    const header = [
        ...(welcome
            ? [
                  <Checklist key={`c${posted}${round}`} user={user} onIntro={intro} onAsk={() => setPreset({ type: "question", title: "" })} onFollow={() => {}} onClose={closeWelcome} />,
                  <Suggested key={`s${round}`} />,
              ]
            : []),
        <Composer
            key="composer"
            topics={topics}
            preset={preset}
            onPosted={(p) => {
                setPosted((n) => n + 1);
                if (!f.following && (!f.type || f.type === p.type)) feed.prepend(p);
            }}
        />,
        filters,
        ...(!filtered ? [<Pinned key={`p${round}`} topics={topics} />] : []),
    ];
    const stickyIndex = header.indexOf(filters);

    const emptyAction = f.following ? (
        <Button title="Find people to follow" onPress={() => setWelcome(true)} />
    ) : (
        <Button
            title={f.type === "question" ? "Ask a question" : "Write the first post"}
            onPress={() => {
                setFilter("type", "");
                setPreset({ type: f.type === "question" ? "question" : "post", title: "" });
            }}
        />
    );

    return (
        <Screen header={<><WakeNotice /><TopBar /></>}>
            <FeedList
                key={listKey.current}
                feed={feed}
                topics={topics}
                header={header}
                stickyIndex={stickyIndex}
                onRefresh={() => {
                    setRound((n) => n + 1);
                    feed.refresh();
                }}
                insert={
                    !f.following && (
                        <View>
                            <Waiting key={`w${round}`} />
                            {!welcome && <Suggested key={`s2${round}`} />}
                        </View>
                    )
                }
                empty={
                    <Empty title={f.type || f.topic || f.following ? "Nothing here yet" : "The Community is quiet"} action={emptyAction}>
                        {f.following ? "Posts from people you follow show here." : f.sort === "top" ? "Nothing upvoted this week yet." : "Start the conversation."}
                    </Empty>
                }
            />
        </Screen>
    );
}
