// Talks to the website's server, exactly like website/src/lib/api.js. The short login token lives only in
// memory; the refresh token is kept in the phone's secure storage so people stay signed in. A 401 triggers one
// refresh, then a retry.
import * as SecureStore from "expo-secure-store";
import { API } from "./config";

const REFRESH_KEY = "startsy.web.refresh";

let accessToken = null;
let refreshToken = null;
let refreshing = null;
const listeners = new Set();
export const getAccessToken = () => accessToken;
export const onAuthLost = (fn) => (listeners.add(fn), () => listeners.delete(fn));

export class ApiError extends Error {
    constructor(status, message) {
        super(message);
        this.status = status;
    }
}

export const tokens = {
    // Reads the saved refresh token once, when the app starts.
    async load() {
        refreshToken = await SecureStore.getItemAsync(REFRESH_KEY).catch(() => null);
        return !!refreshToken;
    },
    get hasRefresh() {
        return !!refreshToken;
    },
    set({ accessToken: a, refreshToken: r }) {
        accessToken = a;
        if (r) {
            refreshToken = r;
            SecureStore.setItemAsync(REFRESH_KEY, r).catch(() => {});
        }
    },
    clear() {
        accessToken = null;
        refreshToken = null;
        SecureStore.deleteItemAsync(REFRESH_KEY).catch(() => {});
    },
    refreshToken: () => refreshToken,
};

async function send(path, { method = "GET", body, form, auth = true } = {}) {
    const headers = { Accept: "application/json" };
    if (body) headers["Content-Type"] = "application/json";
    if (auth && accessToken) headers.Authorization = `Bearer ${accessToken}`;
    return fetch(API + path, { method, headers, body: form || (body ? JSON.stringify(body) : undefined) });
}

export async function refresh() {
    const rt = tokens.refreshToken();
    if (!rt) return false;
    refreshing ??= send("/auth/refresh", { method: "POST", body: { refreshToken: rt }, auth: false })
        .then(async (res) => {
            if (res.ok) return tokens.set(await res.json()), true;
            if (res.status === 401) tokens.clear();
            return false;
        })
        .catch(() => false)
        .finally(() => setTimeout(() => (refreshing = null), 0));
    return refreshing;
}

export async function api(path, opts = {}) {
    let res;
    try {
        // A refresh that fails while the saved login is still good (no signal, server waking up) is a connection
        // problem, never a reason to log someone out.
        const renew = async () => {
            if (!(await refresh()) && tokens.hasRefresh) throw new Error("offline");
        };
        if (opts.auth !== false && !accessToken && tokens.hasRefresh) await renew();
        res = await send(path, opts);
        if (res.status === 401 && opts.auth !== false && tokens.hasRefresh) {
            await renew();
            if (accessToken) res = await send(path, opts);
        }
    } catch {
        throw new ApiError(0, "We could not reach startsy. Check your connection and try again.");
    }
    let data = null;
    try {
        data = await res.json();
    } catch {
        /* empty body */
    }
    if (res.status === 401 && opts.auth !== false) listeners.forEach((fn) => fn());
    if (!res.ok) throw new ApiError(res.status, data?.error || "Something went wrong. Please try again.");
    return data;
}

// Wakes the server early (free hosting sleeps when idle). onSlow fires if it takes more than 2.5 s.
let wakePromise = null;
export function wake(onSlow) {
    const timer = setTimeout(() => onSlow?.(true), 2500);
    wakePromise ??= fetch(API + "/health")
        .then((r) => r.ok)
        .catch(() => false)
        .finally(() => setTimeout(() => (wakePromise = null), 60_000));
    return wakePromise.finally(() => {
        clearTimeout(timer);
        onSlow?.(false);
    });
}
