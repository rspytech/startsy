// Live chat updates from the website's server (Socket.IO at /web/v1/live), as in website/src/lib/live.js.
// The connection only receives news ("new message in chat X"); sending goes through api(). It opens while
// someone is signed in and the app is on screen, and closes after the app has been in the background for
// 5 minutes, so the free server can sleep when nobody looks. Every time it (re)connects, listeners get a
// "resync" event so screens can fetch what they missed.
import { useEffect, useRef, useState } from "react";
import { AppState } from "react-native";
import { io } from "socket.io-client";
import { api, getAccessToken, refresh } from "./api";
import { SERVER } from "./config";

const HIDDEN_CLOSE_MS = 5 * 60_000;
const handlers = new Map(); // event name -> Set of functions
let socket = null;
let hiddenTimer = null;
let wanted = false;
let appStateSub = null;

function fire(name, data) {
    handlers.get(name)?.forEach((fn) => fn(data));
}

function tokenExpiry(t) {
    try {
        const part = t.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
        return JSON.parse(globalThis.atob(part)).exp * 1000;
    } catch {
        return 0;
    }
}

// A usable login token: refresh only when it is missing or about to run out.
async function freshToken() {
    if (tokenExpiry(getAccessToken()) - Date.now() < 60_000) await refresh();
    return getAccessToken();
}

function open() {
    if (socket || !wanted) return;
    socket = io(SERVER, {
        path: "/web/v1/live",
        transports: ["websocket"],
        auth: (cb) => freshToken().then((token) => cb({ token }), () => cb({ token: "" })),
        reconnectionDelay: 2000,
        reconnectionDelayMax: 30_000,
    });
    let fails = 0;
    // Anything sent while the connection was being made or was down is fetched again by the screens.
    socket.on("connect", () => {
        fails = 0;
        fire("resync");
    });
    // A refused login (token ran out while asleep): try again a few times, more slowly each time.
    socket.on("connect_error", () => {
        if (!socket?.active && ++fails < 6) setTimeout(() => socket?.connect(), 5000 * fails);
    });
    socket.onAny((name, data) => fire(name, data));
}

function close() {
    socket?.disconnect();
    socket = null;
}

function onAppState(state) {
    clearTimeout(hiddenTimer);
    if (state !== "active") hiddenTimer = setTimeout(close, HIDDEN_CLOSE_MS);
    else if (wanted && !socket) {
        open();
        fire("resync");
    }
}

// Called by the sign-in state: true while someone is signed in.
export function setLiveWanted(on) {
    if (on === wanted) return;
    wanted = on;
    if (on) {
        appStateSub = AppState.addEventListener("change", onAppState);
        if (AppState.currentState === "active") open();
    } else {
        appStateSub?.remove();
        appStateSub = null;
        clearTimeout(hiddenTimer);
        close();
    }
}

// Runs fn for each live event of these names while the component is on screen.
export function useLive(names, fn) {
    const ref = useRef(fn);
    useEffect(() => {
        ref.current = fn;
    });
    const key = [].concat(names).join(",");
    useEffect(() => {
        const call = (d) => ref.current(d);
        const list = key.split(",");
        for (const n of list) {
            if (!handlers.has(n)) handlers.set(n, new Set());
            handlers.get(n).add(call);
        }
        return () => list.forEach((n) => handlers.get(n)?.delete(call));
    }, [key]);
}

// How many chats have unread messages (for the Messages tab), kept current by live events.
export function useChatUnread() {
    const [n, setN] = useState(0);
    const timer = useRef(null);
    const load = () => {
        clearTimeout(timer.current);
        timer.current = setTimeout(
            () =>
                api("/chats/unread")
                    .then((d) => setN(d.unread))
                    .catch(() => {}),
            300,
        );
    };
    useEffect(() => {
        load();
        return () => clearTimeout(timer.current);
    }, []);
    useLive(["message", "read", "chat", "chat:removed", "resync"], load);
    return n;
}
