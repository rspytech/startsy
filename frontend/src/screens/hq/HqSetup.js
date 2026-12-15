// Set up HQ in under a minute: name (from your profile's startup), one line, stage, optional logo.
// The team chat is made with it on the server. Same as website/src/pages/app/hq/HqSetup.jsx.
import React, { useState } from "react";
import { Image, View } from "react-native";
import { api } from "../../lib/api";
import { useAuth } from "../../lib/auth";
import { pickImages, uploadImage } from "../../lib/upload";
import { type } from "../../lib/theme";
import TopBar from "../../components/TopBar";
import { Button, Chip, Field, FormError, Screen, T } from "../../components/ui";

export default function HqSetup({ navigation }) {
    const { user } = useAuth();
    const [f, setF] = useState({ name: user.founder?.startupName || "", oneLiner: user.founder?.oneLiner || "", stage: user.founder?.stage || "" });
    const [logo, setLogo] = useState(null);
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);
    const chooseLogo = async () => {
        const [a] = await pickImages({ max: 1, aspect: [1, 1] }).catch(() => []);
        if (a) setLogo(a);
    };
    const submit = async () => {
        setError("");
        setBusy(true);
        try {
            const { hq } = await api("/hq", { method: "POST", body: { name: f.name.trim(), oneLiner: f.oneLiner.trim(), stage: f.stage } });
            if (logo) await uploadImage(logo, `/hq/${hq.id}/logo`).catch(() => {}); // the HQ is made; a logo can be added later
            navigation.replace("Hq", { id: hq.id, tab: "team", isNew: true });
        } catch (err) {
            setError(err.message);
            setBusy(false);
        }
    };
    if (!user.roles.includes("founder"))
        return (
            <Screen header={<TopBar back title="Set up HQ" />}>
                <T muted style={{ padding: 16 }}>HQ is for founders. Add the Founder role in Settings to set one up.</T>
            </Screen>
        );
    return (
        <Screen scroll header={<TopBar back title="Set up HQ" />} contentStyle={{ paddingHorizontal: 16, paddingTop: 20 }}>
            <T display style={{ fontSize: 24, lineHeight: 30 }} accessibilityRole="header">Set up HQ</T>
            <T soft style={{ marginTop: 4 }}>Your startup's home on startsy: your team, their work, a weekly report. A team chat comes with it.</T>
            <View style={{ marginTop: 24, gap: 16 }}>
                <Field label="Startup name" value={f.name} maxLength={60} onChangeText={(name) => setF({ ...f, name })} />
                <Field label="One line on what it does (optional)" value={f.oneLiner} maxLength={140} onChangeText={(oneLiner) => setF({ ...f, oneLiner })} />
                <View style={{ gap: 6 }} accessibilityRole="radiogroup" accessibilityLabel="Stage">
                    <T style={type.label}>Stage</T>
                    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                        {[["idea", "Idea"], ["prototype", "Prototype"], ["launched", "Launched"]].map(([v, l]) => (
                            <Chip key={v} label={l} on={f.stage === v} onPress={() => setF({ ...f, stage: v })} />
                        ))}
                    </View>
                </View>
                <View style={{ gap: 6 }}>
                    <T style={type.label}>Logo (optional)</T>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
                        {logo && <Image source={{ uri: logo.uri }} style={{ width: 44, height: 44, borderRadius: 12 }} />}
                        <Button variant="quiet" title={logo ? "Change logo" : "Choose a logo"} onPress={chooseLogo} />
                    </View>
                </View>
                <FormError>{error}</FormError>
                <Button size="lg" title={busy ? "Setting up…" : "Set up HQ"} busy={busy} disabled={f.name.trim().length < 2} onPress={submit} />
            </View>
        </Screen>
    );
}
