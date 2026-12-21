// The login screen's moment: the word "startsy" rises letter by letter, Dot hops across it and lands as its full
// stop. Then he stays and follows what you do. mood: "idle" | "email" | "password" | "peek" | "busy" | "error" |
// "happy"; look: -1..1, where you are in the email. Tap him and he jumps. With reduced motion he just stands there.
import React, { useEffect, useRef, useState } from "react";
import { AccessibilityInfo, Animated, Easing, Pressable, View } from "react-native";
import { fonts } from "../lib/theme";
import * as haptics from "../lib/haptics";
import Dot, { dotPx } from "./Dot";
import { T } from "./ui";

const WORD = [..."startsy"];
const PX = dotPx(3);
const BODY = 14; // grid columns left of his body
const HOPS = [0, 2, 4]; // the letters he touches on his way
const up = Easing.out(Easing.quad);
const down = Easing.in(Easing.quad);
const smooth = Easing.bezier(0.22, 1, 0.36, 1);

const MOOD = {
    idle: {},
    email: { lookY: 1 },
    password: { eyes: "shut", arms: "up" },
    peek: { eyes: "wide", mouth: "o" },
    busy: { eyes: "determined" },
    error: { eyes: "worried", mouth: "wavy", sweat: true },
    happy: { eyes: "star", mouth: "grin", arms: "up" },
};
const POKES = [{ eyes: "happy", arms: "up" }, { eyes: "wink", arms: "thumb" }, { eyes: "heart", mark: "heart" }, { eyes: "dizzy" }];

export default function DotWordmark({ mood = "idle", look = 0 }) {
    const letters = useRef(WORD.map(() => new Animated.Value(0))).current;
    const dips = useRef(WORD.map(() => new Animated.Value(0))).current;
    const x = useRef(new Animated.Value(0)).current;
    const y = useRef(new Animated.Value(0)).current;
    const [spots, setSpots] = useState({}); // where each letter is, measured once
    const [pose, setPose] = useState({ air: true, eyes: "happy" });
    const [landed, setLanded] = useState(false);
    const [still, setStill] = useState(null); // reduced motion, once known
    const [frame, setFrame] = useState(0);
    const poked = useRef(0);

    useEffect(() => {
        AccessibilityInfo.isReduceMotionEnabled().then(setStill, () => setStill(false));
    }, []);

    const measured = Object.keys(spots).length === WORD.length;
    useEffect(() => {
        if (!measured || still === null) return;
        if (still) {
            letters.forEach((l) => l.setValue(1));
            setPose({});
            setLanded(true);
            return;
        }
        const end = spots[WORD.length - 1].x + spots[WORD.length - 1].width;
        // x = 0 is his place after the word; every stop is measured back from there.
        const stops = HOPS.map((i) => spots[i].x + spots[i].width / 2 - end - 5 * PX);
        const TOP = -10 * PX; // standing on top of the small letters
        const hop = (toX, toY, ms, high) =>
            Animated.parallel([
                Animated.timing(x, { toValue: toX, duration: ms, easing: Easing.linear, useNativeDriver: true }),
                Animated.sequence([
                    Animated.timing(y, { toValue: high, duration: ms / 2, easing: up, useNativeDriver: true }),
                    Animated.timing(y, { toValue: toY, duration: ms / 2, easing: down, useNativeDriver: true }),
                ]),
            ]);
        const dip = (i) =>
            Animated.sequence([
                Animated.timing(dips[i], { toValue: 4, duration: 70, useNativeDriver: true }),
                Animated.timing(dips[i], { toValue: 0, duration: 220, easing: smooth, useNativeDriver: true }),
            ]).start();
        x.setValue(stops[0] - 40 * PX);
        y.setValue(TOP);
        let live = true;
        const timers = [];
        const play = (anim) => new Promise((r) => anim.start(({ finished }) => finished && live && r()));
        Animated.stagger(45, letters.map((l) => Animated.timing(l, { toValue: 1, duration: 380, easing: smooth, useNativeDriver: true }))).start();
        (async () => {
            await play(Animated.delay(260));
            for (let k = 0; k < stops.length; k++) {
                setPose({ air: true, eyes: "happy", sq: 0.3 });
                await play(hop(stops[k], TOP, 300, TOP - 12 * PX));
                setPose({ sq: -0.3, eyes: "happy" });
                dip(HOPS[k]);
                await play(Animated.delay(60));
            }
            setPose({ air: true, eyes: "wide", arms: "up" });
            await play(hop(0, 0, 420, TOP - 14 * PX));
            setPose({ sq: -1, eyes: "shut" }); // lands flat
            haptics.press();
            await play(Animated.delay(110));
            setPose({ sq: 0.3, eyes: "happy" });
            await play(Animated.delay(90));
            setPose({ eyes: "happy", arms: "up" });
            timers.push(setTimeout(() => { setPose({}); setLanded(true); }, 700));
        })();
        return () => {
            live = false;
            timers.forEach(clearTimeout);
            x.stopAnimation();
            y.stopAnimation();
        };
    }, [measured, still]);

    // A blink now and then; marching on the spot while the server answers.
    useEffect(() => {
        if (!landed || still) return;
        if (mood === "busy") {
            const t = setInterval(() => setFrame((f) => f + 1), 130);
            return () => clearInterval(t);
        }
        let t;
        const blink = () => {
            setFrame(-1);
            setTimeout(() => setFrame(0), 130);
            t = setTimeout(blink, 2600 + Math.random() * 2600);
        };
        t = setTimeout(blink, 1800);
        return () => clearTimeout(t);
    }, [landed, still, mood]);

    const jump = (high = 8) =>
        !still &&
        Animated.sequence([
            Animated.timing(y, { toValue: -high * PX, duration: 170, easing: up, useNativeDriver: true }),
            Animated.timing(y, { toValue: 0, duration: 170, easing: down, useNativeDriver: true }),
        ]).start();
    useEffect(() => {
        if (landed && mood === "happy") jump(10);
        if (landed && mood === "error" && !still)
            Animated.sequence([-4, 4, -3, 0].map((v) => Animated.timing(x, { toValue: v, duration: 60, useNativeDriver: true }))).start();
    }, [mood, landed]);

    const [poke, setPoke] = useState(null);
    useEffect(() => {
        if (!poke) return;
        const t = setTimeout(() => setPoke(null), 900);
        return () => clearTimeout(t);
    }, [poke]);
    const onPoke = () => {
        if (!landed) return;
        haptics.press();
        setPoke({ ...POKES[poked.current++ % POKES.length] });
        jump();
    };

    const now = !landed
        ? pose
        : poke || {
              ...MOOD[mood],
              ...(mood === "email" && { look: Math.round(look) }),
              ...(mood === "busy" && { walk: frame }),
              ...(frame === -1 && mood !== "password" && { blink: true }),
          };
    return (
        <View style={{ flexDirection: "row", alignSelf: "center", height: 100, alignItems: "flex-end" }} accessible accessibilityRole="header" accessibilityLabel="startsy">
            {WORD.map((c, i) => (
                <Animated.View
                    key={i}
                    onLayout={(e) => {
                        const { x: left, width } = e.nativeEvent.layout;
                        setSpots((s) => (s[i] ? s : { ...s, [i]: { x: left, width } }));
                    }}
                    style={{ opacity: letters[i], transform: [{ translateY: Animated.add(dips[i], letters[i].interpolate({ inputRange: [0, 1], outputRange: [18, 0] })) }] }}
                >
                    <T maxFontSizeMultiplier={1} style={{ fontFamily: fonts.display, fontSize: 52, lineHeight: 64 }}>
                        {c}
                    </T>
                </Animated.View>
            ))}
            {/* The sprite is wider than his body; the margins make room for the body only. */}
            <Animated.View style={{ width: 11 * PX, marginLeft: 8, marginBottom: 11, opacity: measured ? 1 : 0, transform: [{ translateX: x }, { translateY: y }] }}>
                <Pressable onPress={onPoke} hitSlop={8} style={{ marginLeft: -BODY * PX, width: 32 * PX }}>
                    <Dot pose={now} px={PX} />
                </Pressable>
            </Animated.View>
        </View>
    );
}
