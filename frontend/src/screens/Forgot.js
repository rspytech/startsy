// Reset a password: email -> 6-digit code + new password. Same as website/src/pages/public/Forgot.jsx.
import React, { useState } from "react";
import { View } from "react-native";
import { api } from "../lib/api";
import { colors, type } from "../lib/theme";
import AuthFrame from "../components/AuthFrame";
import { Button, Field, FormError, T } from "../components/ui";

export default function Forgot({ navigation }) {
    const [stage, setStage] = useState("email");
    const [form, setForm] = useState({ email: "", code: "", password: "" });
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);

    const run = (fn) => async () => {
        setError("");
        setBusy(true);
        try {
            await fn();
        } catch (err) {
            setError(err.message);
        } finally {
            setBusy(false);
        }
    };
    const sendCode = run(async () => {
        await api("/auth/forgot", { method: "POST", body: { email: form.email.trim() }, auth: false });
        setStage("reset");
    });
    const reset = run(async () => {
        await api("/auth/reset", { method: "POST", body: { ...form, email: form.email.trim() }, auth: false });
        navigation.replace("Login", { reset: true });
    });

    return (
        <AuthFrame
            title="Reset your password"
            intro={stage === "email" ? "Enter your account's email and we'll send a 6-digit code." : `If ${form.email.trim()} has an account, a code is on its way. It works for 10 minutes.`}
            below={
                <T style={[type.small, { color: colors.ink, textDecorationLine: "underline" }]} onPress={() => navigation.navigate("Login")} accessibilityRole="link">
                    Back to log in
                </T>
            }
        >
            {stage === "email" ? (
                <View style={{ gap: 16 }}>
                    <Field label="Email" keyboardType="email-address" autoCapitalize="none" autoComplete="email" value={form.email} onChangeText={(email) => setForm({ ...form, email })} />
                    <FormError>{error}</FormError>
                    <Button size="lg" title={busy ? "Sending…" : "Send code"} busy={busy} disabled={!form.email} onPress={sendCode} />
                </View>
            ) : (
                <View style={{ gap: 16 }}>
                    <Field
                        label="6-digit code"
                        keyboardType="number-pad"
                        autoComplete="one-time-code"
                        textContentType="oneTimeCode"
                        maxLength={6}
                        value={form.code}
                        onChangeText={(code) => setForm({ ...form, code: code.replace(/\D/g, "") })}
                    />
                    <Field
                        label="New password"
                        secureTextEntry
                        autoComplete="new-password"
                        hint="8+ characters with a letter and a number"
                        value={form.password}
                        onChangeText={(password) => setForm({ ...form, password })}
                    />
                    <FormError>{error}</FormError>
                    <Button size="lg" title={busy ? "Saving…" : "Set new password"} busy={busy} disabled={form.code.length !== 6 || form.password.length < 8} onPress={reset} />
                    <Button
                        variant="text"
                        title="Use a different email or resend"
                        onPress={() => {
                            setStage("email");
                            setForm({ ...form, code: "" });
                        }}
                    />
                </View>
            )}
        </AuthFrame>
    );
}
