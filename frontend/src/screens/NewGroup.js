// Name a group and pick people (from those you follow each other with). Same as website/src/pages/app/NewGroup.jsx.
import React, { useState } from "react";
import { ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { api } from "../lib/api";
import { colors, type } from "../lib/theme";
import ContactPicker from "../components/ContactPicker";
import TopBar from "../components/TopBar";
import { Button, Field, FormError, Screen, T } from "../components/ui";

export default function NewGroup({ navigation }) {
    const insets = useSafeAreaInsets();
    const [name, setName] = useState("");
    const [picked, setPicked] = useState([]);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const toggle = (u) => setPicked((p) => (p.includes(u) ? p.filter((x) => x !== u) : [...p, u]));

    async function create() {
        if (!name.trim()) return setError("Give the group a name.");
        if (!picked.length) return setError("Pick at least one person.");
        setBusy(true);
        setError("");
        try {
            const { chat } = await api("/chats/groups", { method: "POST", body: { name: name.trim(), usernames: picked } });
            navigation.replace("Chat", { id: chat.id });
        } catch (err) {
            setError(err.message);
            setBusy(false);
        }
    }

    return (
        <Screen header={<TopBar back title="New group" />}>
            <ScrollView keyboardShouldPersistTaps="handled">
                <View style={{ gap: 12, paddingHorizontal: 16, paddingTop: 16 }}>
                    <Field label="Group name" value={name} maxLength={60} onChangeText={setName} placeholder="For example: Hackathon team" />
                    <FormError>{error}</FormError>
                </View>
                <T style={[type.label, { paddingHorizontal: 16, paddingTop: 16 }]}>
                    People {picked.length > 0 && <T muted style={type.label}>({picked.length} picked)</T>}
                </T>
                <ContactPicker multiple selected={picked} onToggle={toggle} />
            </ScrollView>
            <View style={{ borderTopWidth: 1, borderTopColor: colors.line, backgroundColor: colors.night, paddingHorizontal: 16, paddingTop: 12, paddingBottom: insets.bottom + 12 }}>
                <Button title="Create group" busy={busy} onPress={create} />
            </View>
        </Screen>
    );
}
