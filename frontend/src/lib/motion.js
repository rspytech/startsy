// Small shared animation helpers. Everything stands still when the phone's "Remove animations" is on.
import { useEffect, useRef, useState } from "react";
import { AccessibilityInfo, Animated, Easing } from "react-native";

export const EASE = Easing.bezier(0.22, 1, 0.36, 1); // the website's --ease-out-quint

export function useStill() {
    const [still, setStill] = useState(false);
    useEffect(() => {
        AccessibilityInfo.isReduceMotionEnabled().then(setStill, () => {});
        const sub = AccessibilityInfo.addEventListener("reduceMotionChanged", setStill);
        return () => sub.remove();
    }, []);
    return still;
}

// A value that goes from 0 to 1 once, after `delay` ms.
export function useEntrance(delay = 0, duration = 460) {
    const v = useRef(new Animated.Value(0)).current;
    useEffect(() => {
        const a = Animated.timing(v, { toValue: 1, duration, delay, easing: EASE, useNativeDriver: true });
        a.start();
        return () => a.stop();
    }, []);
    return v;
}
