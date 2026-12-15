// Someone's profile and their posts (the website's /u/:username, website/src/pages/app/Profile.jsx):
// follower / following counts, and Follow, Message and Block on other people's profiles.
import React, { useEffect, useMemo, useState } from "react";
import { Linking, Pressable, View } from "react-native";
import { api } from "../lib/api";
import * as haptics from "../lib/haptics";
import { useAuth } from "../lib/auth";
import { useFeed, useTopics } from "../lib/useFeed";
import { fullDate, roleLabel, STAGES } from "../lib/format";
import { colors, type } from "../lib/theme";
import FeedList from "../components/FeedList";
import HqCards from "../components/HqCard";
import TopBar from "../components/TopBar";
import { Clock, ExternalLink, MapPin, MessageCircle, MoreHorizontal } from "../components/icons";
import { confirm, notice, Sheet, SheetItem } from "../components/sheets";
import { Avatar, Button, Chip, Empty, ErrorState, Screen, Skeleton, T, useLoad } from "../components/ui";

const open = (url) => Linking.openURL(url).catch(() => {});

// Follow / Following, Message (when you follow each other) and a menu with Block.
function Actions({ username, name, social, onSocial, navigation }) {
    const [busy, setBusy] = useState(false);
    const [menu, setMenu] = useState(false);
    const act = async (path, method) => {
        setBusy(true);
        try {
            onSocial((await api(`/users/${username}/${path}`, { method })).social);
            haptics.press();
        } catch (e) {
            notice("That did not work", e.message);
        } finally {
            setBusy(false);
        }
    };
    const message = async () => {
        setBusy(true);
        try {
            const { chat } = await api("/chats/direct", { method: "POST", body: { username } });
            navigation.push("Chat", { id: chat.id });
        } catch (e) {
            notice("That did not work", e.message);
        } finally {
            setBusy(false);
        }
    };
    const block = async () => {
        setMenu(false);
        if (await confirm(`Block ${name}?`, "You will stop following each other, and neither of you can message the other.", "Block")) act("block", "POST");
    };
    if (social.viewerBlocked) return <Button variant="quiet" title="Unblock" disabled={busy} onPress={() => act("block", "DELETE")} />;
    return (
        <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
            {social.canMessage && <Button variant="quiet" icon={MessageCircle} accessibilityLabel="Message" disabled={busy} onPress={message} style={{ paddingHorizontal: 14 }} />}
            {social.viewerFollows ? (
                <Button variant="quiet" title="Following" accessibilityLabel={`Unfollow ${name}`} disabled={busy} onPress={() => act("follow", "DELETE")} />
            ) : (
                <Button title={social.followsViewer ? "Follow back" : "Follow"} disabled={busy} onPress={() => act("follow", "POST")} />
            )}
            <Pressable onPress={() => setMenu(true)} accessibilityRole="button" accessibilityLabel={`More options for ${name}`} style={{ width: 44, height: 44, alignItems: "center", justifyContent: "center" }}>
                <MoreHorizontal size={20} color={colors.muted} />
            </Pressable>
            <Sheet open={menu} onClose={() => setMenu(false)}>
                <SheetItem label="Block" danger onPress={block} />
            </Sheet>
        </View>
    );
}

function Section({ label, children }) {
    return (
        <View style={{ marginTop: 20, borderTopWidth: 1, borderTopColor: colors.line, paddingTop: 16 }}>
            <T muted style={type.xs}>{label}</T>
            {children}
        </View>
    );
}

function Header({ u, counts, isMe, setSocial, navigation }) {
    return (
        <View style={{ borderBottomWidth: 1, borderBottomColor: colors.line, paddingHorizontal: 16, paddingBottom: 20, paddingTop: 24 }}>
            <View style={{ flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", gap: 16 }}>
                <Avatar user={u} size={80} />
                {isMe ? (
                    <Button variant="quiet" title="Edit profile" onPress={() => navigation.navigate("Settings")} />
                ) : (
                    counts && <Actions username={u.username} name={u.name || u.username} social={counts} onSocial={setSocial} navigation={navigation} />
                )}
            </View>
            <T display style={{ marginTop: 16, fontSize: 24, lineHeight: 30 }} accessibilityRole="header">{u.name || u.username}</T>
            <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 8 }}>
                <T muted>@{u.username}{roleLabel(u.roles) ? ` · ${roleLabel(u.roles)}` : ""}</T>
                {counts?.followsViewer && (
                    <View style={{ borderRadius: 4, backgroundColor: colors.raised, paddingHorizontal: 6, paddingVertical: 2 }}>
                        <T soft style={{ fontSize: 12 }}>Follows you</T>
                    </View>
                )}
            </View>
            {counts && (
                <View style={{ marginTop: 8, flexDirection: "row", gap: 16 }}>
                    <T muted style={type.small} onPress={() => navigation.push("People", { username: u.username, list: "followers" })} accessibilityRole="link">
                        <T style={[type.small, { fontWeight: "500" }]}>{counts.followerCount}</T> {counts.followerCount === 1 ? "follower" : "followers"}
                    </T>
                    <T muted style={type.small} onPress={() => navigation.push("People", { username: u.username, list: "following" })} accessibilityRole="link">
                        <T style={[type.small, { fontWeight: "500" }]}>{counts.followingCount}</T> following
                    </T>
                </View>
            )}
            {!!u.bio && <T soft style={{ marginTop: 12 }}>{u.bio}</T>}
            <View style={{ marginTop: 12, flexDirection: "row", flexWrap: "wrap", columnGap: 16, rowGap: 6 }}>
                {!!(u.college || u.city) && (
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                        <MapPin size={15} color={colors.muted} />
                        <T muted style={type.small}>{[u.college, u.city].filter(Boolean).join(", ")}</T>
                    </View>
                )}
                <T muted style={type.small}>Joined {fullDate(u.createdAt)}</T>
                {u.links?.map((l) => (
                    <T key={l} style={[type.small, { color: colors.go }]} onPress={() => open(l)} accessibilityRole="link">
                        {l.replace(/^https?:\/\/(www\.)?/, "").slice(0, 40)} <ExternalLink size={12} color={colors.go} />
                    </T>
                ))}
            </View>
            {u.roles.includes("founder") && !!u.founder?.startupName && (
                <Section label="Building">
                    <View style={{ marginTop: 4, flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 8 }}>
                        <T display style={{ fontSize: 18, lineHeight: 22 }}>{u.founder.startupName}</T>
                        {!!u.founder.stage && (
                            <View style={{ height: 24, paddingHorizontal: 10, borderRadius: 12, borderWidth: 1, borderColor: "rgba(0,222,98,0.4)", justifyContent: "center" }}>
                                <T style={{ fontSize: 12, fontWeight: "500", color: colors.go }}>{STAGES[u.founder.stage]}</T>
                            </View>
                        )}
                    </View>
                    {!!u.founder.oneLiner && <T soft>{u.founder.oneLiner}</T>}
                </Section>
            )}
            <HqCards username={u.username} isMe={isMe} isFounder={u.roles.includes("founder")} />
            {u.roles.includes("builder") && u.builder?.skills?.length > 0 && (
                <Section label="Can help with">
                    <View style={{ marginTop: 8, flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
                        {u.builder.skills.map((s) => (
                            <View key={s} style={{ borderRadius: 999, borderWidth: 1, borderColor: colors.lineStrong, paddingHorizontal: 12, paddingVertical: 4 }}>
                                <T soft style={type.small}>{s}</T>
                            </View>
                        ))}
                    </View>
                    <View style={{ marginTop: 12, flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: 16, rowGap: 4 }}>
                        {u.builder.hoursPerWeek > 0 && (
                            <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                                <Clock size={15} color={colors.muted} />
                                <T muted style={type.small}>{u.builder.hoursPerWeek} hours a week</T>
                            </View>
                        )}
                        {u.builder.openToJoin && <T style={[type.small, { color: colors.go }]}>Open to joining a team</T>}
                        {!!u.builder.proofLink && (
                            <T style={[type.small, { color: colors.go }]} onPress={() => open(u.builder.proofLink)} accessibilityRole="link">
                                Their work <ExternalLink size={12} color={colors.go} />
                            </T>
                        )}
                    </View>
                </Section>
            )}
        </View>
    );
}

export default function Profile({ route, navigation }) {
    const { username } = route.params;
    const { user: me } = useAuth();
    const topics = useTopics();
    const { data, error, loading, retry } = useLoad(() => api(`/users/${encodeURIComponent(username)}`), [username]);
    const [kind, setKind] = useState("");
    const query = useMemo(() => `author=${encodeURIComponent(username)}${kind ? `&type=${kind}` : ""}`, [username, kind]);
    const feed = useFeed(query);
    const u = data?.user;
    const [social, setSocial] = useState(null);
    const counts = social || data?.social;
    const isMe = me.username === username;
    const isTab = route.name === "Me";
    useEffect(() => setSocial(null), [username]);

    const bar = isTab ? <TopBar title="Profile" /> : <TopBar back title={u ? u.name || u.username : ""} />;
    if (loading) return <Screen header={bar}><Skeleton count={2} /></Screen>;
    if (error)
        return (
            <Screen header={bar}>
                {error.status === 404 ? <Empty title="No one here">There's no member with the username {username}.</Empty> : <ErrorState error={error} onRetry={retry} />}
            </Screen>
        );

    const chips = (
        <View style={{ flexDirection: "row", gap: 6, borderBottomWidth: 1, borderBottomColor: colors.line, paddingHorizontal: 16, paddingVertical: 12, backgroundColor: colors.night }}>
            {[["", "All"], ["post", "Posts"], ["question", "Questions"], ["article", "Articles"]].map(([v, l]) => (
                <Chip key={l} label={l} on={kind === v} onPress={() => setKind(v)} />
            ))}
        </View>
    );
    return (
        <Screen header={bar}>
            <FeedList
                feed={feed}
                topics={topics}
                header={[<Header key="h" u={u} counts={counts} isMe={isMe} setSocial={setSocial} navigation={navigation} />, chips]}
                stickyIndex={1}
                onRefresh={() => {
                    retry();
                    feed.refresh();
                }}
                empty={<Empty title="Nothing yet">{isMe ? "Your posts will show here." : `${u.name || u.username} hasn't posted yet.`}</Empty>}
            />
        </Screen>
    );
}
