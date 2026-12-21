// The first screen of the app for anyone signed out: email, password, and a way to join.
// Dot watches: he reads along with the email, shuts his eyes for the password and peeks if you show it.
import React, { useRef, useState } from "react";
import { View } from "react-native";
import { api } from "../lib/api";
import { useAuth } from "../lib/auth";
import { colors, type } from "../lib/theme";
import DotWordmark from "../components/DotWordmark";
import { Button, Field, FormError, Screen, T, WakeNotice } from "../components/ui";

export default function Login({ navigation, route }) {
    const { signIn } = useAuth();
    const [form, setForm] = useState({ email: "", password: "" });
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);
    const [at, setAt] = useState("idle"); // the box being typed in
    const [shown, setShown] = useState(false);
    const password = useRef(null);
    const email = form.email.trim();
    const ready = /.+@.+\..+/.test(email) && !!form.password;

    const submit = async () => {
        if (!ready || busy) return;
        setError("");
        setBusy(true);
        try {
            const session = await api("/auth/login", { method: "POST", body: { email, password: form.password }, auth: false });
            await signIn(session); // the app then shows the community, or the profile steps if they are unfinished
        } catch (err) {
            setError(err.message);
            setBusy(false);
        }
    };
    const set = (k) => (v) => {
        setForm({ ...form, [k]: v });
        setError("");
    };
    const box = (name) => ({ onFocus: () => setAt(name), onBlur: () => setAt((a) => (a === name ? "idle" : a)) });

    const mood = busy ? "busy" : error ? "error" : at === "password" ? (shown ? "peek" : "password") : at;
    return (
        <Screen scroll header={<WakeNotice />} contentStyle={{ paddingHorizontal: 24 }}>
            <View style={{ flex: 1, justifyContent: "center", width: "100%", maxWidth: 400, alignSelf: "center", paddingTop: 24 }}>
                <DotWordmark mood={mood} look={Math.min(1, form.email.length / 10 - 1)} />
                <View style={{ marginTop: 32, gap: 16 }}>
                    {!!route.params?.reset && <T soft style={[type.small, { textAlign: "center" }]}>Password changed. Log in with the new one.</T>}
                    <Field
                        label="Email"
                        keyboardType="email-address"
                        autoCapitalize="none"
                        autoCorrect={false}
                        autoComplete="email"
                        textContentType="emailAddress"
                        value={form.email}
                        onChangeText={set("email")}
                        returnKeyType="next"
                        submitBehavior="submit"
                        onSubmitEditing={() => password.current?.focus()}
                        {...box("email")}
                    />
                    <Field
                        ref={password}
                        label="Password"
                        secureTextEntry
                        autoCapitalize="none"
                        autoComplete="current-password"
                        textContentType="password"
                        value={form.password}
                        onChangeText={set("password")}
                        onReveal={setShown}
                        returnKeyType="go"
                        onSubmitEditing={submit}
                        {...box("password")}
                    />
                    <FormError>{error}</FormError>
                    <Button size="lg" title={busy ? "Logging in…" : "Log in"} busy={busy} disabled={!ready} onPress={submit} />
                    <Button variant="text" style={{ alignSelf: "center" }} title="Forgot your password?" onPress={() => navigation.navigate("Forgot")} />
                </View>
            </View>
            <View style={{ width: "100%", maxWidth: 400, alignSelf: "center", marginTop: 24, borderTopWidth: 1, borderTopColor: colors.line, paddingTop: 16, gap: 12 }}>
                <T muted style={[type.small, { textAlign: "center" }]}>Don't have an account?</T>
                <Button variant="quiet" size="lg" title="Join startsy" onPress={() => navigation.navigate("Signup")} />
            </View>
        </Screen>
    );
}
