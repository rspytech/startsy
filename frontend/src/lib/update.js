// Is there a newer startsy? Two kinds:
//   "apk"     the owner put a newer version in Admin -> App on startsy.in: download the new APK and install it.
//   "inside"  a small update sent with Expo (eas update) for this same version: the app fetches it and restarts.
// Asked when the feed opens and when the app comes back on screen, at most every 30 minutes. "Later" hides that update for a day.
import { useCallback, useEffect, useRef, useState } from "react";
import { AppState } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import Constants from "expo-constants";
import * as Updates from "expo-updates";
import { api } from "./api";

export const VERSION = Constants.expoConfig?.version || "";
const EVERY = 30 * 60_000;
const LATER = 24 * 60 * 60_000;
const LATER_KEY = "startsy.update.later";

// "1.10.0" is newer than "1.9.3".
export function newer(a, b) {
    const [x, y] = [a, b].map((v) => String(v).split(".").map(Number));
    for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0);
    return false;
}

async function find() {
    const latest = await api("/app/version", { auth: false }).catch(() => null);
    if (latest?.version && latest.url && newer(latest.version, VERSION)) return { kind: "apk", id: latest.version, ...latest };
    if (__DEV__ || !Updates.isEnabled) return null;
    const check = await Updates.checkForUpdateAsync().catch(() => null);
    return check?.isAvailable ? { kind: "inside", id: check.manifest?.id || "inside" } : null;
}

export function useUpdate() {
    const [update, setUpdate] = useState(null);
    const asked = useRef(0);
    const check = useCallback(async () => {
        if (Date.now() - asked.current < EVERY) return;
        asked.current = Date.now();
        const found = await find();
        const later = JSON.parse((await AsyncStorage.getItem(LATER_KEY).catch(() => null)) || "null");
        if (found && !(later?.id === found.id && Date.now() < later.until)) setUpdate(found);
    }, []);
    useEffect(() => {
        check();
        const sub = AppState.addEventListener("change", (s) => s === "active" && check());
        return () => sub.remove();
    }, [check]);
    const later = () => {
        AsyncStorage.setItem(LATER_KEY, JSON.stringify({ id: update.id, until: Date.now() + LATER })).catch(() => {});
        setUpdate(null);
    };
    return { update, later };
}

export async function installInside() {
    await Updates.fetchUpdateAsync();
    await Updates.reloadAsync();
}
