// Search tab (2026-12-21): first the levels game, then its ranking, then people to follow.
// Same as website/src/pages/app/Search.jsx. The game: each member plays the role on their profile (a switch
// for those who still have both, from before 2026-12-25). Three levels, Easy, Medium and Hard; a round is five situations, marked one by one on the server
// (web-backend routes/play.js). Four right passes the level and opens the next, and the level shows in the member's tag
// everywhere (RoleTag). Points: the best passed round on each level.
import React, { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Animated, Easing, Pressable, ScrollView, TextInput, View } from "react-native";
import { api } from "../lib/api";
import { useAuth } from "../lib/auth";
import * as haptics from "../lib/haptics";
import { EASE, useEntrance, useStill } from "../lib/motion";
import { colors, radius, type } from "../lib/theme";
import Dot from "../components/Dot";
import { Check, Flame, Lock, Search as SearchIcon, Trophy, X } from "../components/icons";
import RoleTag, { levelColor, TagLine } from "../components/RoleTag";
import TopBar from "../components/TopBar";
import { Avatar, Button, Chip, Empty, ErrorState, FormError, Screen, Skeleton, T, useLoad } from "../components/ui";

const LEVELS = [[1, "Easy"], [2, "Medium"], [3, "Hard"]];
const MAX = 360; // the most points one role can have (60 + 120 + 180)
const ROLE = { founder: "Founder", builder: "Builder" };
const MEDAL = { 1: colors.gold, 2: colors.silver, 3: colors.bronze };
const any = (list) => list[Math.floor(Math.random() * list.length)];

const SAY = {
    map: ["Five situations. Four right and the level is yours.", "New situations every round. No peeking at last time.", "Answer fast for bonus points. Think first, though."],
    right: ["Exactly that.", "Spot on.", "You have done this before.", "Correct. I am taking notes."],
    wrong: ["Close. Read the why.", "Not this one. Happens to the best.", "Now you know. That is the point."],
    pass: ["Level done. Your tag just changed.", "Passed. Everyone can see it now."],
    fail: ["Not this time. New situations are waiting.", "Almost. Try a fresh set."],
};
const POSE = {
    map: { eyes: "determined", arms: "hips" },
    right: { eyes: "happy", mouth: "grin", arms: "up" },
    wrong: { eyes: "worried", sweat: true },
    pass: { eyes: "star", mouth: "grin", blush: true, mark: "spark", arms: "up" },
    fail: { eyes: "sad", arms: "down" },
};

function Rise({ children, style }) {
    const v = useEntrance(0, 300);
    return <Animated.View style={[style, { opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [8, 0] }) }] }]}>{children}</Animated.View>;
}

function Says({ pose, line }) {
    return (
        <View style={{ flexDirection: "row", alignItems: "flex-end", gap: 8, flexShrink: 1 }}>
            <Dot pose={pose} px={2.5} />
            {!!line && (
                <Rise key={line} style={{ flexShrink: 1, marginBottom: 12, borderRadius: 12, borderBottomLeftRadius: 4, borderWidth: 1, borderColor: colors.lineStrong, backgroundColor: colors.raised, paddingHorizontal: 12, paddingVertical: 8 }}>
                    <T soft style={type.small}>{line}</T>
                </Rise>
            )}
        </View>
    );
}

// Little green and gold squares bursting out of a passed level, like pieces of Dot.
function Bit({ i }) {
    const v = useEntrance((i % 4) * 40, 900);
    const a = (i / 14) * Math.PI * 2;
    const r = 46 + (i % 3) * 18;
    return (
        <Animated.View
            style={{
                position: "absolute",
                left: 45,
                top: 45,
                width: 6,
                height: 6,
                backgroundColor: i % 3 === 0 ? colors.gold : colors.go,
                opacity: v.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }),
                transform: [
                    { translateX: v.interpolate({ inputRange: [0, 1], outputRange: [0, Math.cos(a) * r] }) },
                    { translateY: v.interpolate({ inputRange: [0, 1], outputRange: [0, Math.sin(a) * r] }) },
                    { scale: v.interpolate({ inputRange: [0, 1], outputRange: [1, 0.4] }) },
                ],
            }}
        />
    );
}
function Burst() {
    const still = useStill();
    if (still) return null;
    return (
        <View pointerEvents="none" style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }}>
            {Array.from({ length: 14 }, (_, i) => <Bit key={i} i={i} />)}
        </View>
    );
}

// ---------- the levels ----------
function LevelMap({ info, track, onTrack, onPlay, busy, error }) {
    const done = info.levels[track] || 0;
    const best = info.best[track] || {};
    const xp = info.xp[track] || 0;
    const [chosen, setChosen] = useState(null);
    const level = chosen && chosen <= done + 1 ? chosen : Math.min(done + 1, 3);
    const [line] = useState(() => any(SAY.map));
    return (
        <>
            {info.tracks.length > 1 && (
                <View style={{ flexDirection: "row", gap: 8, marginTop: 16 }}>
                    {info.tracks.map((t) => (
                        <Chip key={t} label={`${ROLE[t]} game`} on={t === track} onPress={() => { onTrack(t); setChosen(null); }} />
                    ))}
                </View>
            )}
            <View style={{ marginTop: 16 }}>
                <View style={{ flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", marginBottom: 8 }}>
                    <T soft style={type.small}>
                        <T style={[type.small, { fontWeight: "500" }]}>{xp}</T> points
                    </T>
                    <T muted style={type.small}>most is {MAX}</T>
                </View>
                <View style={{ height: 6, borderRadius: 6, backgroundColor: colors.raised, overflow: "hidden" }} accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: MAX, now: xp }}>
                    <View style={{ height: 6, width: `${Math.min(1, xp / MAX) * 100}%`, borderRadius: 6, backgroundColor: colors.go }} />
                </View>
            </View>
            <View style={{ flexDirection: "row", gap: 8, marginTop: 16 }}>
                {LEVELS.map(([n, name]) => {
                    const passed = n <= done;
                    const open = n <= done + 1;
                    const on = n === level;
                    return (
                        <Pressable
                            key={n}
                            disabled={!open}
                            onPress={() => { haptics.tap(); setChosen(n); }}
                            accessibilityRole="button"
                            accessibilityState={{ selected: on, disabled: !open }}
                            accessibilityLabel={`Level ${n}, ${name}${passed ? ", passed" : open ? "" : ", locked"}`}
                            style={{ flex: 1, padding: 12, borderRadius: radius.card, borderWidth: 1, borderColor: on ? colors.ink : colors.lineStrong, backgroundColor: on ? colors.raised : "transparent", opacity: open ? 1 : 0.6 }}
                        >
                            <T style={{ fontSize: 24, lineHeight: 28, fontWeight: "500", color: open ? levelColor(n) || colors.ink : colors.muted }}>L{n}</T>
                            <T soft style={[type.small, { marginTop: 4 }]}>{name}</T>
                            <View style={{ flexDirection: "row", alignItems: "center", gap: 4, marginTop: 12 }}>
                                {passed ? (
                                    <>
                                        <Check size={14} color={colors.go} />
                                        <T muted style={type.xs}>Best {best[n]?.points || 0}</T>
                                    </>
                                ) : open ? (
                                    <T muted style={type.xs}>Open</T>
                                ) : (
                                    <>
                                        <Lock size={13} color={colors.muted} />
                                        <T muted style={type.xs}>Pass L{n - 1}</T>
                                    </>
                                )}
                            </View>
                        </Pressable>
                    );
                })}
            </View>
            <View style={{ marginTop: 16 }}>
                <Says pose={POSE.map} line={line} />
            </View>
            <Button size="lg" style={{ marginTop: 12 }} title={busy ? "Starting…" : done >= level ? `Play level ${level} again` : `Play level ${level}`} busy={busy} onPress={() => onPlay(track, level)} />
            <FormError>{error}</FormError>
        </>
    );
}

// The speed bonus running out over the round's seconds: a gold bar that slides out to the left.
function Drain({ seconds }) {
    const still = useStill();
    const [width, setWidth] = useState(0);
    const v = useRef(new Animated.Value(0)).current;
    useEffect(() => {
        if (!width || still) return;
        const a = Animated.timing(v, { toValue: 1, duration: seconds * 1000, easing: Easing.linear, useNativeDriver: true });
        a.start();
        return () => a.stop();
    }, [width, still]);
    return (
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginTop: 12 }}>
            <T muted style={type.xs}>Speed bonus</T>
            <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={{ flex: 1, height: 4, borderRadius: 4, backgroundColor: colors.raised, overflow: "hidden" }}>
                <Animated.View style={{ width: "100%", height: 4, borderRadius: 4, backgroundColor: "rgba(240,191,69,0.7)", transform: [{ translateX: v.interpolate({ inputRange: [0, 1], outputRange: [0, -width] }) }] }} />
            </View>
        </View>
    );
}

function Option({ text, i, mark, picked, onPress }) {
    const shake = useRef(new Animated.Value(0)).current;
    const right = !!mark && i === mark.correct;
    const wrongPick = !!mark && i === mark.pick && !right;
    useEffect(() => {
        if (wrongPick) Animated.sequence([-4, 4, 0].map((x) => Animated.timing(shake, { toValue: x, duration: 80, easing: EASE, useNativeDriver: true }))).start();
    }, [wrongPick]);
    const border = right ? colors.go : wrongPick ? colors.alert : mark ? colors.line : picked === i ? colors.ink : colors.lineStrong;
    return (
        <Animated.View style={{ transform: [{ translateX: shake }] }}>
            <Pressable
                onPress={onPress}
                disabled={!!mark || picked !== null}
                accessibilityRole="button"
                accessibilityState={{ selected: mark ? mark.pick === i : picked === i }}
                style={({ pressed }) => ({
                    minHeight: 48,
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 12,
                    paddingHorizontal: 12,
                    paddingVertical: 12,
                    borderRadius: radius.card,
                    borderWidth: 1,
                    borderColor: border,
                    backgroundColor: right ? "rgba(0,222,98,0.1)" : pressed || picked === i ? colors.raised : "transparent",
                })}
            >
                <View style={{ width: 28, height: 28, borderRadius: 14, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: right ? colors.go : wrongPick ? colors.alert : colors.lineStrong, backgroundColor: right ? colors.go : wrongPick ? colors.alert : "transparent" }}>
                    {right ? <Check size={15} strokeWidth={2.5} color={colors.onGo} /> : wrongPick ? <X size={15} strokeWidth={2.5} color={colors.night} /> : <T muted style={type.xs}>{"ABCD"[i]}</T>}
                </View>
                <T style={{ flex: 1, color: mark && !right && !wrongPick ? colors.muted : colors.ink }}>{text}</T>
                {picked === i && <ActivityIndicator size="small" color={colors.go} />}
            </Pressable>
        </Animated.View>
    );
}

// ---------- a round ----------
function Round({ round, onDone, toTop }) {
    const [at, setAt] = useState(0);
    const [marks, setMarks] = useState([]); // { pick, right, correct, why }
    const [picked, setPicked] = useState(null);
    const [error, setError] = useState("");
    const [line, setLine] = useState(null);
    const q = round.questions[at];
    const mark = marks[at];
    let streak = 0;
    for (let i = marks.length - 1; i >= 0 && marks[i].right; i--) streak++;

    const choose = async (i) => {
        if (picked !== null || mark) return;
        haptics.tap();
        setPicked(i);
        setError("");
        try {
            const d = await api(`/play/${round.id}/answer`, { method: "POST", body: { pick: i } });
            if (d.right) haptics.success();
            else haptics.warn();
            setMarks((m) => [...m, { pick: i, ...d }]);
            setLine(any(d.right ? SAY.right : SAY.wrong));
            if (d.result) round.result = d.result;
        } catch (e) {
            setError(e.message);
        } finally {
            setPicked(null);
        }
    };
    const go = () => {
        if (round.result) return onDone(round.result);
        setAt(at + 1);
        setLine(null);
        toTop();
    };
    return (
        <View style={{ marginTop: 16 }}>
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", minHeight: 20 }}>
                <T soft style={type.small}>
                    <T style={[type.small, { fontWeight: "500", color: levelColor(round.level) || colors.ink }]}>L{round.level}</T> · {LEVELS[round.level - 1][1]}
                </T>
                {streak >= 2 && (
                    <Rise key={streak} style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
                        <Flame size={15} color={colors.go} />
                        <T style={[type.small, { color: colors.go }]}>{streak} in a row</T>
                    </Rise>
                )}
            </View>
            <View style={{ flexDirection: "row", gap: 6, marginTop: 8 }} accessible accessibilityLabel={`${marks.filter((m) => m.right).length} right so far`}>
                {round.questions.map((_, i) => (
                    <View key={i} style={{ flex: 1, height: 6, borderRadius: 6, backgroundColor: marks[i] ? (marks[i].right ? colors.go : colors.alert) : i === at ? colors.ink : colors.raised }} />
                ))}
            </View>
            <Drain seconds={round.seconds} />
            <Rise key={at} style={{ marginTop: 20 }}>
                <T muted style={type.small}>Situation {at + 1} of {round.questions.length}</T>
                <T style={{ marginTop: 4, fontSize: 17, lineHeight: 24 }}>{q.ask}</T>
                <View style={{ gap: 8, marginTop: 16 }}>
                    {q.options.map((o, i) => <Option key={i} text={o} i={i} mark={mark} picked={picked} onPress={() => choose(i)} />)}
                </View>
                <FormError>{error}</FormError>
                {mark && (
                    <Rise style={{ marginTop: 16 }}>
                        <Says pose={mark.right ? POSE.right : POSE.wrong} line={line} />
                        <T soft style={{ marginTop: 8 }} accessibilityLiveRegion="polite">
                            <T style={{ fontWeight: "500", color: mark.right ? colors.go : colors.alert }}>{mark.right ? "Right." : "Not quite."}</T> {mark.why}
                        </T>
                        <Button size="lg" style={{ marginTop: 16 }} title={round.result ? "See result" : "Next"} onPress={go} />
                    </Rise>
                )}
            </Rise>
        </View>
    );
}

// ---------- the result ----------
function Result({ res, user, onNext, onAgain, onBack }) {
    const [line] = useState(() => any(res.passed ? SAY.pass : SAY.fail));
    const tagUser = { ...user, levels: { ...user.levels, [res.track]: res.level } };
    const boxes = [
        ["This round", `${res.points}`, !res.passed ? "pass to count" : res.bonus ? `incl. ${res.bonus} for speed` : "points"],
        ["Your points", `${res.xp}`, res.gained > 0 ? `+${res.gained}` : "best rounds count"],
        ["Ranking", res.place ? `#${res.place.rank}` : "–", res.place ? `${ROLE[res.track]}s` : "pass a level"],
    ];
    return (
        <Rise style={{ marginTop: 16 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 16 }}>
                <View style={{ width: 96, height: 96, borderRadius: 16, borderWidth: 1, borderColor: colors.lineStrong, backgroundColor: colors.raised, alignItems: "center", justifyContent: "center" }}>
                    {res.newLevel > 0 && <Burst />}
                    <T display style={{ fontSize: 30, lineHeight: 36 }}>
                        {res.right}
                        <T muted style={{ fontSize: 18 }}>/{res.of}</T>
                    </T>
                </View>
                <View style={{ flex: 1, minWidth: 0 }} accessibilityLiveRegion="polite">
                    <T style={[type.h2, !res.passed && { color: colors.soft }]}>{res.passed ? `Level ${res.played} passed` : `${res.pass} right passes the level`}</T>
                    {res.newLevel > 0 && (
                        <T muted style={[type.small, { marginTop: 4 }]}>
                            Your tag now says <T soft style={type.small}><RoleTag user={tagUser} /></T>
                        </T>
                    )}
                    {!res.passed && <T muted style={[type.small, { marginTop: 4 }]}>The next round brings new situations.</T>}
                </View>
            </View>
            <View style={{ flexDirection: "row", gap: 8, marginTop: 20 }}>
                {boxes.map(([k, v, s]) => (
                    <View key={k} style={{ flex: 1, alignItems: "center", borderRadius: radius.card, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface, paddingHorizontal: 8, paddingVertical: 12 }}>
                        <T muted style={type.xs}>{k}</T>
                        <T display style={{ fontSize: 20, lineHeight: 26, marginTop: 4 }}>{v}</T>
                        <T style={[type.xs, { marginTop: 2, textAlign: "center", color: s.startsWith("+") ? colors.go : colors.muted }]}>{s}</T>
                    </View>
                ))}
            </View>
            <View style={{ marginTop: 20 }}>
                <Says pose={res.passed ? POSE.pass : POSE.fail} line={line} />
            </View>
            <View style={{ gap: 8, marginTop: 12 }}>
                {res.passed && res.played < 3 ? (
                    <>
                        <Button size="lg" title={`Play level ${res.played + 1}`} onPress={() => onNext(res.played + 1)} />
                        <Button variant="quiet" title="Play again" onPress={onAgain} />
                    </>
                ) : (
                    <Button size="lg" title="Play again" onPress={onAgain} />
                )}
                <Button variant="text" style={{ alignSelf: "center", minHeight: 44 }} title="All levels" onPress={onBack} />
            </View>
        </Rise>
    );
}

function LevelGame({ onScore, toTop }) {
    const { user, setUser } = useAuth();
    const info = useLoad(() => api("/play"), []);
    const [track, setTrack] = useState(null);
    const [round, setRound] = useState(null);
    const [res, setRes] = useState(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const d = info.data;
    const t = track && d?.tracks.includes(track) ? track : d?.tracks[0];

    const play = async (tr, level) => {
        haptics.tap();
        setBusy(true);
        setError("");
        try {
            const r = await api("/play/start", { method: "POST", body: { track: tr, level } });
            setRes(null);
            setRound(r);
            toTop();
        } catch (e) {
            setError(e.message);
            if (res) setRes(null); // back to the levels, where the error shows
        } finally {
            setBusy(false);
        }
    };
    const done = (result) => {
        if (result.newLevel > 0) haptics.success();
        setRes({ ...result, track: round.track, played: round.level });
        setRound(null);
        // the new level shows in your own tag at once; the lists catch up on their next load
        setUser({ ...user, levels: { ...user.levels, [round.track]: result.level } });
        const was = d.best[round.track]?.[round.level] || {};
        info.set({
            ...d,
            levels: { ...d.levels, [round.track]: result.level },
            xp: { ...d.xp, [round.track]: result.xp },
            best: { ...d.best, [round.track]: { ...d.best[round.track], [round.level]: { ...was, points: Math.max(result.passed ? result.points : 0, was.points || 0) } } },
        });
        onScore(round.track);
        toTop();
    };

    return (
        <View style={{ borderBottomWidth: 1, borderBottomColor: colors.line, paddingHorizontal: 16, paddingVertical: 20 }}>
            <View style={{ flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", gap: 12 }}>
                <View style={{ flex: 1 }}>
                    <T style={type.h2} accessibilityRole="header">Level up</T>
                    <T muted style={[type.small, { marginTop: 2 }]}>{t ? `The ${ROLE[t].toLowerCase()} game: real situations from any industry` : "Situations from any industry"}</T>
                </View>
                <View style={{ marginTop: 4 }}>
                    <Trophy size={20} color={colors.gold} />
                </View>
            </View>
            {info.error ? (
                <ErrorState error={info.error} onRetry={info.retry} />
            ) : !d ? (
                <View style={{ flexDirection: "row", gap: 8, marginTop: 16 }}>
                    {[0, 1, 2].map((i) => <View key={i} style={{ flex: 1, height: 96, borderRadius: radius.card, backgroundColor: colors.surface }} />)}
                </View>
            ) : !t ? (
                <Empty title="Pick a role first">The game follows the role on your profile: Founder or Builder. Choose it in Settings.</Empty>
            ) : round ? (
                <Round key={round.id} round={round} onDone={done} toTop={toTop} />
            ) : res ? (
                <Result res={res} user={user} onNext={(l) => play(res.track, l)} onAgain={() => play(res.track, res.played)} onBack={() => setRes(null)} />
            ) : (
                <LevelMap info={d} track={t} onTrack={setTrack} onPlay={play} busy={busy} error={error} />
            )}
        </View>
    );
}

// ---------- the ranking ----------
function RankRow({ r, me, navigation }) {
    const body = (
        <>
            <T style={{ width: 24, textAlign: "center", fontWeight: "500", color: MEDAL[r.rank] || colors.muted }}>{r.rank}</T>
            {r.user ? (
                <>
                    <Avatar user={r.user} size={36} />
                    <View style={{ flex: 1, minWidth: 0 }}>
                        <T numberOfLines={1}>
                            {r.user.name || r.user.username}
                            {me && <T muted> (you)</T>}
                        </T>
                        <T muted style={type.xs} numberOfLines={1}>
                            <RoleTag user={r.user} />
                        </T>
                    </View>
                </>
            ) : (
                <T style={{ flex: 1 }}>You</T>
            )}
            <T soft style={type.small}>
                {r.xp}
                <T muted style={type.small}> pts</T>
            </T>
        </>
    );
    const style = { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 16, paddingVertical: 10, backgroundColor: me ? colors.surface : "transparent" };
    return r.user ? (
        <Pressable onPress={() => navigation.push("Profile", { username: r.user.username })} accessibilityRole="link" style={style}>
            {body}
        </Pressable>
    ) : (
        <View style={style}>{body}</View>
    );
}

function Ranking({ initial, version, myId, navigation }) {
    const [picked, setPicked] = useState(null);
    const track = picked || initial;
    const board = useLoad(() => api(`/play/board?track=${track}`), [track, version]);
    const b = board.data?.track === track ? board.data : null;
    const inTop = b?.top.some((r) => r.user?.id === myId);
    return (
        <View style={{ borderBottomWidth: 1, borderBottomColor: colors.line, paddingVertical: 20 }}>
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8, paddingHorizontal: 16 }}>
                <T style={type.h2} accessibilityRole="header">Ranking</T>
                <View style={{ flexDirection: "row", gap: 8 }}>
                    {["founder", "builder"].map((t) => <Chip key={t} label={`${ROLE[t]}s`} on={t === track} onPress={() => setPicked(t)} />)}
                </View>
            </View>
            {board.error ? (
                <ErrorState error={board.error} onRetry={board.retry} />
            ) : !b ? (
                <Skeleton count={3} lines={1} />
            ) : !b.top.length ? (
                <Empty title="Nobody on the board yet">Pass level 1 of the {ROLE[track].toLowerCase()} game to be first.</Empty>
            ) : (
                <>
                    <T muted style={[type.small, { paddingHorizontal: 16, marginTop: 4, marginBottom: 8 }]}>
                        {b.players} {b.players === 1 ? "player" : "players"} · best rounds on each level count
                    </T>
                    {b.top.map((r) => <RankRow key={r.rank} r={r} me={r.user?.id === myId} navigation={navigation} />)}
                    {b.me && !inTop && (
                        <>
                            <T muted style={{ paddingHorizontal: 24 }} accessibilityElementsHidden importantForAccessibility="no">
                                ⋮
                            </T>
                            <RankRow r={{ ...b.me, user: null }} me navigation={navigation} />
                        </>
                    )}
                </>
            )}
        </View>
    );
}

// ---------- people ----------
function PersonRow({ u, navigation }) {
    const [following, setFollowing] = useState(!!u.following);
    const [busy, setBusy] = useState(false);
    const toggle = async () => {
        haptics.tap();
        setBusy(true);
        setFollowing(!following);
        try {
            await api(`/users/${u.username}/follow`, { method: following ? "DELETE" : "POST" });
        } catch {
            setFollowing(following);
        } finally {
            setBusy(false);
        }
    };
    return (
        <View style={{ flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.line }}>
            <Pressable onPress={() => navigation.push("Profile", { username: u.username })} accessibilityRole="link" style={{ flex: 1, minWidth: 0, flexDirection: "row", alignItems: "center", gap: 12 }}>
                <Avatar user={u} size={44} />
                <View style={{ flex: 1, minWidth: 0 }}>
                    <T numberOfLines={1}>{u.name || u.username}</T>
                    <T muted style={type.small} numberOfLines={1}>
                        <TagLine user={u} parts={[u.place]} />
                    </T>
                    {!!u.line && <T soft style={type.small} numberOfLines={1}>{u.line}</T>}
                </View>
            </Pressable>
            <Button variant={following ? "quiet" : "go"} title={following ? "Following" : "Follow"} disabled={busy} onPress={toggle} style={{ minHeight: 36, paddingHorizontal: 16 }} textStyle={type.small} />
        </View>
    );
}

function People({ navigation }) {
    const [q, setQ] = useState("");
    const [focus, setFocus] = useState(false);
    const [found, setFound] = useState({ q: "", people: null, error: null });
    const suggested = useLoad(() => api("/users/suggested"), []);
    const term = q.trim();
    useEffect(() => {
        if (term.length < 2) return;
        let live = true;
        const t = setTimeout(() => {
            api(`/users/search?q=${encodeURIComponent(term)}`).then(
                (d) => live && setFound({ q: term, people: d.people, error: null }),
                (error) => live && setFound({ q: term, people: [], error }),
            );
        }, 250);
        return () => {
            live = false;
            clearTimeout(t);
        };
    }, [term]);
    const searching = term.length >= 2;
    const list = searching ? (found.q === term ? found.people : null) : suggested.data?.people;
    return (
        <View style={{ paddingVertical: 20 }}>
            <T style={[type.h2, { paddingHorizontal: 16 }]} accessibilityRole="header">People to follow</T>
            <View style={{ marginHorizontal: 16, marginTop: 12, flexDirection: "row", alignItems: "center", gap: 8, minHeight: 44, paddingHorizontal: 12, borderRadius: radius.field, borderWidth: 1, borderColor: focus ? colors.go : colors.lineStrong, backgroundColor: colors.night }}>
                <SearchIcon size={18} color={colors.muted} />
                <TextInput
                    value={q}
                    onChangeText={setQ}
                    maxLength={60}
                    placeholder="Name, college, city, startup or skill"
                    placeholderTextColor={colors.placeholder}
                    accessibilityLabel="Search people"
                    returnKeyType="search"
                    autoCorrect={false}
                    onFocus={() => setFocus(true)}
                    onBlur={() => setFocus(false)}
                    maxFontSizeMultiplier={1.2}
                    style={{ flex: 1, paddingVertical: 8, color: colors.ink, fontSize: 14, lineHeight: 20 }}
                />
                {!!q && (
                    <Pressable onPress={() => setQ("")} accessibilityRole="button" accessibilityLabel="Clear search" hitSlop={12}>
                        <X size={16} color={colors.muted} />
                    </Pressable>
                )}
            </View>
            <T muted style={[type.small, { paddingHorizontal: 16, marginTop: 12 }]} accessibilityLiveRegion="polite">
                {searching ? (list ? `${list.length === 20 ? "20 or more" : list.length} ${list.length === 1 ? "person" : "people"}` : "Searching") : "Suggested for you"}
            </T>
            {found.error && searching ? (
                <ErrorState error={found.error} />
            ) : !list ? (
                <Skeleton count={3} lines={2} />
            ) : !list.length ? (
                <Empty title={searching ? "No one found" : "You follow everyone we would suggest"}>{searching ? "Try a first name, a college or a skill." : "Search for someone by name above."}</Empty>
            ) : (
                <View style={{ marginTop: 4 }}>{list.map((u) => <PersonRow key={u.id} u={u} navigation={navigation} />)}</View>
            )}
        </View>
    );
}

export default function Search({ navigation }) {
    const { user } = useAuth();
    const [version, setVersion] = useState(0);
    const [rankTrack, setRankTrack] = useState(user.roles?.includes("founder") ? "founder" : "builder");
    const scroll = useRef(null);
    const toTop = () => scroll.current?.scrollTo({ y: 0, animated: true });
    return (
        <Screen header={<TopBar title="Search" />}>
            <ScrollView ref={scroll} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" contentContainerStyle={{ paddingBottom: 24 }}>
                <LevelGame toTop={toTop} onScore={(t) => { setRankTrack(t); setVersion((v) => v + 1); }} />
                <Ranking key={rankTrack} initial={rankTrack} version={version} myId={user.id} navigation={navigation} />
                <People navigation={navigation} />
            </ScrollView>
        </Screen>
    );
}
