// The HQ cards on a profile, as website/src/components/HqCard.jsx: a solid dark card for a founder's startup,
// a smaller "Building at" card for each team a builder is on, and "Set up HQ" on a founder's own profile with
// no HQ yet. Visitors see the public part only (the server leaves the rest out).
import React from "react";
import { Image, Pressable, View } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { api } from "../lib/api";
import { STAGES } from "../lib/format";
import { colors, type } from "../lib/theme";
import { ArrowRight } from "./icons";
import { Button, T, useLoad } from "./ui";

const HQ_GREEN = "#1FD65C";

export function HqLogo({ hq, size = 44 }) {
    const box = { width: size, height: size, borderRadius: 12 };
    if (hq.logoUrl) return <Image source={{ uri: hq.logoUrl }} style={box} />;
    return (
        <View style={[box, { backgroundColor: colors.night, borderWidth: 1, borderColor: "rgba(255,255,255,0.15)", alignItems: "center", justifyContent: "center" }]}>
            <T display style={{ fontSize: 18, lineHeight: 24, color: HQ_GREEN }}>{hq.name.trim()[0]?.toUpperCase()}</T>
        </View>
    );
}

export function ProgressBar({ done, total }) {
    const pct = total ? Math.round((done / total) * 100) : 0;
    return (
        <View
            accessibilityRole="progressbar"
            accessibilityLabel={`${done} of ${total} done this week`}
            accessibilityValue={{ min: 0, max: 100, now: pct }}
            style={{ height: 6, borderRadius: 3, backgroundColor: "rgba(255,255,255,0.1)", overflow: "hidden" }}
        >
            <View style={{ height: 6, width: `${pct}%`, borderRadius: 3, backgroundColor: HQ_GREEN }} />
        </View>
    );
}

function Faces({ team }) {
    const navigation = useNavigation();
    return (
        <View style={{ flexDirection: "row" }}>
            {team.slice(0, 5).map((m, i) => (
                <Pressable
                    key={m.id}
                    onPress={() => navigation.push("Profile", { username: m.username })}
                    accessibilityLabel={`${m.name || m.username}${m.title ? `, ${m.title}` : ""}`}
                    style={{ marginLeft: i ? -8 : 0, borderRadius: 18, borderWidth: 2, borderColor: colors.surface }}
                >
                    {m.avatarUrl ? (
                        <Image source={{ uri: m.avatarUrl }} style={{ width: 32, height: 32, borderRadius: 16 }} />
                    ) : (
                        <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: colors.raised, alignItems: "center", justifyContent: "center" }}>
                            <T style={{ fontSize: 12, lineHeight: 16, fontWeight: "500" }}>{(m.name || m.username)[0].toUpperCase()}</T>
                        </View>
                    )}
                </Pressable>
            ))}
            {team.length > 5 && (
                <View style={{ marginLeft: -8, width: 36, height: 36, borderRadius: 18, borderWidth: 2, borderColor: colors.surface, backgroundColor: colors.raised, alignItems: "center", justifyContent: "center" }}>
                    <T style={{ fontSize: 12, lineHeight: 16, fontWeight: "500" }}>+{team.length - 5}</T>
                </View>
            )}
        </View>
    );
}

function OpenHq({ id, small }) {
    const navigation = useNavigation();
    return (
        <Pressable
            onPress={() => navigation.push("Hq", { id })}
            accessibilityRole="button"
            style={({ pressed }) => ({
                marginTop: small ? 0 : 16,
                alignSelf: "flex-start",
                minHeight: small ? 36 : 44,
                paddingHorizontal: small ? 16 : 20,
                borderRadius: 999,
                backgroundColor: pressed ? "#19c152" : HQ_GREEN,
                flexDirection: "row",
                alignItems: "center",
                gap: 8,
            })}
        >
            <T display style={{ color: colors.night, fontSize: small ? 14 : 15 }}>Open HQ</T>
            {!small && <ArrowRight size={18} color={colors.night} />}
        </Pressable>
    );
}

const card = { marginTop: 20, borderRadius: 16, borderWidth: 1, borderColor: colors.lineStrong, backgroundColor: colors.surface, padding: 16 };

export function FounderCard({ card: c }) {
    const { hq, team, stats, viewer, shippedCount } = c;
    const people = `${team.length} ${team.length === 1 ? "person" : "people"}`;
    return (
        <View style={card} accessibilityLabel={`${hq.name} HQ`}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
                <HqLogo hq={hq} />
                <View style={{ flex: 1, minWidth: 0 }}>
                    <T display style={{ fontSize: 16, lineHeight: 22 }} numberOfLines={1}>{hq.name}</T>
                    {!!hq.oneLiner && <T muted style={type.small} numberOfLines={1}>{hq.oneLiner}</T>}
                </View>
                {!!hq.stage && (
                    <View style={{ height: 24, paddingHorizontal: 8, borderRadius: 12, borderWidth: 1, borderColor: colors.lineStrong, justifyContent: "center" }}>
                        <T soft style={{ fontSize: 12, lineHeight: 16, fontWeight: "500" }}>{STAGES[hq.stage]}</T>
                    </View>
                )}
            </View>
            <View style={{ marginTop: 16, flexDirection: "row", alignItems: "center", gap: 12 }}>
                <Faces team={team} />
                <T soft style={type.small}>{people} · Build Week {hq.week}</T>
            </View>
            {viewer === "member" && stats && (
                <View style={{ marginTop: 16 }}>
                    <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 12 }}>
                        <T style={[type.small, { flexShrink: 1 }]} numberOfLines={1}>{hq.goal || "No goal set for this week"}</T>
                        <T muted style={type.small}>{stats.weekShipped}/{stats.weekTotal}</T>
                    </View>
                    <View style={{ marginTop: 8 }}>
                        <ProgressBar done={stats.weekShipped} total={stats.weekTotal} />
                    </View>
                </View>
            )}
            <T soft style={[type.small, { marginTop: 16 }]}>
                {viewer === "member" && stats ? (
                    <>
                        <T style={[type.small, { fontWeight: "700" }]}>{stats.open}</T> open · <T style={[type.small, { fontWeight: "700" }]}>{stats.inReview}</T> in review ·{" "}
                    </>
                ) : null}
                <T style={[type.small, { fontWeight: "700" }]}>{shippedCount}</T> shipped
            </T>
            {viewer === "member" && <OpenHq id={hq.id} />}
        </View>
    );
}

function BuildingAt({ card: c }) {
    return (
        <View style={[card, { marginTop: 12, padding: 12, flexDirection: "row", alignItems: "center", gap: 12 }]} accessibilityLabel={`Building at ${c.hq.name}`}>
            <HqLogo hq={c.hq} size={40} />
            <View style={{ flex: 1, minWidth: 0 }}>
                <T muted style={{ fontSize: 12, lineHeight: 16 }}>Building at</T>
                <T display numberOfLines={1}>
                    {c.hq.name}
                    {!!c.title && <T muted style={type.small}> · {c.title}</T>}
                </T>
            </View>
            {c.viewer === "member" && <OpenHq id={c.hq.id} small />}
        </View>
    );
}

function SetUp() {
    const navigation = useNavigation();
    return (
        <View style={[card, { borderColor: "rgba(31,214,92,0.4)" }]}>
            <T display style={{ fontSize: 16, lineHeight: 22 }}>Run your startup from here.</T>
            <T soft style={{ marginTop: 4 }}>Add your team, assign work, get a weekly report.</T>
            <Button title="Set up HQ" onPress={() => navigation.push("HqSetup")} style={{ marginTop: 16, alignSelf: "flex-start" }} />
        </View>
    );
}

export default function HqCards({ username, isMe, isFounder }) {
    const { data } = useLoad(() => api(`/users/${encodeURIComponent(username)}/hq`), [username]);
    if (!data) return null;
    const own = data.cards.find((c) => c.isOwner);
    const others = data.cards.filter((c) => !c.isOwner);
    return (
        <>
            {own ? <FounderCard card={own} /> : isMe && isFounder ? <SetUp /> : null}
            {others.map((c) => (
                <BuildingAt key={c.hq.id} card={c} />
            ))}
        </>
    );
}
