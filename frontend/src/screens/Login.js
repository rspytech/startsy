// Log in with email and password. Same as website/src/pages/public/Login.jsx.
import React, { useState } from "react";
import { View } from "react-native";
import { api } from "../lib/api";
import { useAuth } from "../lib/auth";
import { colors, type } from "../lib/theme";
import AuthFrame from "../components/AuthFrame";
import { Button, Field, FormError, T } from "../components/ui";

export default function Login({ navigation, route }) {
    const { signIn } = useAuth();
    const [form, setForm] = useState({ email: "", password: "" });
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);

    const submit = async () => {
        setError("");
        setBusy(true);
        try {
            const session = await api("/auth/login", { method: "POST", body: { email: form.email.trim(), password: form.password }, auth: false });
            await signIn(session); // the app then shows the community, or the profile steps if they are unfinished
        } catch (err) {
            setError(err.message);
            setBusy(false);
        }
    };

    return (
        <AuthFrame
            title="Log in"
            intro={route.params?.reset ? "Password changed. Log in with the new one." : "Welcome back."}
            below={
                <T muted style={type.small}>
                    New to startsy?{" "}
                    <T style={[type.small, { color: colors.ink, textDecorationLine: "underline" }]} onPress={() => navigation.navigate("Signup")} accessibilityRole="link">
                        Create an account
                    </T>
                </T>
            }
        >
            <View style={{ gap: 16 }}>
                <Field
                    label="Email"
                    keyboardType="email-address"
                    autoCapitalize="none"
                    autoComplete="email"
                    textContentType="emailAddress"
                    value={form.email}
                    onChangeText={(email) => setForm({ ...form, email })}
                    returnKeyType="next"
                />
                <Field
                    label="Password"
                    secureTextEntry
                    autoComplete="current-password"
                    textContentType="password"
                    value={form.password}
                    onChangeText={(password) => setForm({ ...form, password })}
                    returnKeyType="go"
                    onSubmitEditing={() => form.email && form.password && !busy && submit()}
                />
                <FormError>{error}</FormError>
                <Button size="lg" style={{ marginTop: 8 }} title={busy ? "Logging in…" : "Log in"} busy={busy} disabled={!form.email || !form.password} onPress={submit} />
                <Button variant="text" title="Forgot your password?" onPress={() => navigation.navigate("Forgot")} />
            </View>
        </AuthFrame>
    );
}
