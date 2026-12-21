// The top 3 of the levels game (Search), at the top of the Home feed: a small podium that rises once when the
// feed opens (2nd, 1st, 3rd from left to right; number one gets a gold crown). Founders and Builders each have their own.
// Same as website/src/components/Leaders.jsx.
import React, { useState } from "react";
import { Animated, Pressable, View } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { api } from "../lib/api";
import { useAuth } from "../lib/auth";
import { useEntrance } from "../lib/motion";
import { colors, type } from "../lib/theme";
import { Crown } from "./icons";
import { levelColor } from "./RoleTag";
import { Avatar, Button, Chip, T, useLoad } from "./ui";

const ROLE = { founder: "Founders", builder: "Builders" };
// rank -> place from the left, block height, photo size, when it arrives, number colour
const SPOT = {
    1: { order: 1, block: 64, size: 52, d: 240, medal: colors.gold },
    2: { order: 0, block: 44, size: 40, d: 120, medal: colors.silver },
    3: { order: 2, block: 32, size: 40, d: 0, medal: colors.bronze },
};

function Step({ r }) {
    const navigation = useNavigation();
    const s = SPOT[r.rank];
    const rise = useEntrance(s.d, 520);
    const drop = useEntrance(s.d + 320, 460);
    const crown = useEntrance(760, 520);
    return (
        <View style={{ flex: 1, minWidth: 0, alignItems: "center", justifyContent: "flex-end" }}>
            <Animated.View style={{ alignItems: "center", maxWidth: "100%", opacity: drop, transform: [{ translateY: drop.interpolate({ inputRange: [0, 0.7, 1], outputRange: [-14, 2, 0] }) }, { scale: drop.interpolate({ inputRange: [0, 0.7, 1], outputRange: [0.85, 1.03, 1] }) }] }}>
                <Pressable onPress={() => navigation.push("Profile", { username: r.user.username })} accessibilityRole="link" accessibilityLabel={`Number ${r.rank}, ${r.user.name || r.user.username}, level ${r.level}, ${r.xp} points`} style={{ alignItems: "center", maxWidth: "100%" }}>
                    {r.rank === 1 && (
                        <Animated.View style={{ marginBottom: 4, opacity: crown, transform: [{ translateY: crown.interpolate({ inputRange: [0, 0.6, 1], outputRange: [6, -2, 0] }) }, { rotate: crown.interpolate({ inputRange: [0, 0.6, 1], outputRange: ["-14deg", "6deg", "0deg"] }) }, { scale: crown.interpolate({ inputRange: [0, 0.6, 1], outputRange: [0.4, 1.15, 1] }) }] }}>
                            <Crown size={18} color={colors.gold} />
                        </Animated.View>
                    )}
                    <View style={r.rank === 1 ? { borderRadius: 99, borderWidth: 2, borderColor: colors.gold, padding: 2 } : null}>
                        <Avatar user={r.user} size={s.size} />
                    </View>
                    <T style={[type.small, { marginTop: 4 }]} numberOfLines={1}>{r.user.name || r.user.username}</T>
                    <T muted style={type.xs} numberOfLines={1}>
                        <T style={[type.xs, { fontWeight: "500", color: levelColor(r.level) || colors.soft }]}>L{r.level}</T> · {r.xp} pts
                    </T>
                </Pressable>
            </Animated.View>
            <Animated.View style={{ marginTop: 8, width: "100%", height: s.block, transformOrigin: "bottom", transform: [{ scaleY: rise }], alignItems: "center", justifyContent: "center", borderTopLeftRadius: 8, borderTopRightRadius: 8, borderWidth: 1, borderBottomWidth: 0, borderColor: colors.lineStrong, backgroundColor: colors.raised }}>
                <T style={{ fontSize: 18, lineHeight: 24, fontWeight: "500", color: s.medal }}>{r.rank}</T>
            </Animated.View>
        </View>
    );
}

export default function Leaders() {
    const { user } = useAuth();
    const navigation = useNavigation();
    const list = useLoad(() => api("/play/leaders"), []);
    const [picked, setPicked] = useState(null);
    const d = list.data;
    const tracks = ["founder", "builder"].filter((t) => d?.[t]?.length);
    if (!tracks.length) return null;
    const mine = user.roles?.length === 1 ? user.roles[0] : "founder";
    const t = tracks.includes(picked) ? picked : tracks.includes(mine) ? mine : tracks[0];
    const rows = [...d[t]].sort((a, b) => SPOT[a.rank].order - SPOT[b.rank].order);
    return (
        <View style={{ borderBottomWidth: 1, borderBottomColor: colors.line, paddingHorizontal: 16, paddingTop: 16 }}>
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
                <T style={type.h3} accessibilityRole="header">Top {ROLE[t].toLowerCase()} in the game</T>
                <Button variant="quiet" title="Play" style={{ minHeight: 36, paddingHorizontal: 16 }} textStyle={type.small} onPress={() => navigation.navigate("Search")} />
            </View>
            {tracks.length > 1 && (
                <View style={{ flexDirection: "row", gap: 8, marginTop: 8 }}>
                    {tracks.map((x) => <Chip key={x} label={ROLE[x]} on={x === t} onPress={() => setPicked(x)} />)}
                </View>
            )}
            <View key={t} style={{ flexDirection: "row", alignItems: "flex-end", gap: 8, marginTop: 12, alignSelf: "center", width: "100%", maxWidth: 384 }}>
                {rows.map((r) => <Step key={r.rank} r={r} />)}
            </View>
        </View>
    );
}
