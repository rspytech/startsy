// Who is signed in, for the whole app. status: 'loading' | 'in' | 'out'. Same as website/src/lib/auth.jsx.
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { api, onAuthLost, refresh, tokens } from "./api";
import { setLiveWanted } from "./live";
import { unregisterPush } from "./push";
import { saved } from "./saved";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
    const [user, keepUser] = useState(null);
    const setUser = useCallback((u) => {
        keepUser(u);
        if (u) saved.set("me", u);
        else saved.clear();
    }, []);
    const [status, setStatus] = useState("loading");

    const loadMe = useCallback(async () => {
        const { user } = await api("/me");
        setUser(user);
        setStatus("in");
        return user;
    }, []);

    // On start: use the saved login. Someone who was here before goes straight in with what the phone remembers,
    // and the server confirms it behind the scenes (a login that ended shows the login screen). Otherwise, if the server cannot be reached (no signal, or it is still waking up),
    // the saved login is kept and the app offers "Try again" (status 'offline') instead of logging out.
    const start = useCallback(() => {
        setStatus("loading");
        tokens
            .load()
            .then(async (has) => {
                const me = has && (await saved.get("me"));
                if (me?.profileComplete) {
                    keepUser(me);
                    setStatus("in");
                    return loadMe().catch(() => {});
                }
                return has && (await refresh()) ? loadMe() : setStatus(tokens.hasRefresh ? "offline" : "out");
            })
            .catch(() => setStatus(tokens.hasRefresh ? "offline" : "out"));
    }, [loadMe]);
    useEffect(start, [start]);

    // Live chat updates run while someone is signed in.
    useEffect(() => {
        setLiveWanted(status === "in");
    }, [status]);

    useEffect(
        () =>
            onAuthLost(() => {
                tokens.clear();
                setUser(null);
                setStatus("out");
            }),
        [setUser],
    );

    const signIn = useCallback(
        async (session) => {
            tokens.set(session);
            return loadMe();
        },
        [loadMe],
    );
    const signOut = useCallback(async () => {
        await unregisterPush(); // this phone stops getting notifications for this account
        const refreshToken = tokens.refreshToken();
        tokens.clear();
        setUser(null);
        setStatus("out");
        await api("/auth/logout", { method: "POST", body: { refreshToken }, auth: false }).catch(() => {});
    }, []);

    const value = useMemo(
        () => ({ user, status, setUser, signIn, signOut, reload: loadMe, retry: start }),
        [user, status, signIn, signOut, loadMe, start],
    );
    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
