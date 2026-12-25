// Edit your profile and photo, notification emails, change password (by email code), log out.
// Same as website/src/pages/app/Settings.jsx.
import React, { useState } from "react";
import { Linking, Pressable, Switch, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { api } from "../lib/api";
import * as haptics from "../lib/haptics";
import { useAuth } from "../lib/auth";
import { SITE } from "../lib/config";
import { VERSION } from "../lib/update";
import { pickImages, uploadImage } from "../lib/upload";
import { colors, type } from "../lib/theme";
import { ChevronRight, ExternalLink } from "../components/icons";
import TopBar from "../components/TopBar";
import { Select } from "../components/sheets";
import { Avatar, Button, Field, FormError, Screen, T, useLoad } from "../components/ui";

function Check({ label, value, onChange }) {
    return (
        <Pressable onPress={() => onChange(!value)} accessibilityRole="switch" accessibilityState={{ checked: value }} style={{ flexDirection: "row", alignItems: "center", gap: 8, minHeight: 40 }}>
            <Switch value={value} onValueChange={onChange} trackColor={{ false: colors.raised, true: colors.goPressed }} thumbColor={value ? colors.go : colors.muted} />
            <T soft style={{ flexShrink: 1 }}>{label}</T>
        </Pressable>
    );
}

// One line of the Account list; `out` = opens in the browser.
function Row({ label, onPress, out }) {
    const Icon = out ? ExternalLink : ChevronRight;
    return (
        <Pressable onPress={onPress} accessibilityRole={out ? "link" : "button"} style={({ pressed }) => ({ minHeight: 48, flexDirection: "row", alignItems: "center", paddingHorizontal: 16, borderBottomWidth: 1, borderBottomColor: colors.line, backgroundColor: pressed ? colors.surface : "transparent" })}>
            <T style={{ flex: 1 }}>{label}</T>
            <Icon size={16} color={colors.muted} />
        </Pressable>
    );
}

const section = { marginTop: 8, gap: 16, borderTopWidth: 1, borderTopColor: colors.line, paddingTop: 16 };

// Which notification emails to get. Each change saves at once.
const EMAIL_ROWS = [
    ["follow", "New followers"],
    ["activity", "Comments and replies on your posts"],
    ["messages", "Messages unread for 15 minutes"],
    ["upvotes", "Upvotes on your posts"],
    ["weekly", "Weekly digest (Mondays): top posts and new people near you"],
];
const CHOICE_LABEL = { instant: "Right away", daily: "Daily summary", off: "Off", on: "On" };

function EmailSettings() {
    const { data, error, set } = useLoad(() => api("/me/email-prefs"), []);
    const [saveError, setSaveError] = useState("");
    const change = async (k, v) => {
        setSaveError("");
        const before = data.prefs;
        set({ ...data, prefs: { ...before, [k]: v } });
        try {
            const r = await api("/me/email-prefs", { method: "PATCH", body: { [k]: v } });
            set({ ...data, prefs: r.prefs });
        } catch (e) {
            set({ ...data, prefs: before });
            setSaveError(e.message);
        }
    };
    return (
        <View style={{ marginTop: 32, borderTopWidth: 1, borderTopColor: colors.line, paddingTop: 24 }}>
            <T display style={{ fontSize: 16, lineHeight: 22 }} accessibilityRole="header">Emails</T>
            {!data ? (
                error ? <T muted style={[type.small, { marginTop: 8 }]}>Email settings could not load.</T> : null
            ) : (
                <>
                    <T muted style={[type.small, { marginTop: 4 }]}>
                        {data.enabled ? "At most 5 a day. Every email has an unsubscribe link." : "Notification emails are not switched on yet. Your choices are saved for when they are."}
                    </T>
                    <View style={{ marginTop: 16, gap: 12 }}>
                        {EMAIL_ROWS.map(([k, label]) => (
                            <View key={k} style={{ flexDirection: "row", alignItems: "center", gap: 16, minHeight: 36 }}>
                                <T soft style={{ flex: 1 }}>{label}</T>
                                <Select small label={label} style={{ width: 144 }} value={data.prefs[k]} onChange={(v) => change(k, v)} options={data.choices[k].map((c) => ({ value: c, label: CHOICE_LABEL[c] }))} />
                            </View>
                        ))}
                    </View>
                    <FormError>{saveError}</FormError>
                </>
            )}
        </View>
    );
}

export default function Settings({ navigation }) {
    const { user, setUser, signOut } = useAuth();
    const insets = useSafeAreaInsets();
    const [f, setF] = useState({
        name: user.name,
        college: user.college || "",
        city: user.city || "",
        bio: user.bio || "",
        links: (user.links || []).join("\n"),
        role: user.roles.length === 1 ? user.roles[0] : "", // "" = both, from before 2026-12-25: they keep both until they pick one
        startupName: user.founder?.startupName || "",
        oneLiner: user.founder?.oneLiner || "",
        stage: user.founder?.stage || "",
        skills: (user.builder?.skills || []).join(", "),
        hoursPerWeek: String(user.builder?.hoursPerWeek || ""),
        proofLink: user.builder?.proofLink || "",
        openToJoin: user.builder?.openToJoin ?? true,
    });
    const [msg, setMsg] = useState({ error: "", ok: "" });
    const [busy, setBusy] = useState(false);
    const [photoBusy, setPhotoBusy] = useState(false);
    const set = (k) => (v) => setF({ ...f, [k]: v });
    const has = (r) => (f.role ? f.role === r : user.roles.includes(r));

    const save = async () => {
        setBusy(true);
        setMsg({ error: "", ok: "" });
        try {
            const { user: saved } = await api("/me", {
                method: "PATCH",
                body: {
                    name: f.name.trim(),
                    college: f.college.trim(),
                    city: f.city.trim(),
                    bio: f.bio.trim(),
                    ...(f.role && { roles: [f.role] }),
                    links: f.links
                        .split(/\s+/)
                        .map((s) => s.trim())
                        .filter(Boolean)
                        .slice(0, 5),
                    founder: { startupName: f.startupName.trim(), oneLiner: f.oneLiner.trim(), stage: f.stage },
                    builder: {
                        skills: f.skills
                            .split(",")
                            .map((s) => s.trim())
                            .filter(Boolean)
                            .slice(0, 12),
                        hoursPerWeek: Number(f.hoursPerWeek) || 0,
                        proofLink: f.proofLink.trim(),
                        openToJoin: f.openToJoin,
                    },
                },
            });
            setUser(saved);
            haptics.success();
            setMsg({ error: "", ok: "Saved" });
        } catch (err) {
            setMsg({ error: err.message, ok: "" });
        } finally {
            setBusy(false);
        }
    };

    const changePhoto = async () => {
        try {
            const [asset] = await pickImages({ max: 1, aspect: [1, 1] });
            if (!asset) return;
            setPhotoBusy(true);
            const { avatarUrl } = await uploadImage(asset, "/me/avatar");
            setUser({ ...user, avatarUrl });
        } catch (err) {
            setMsg({ error: err.message, ok: "" });
        } finally {
            setPhotoBusy(false);
        }
    };

    const open = (path) => Linking.openURL(SITE + path).catch(() => {});
    return (
        <Screen scroll header={<TopBar back title="Settings" />} contentStyle={{ paddingHorizontal: 16 }}>
            <View style={{ gap: 16, paddingTop: 20 }}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 16 }}>
                    <Avatar user={user} size={64} />
                    <Button variant="quiet" title={photoBusy ? "Uploading…" : "Change photo"} busy={photoBusy} onPress={changePhoto} />
                </View>
                <Field label="Full name" value={f.name} onChangeText={set("name")} maxLength={60} />
                <T muted style={type.small}>Username: @{user.username} · Email: {user.email}</T>
                <Field label="College" value={f.college} onChangeText={set("college")} maxLength={100} />
                <Field label="City" value={f.city} onChangeText={set("city")} maxLength={60} />
                <Field label="Bio" multiline value={f.bio} onChangeText={set("bio")} maxLength={500} />
                <Field label="Links (one per line, up to 5)" multiline inputStyle={{ minHeight: 72 }} autoCapitalize="none" keyboardType="url" value={f.links} onChangeText={set("links")} placeholder="https://linkedin.com/in/you" />
                <View style={section}>
                    <T display style={{ fontSize: 16, lineHeight: 22 }}>Founder or builder</T>
                    <Select
                        label="Founder or builder"
                        value={f.role}
                        onChange={set("role")}
                        options={[...(f.role ? [] : [{ value: "", label: "Choose" }]), { value: "founder", label: "Founder: I'm building something" }, { value: "builder", label: "Builder: I want to join or help a startup" }]}
                    />
                    <T muted style={type.small}>{f.role ? "Switch whenever you like. The levels of your other role wait for you." : "You have both today. Pick the one that fits you now."}</T>
                </View>
                {has("founder") && (
                    <View style={section}>
                        <T display style={{ fontSize: 16, lineHeight: 22 }}>Your startup</T>
                        <Field label="Startup name" value={f.startupName} onChangeText={set("startupName")} maxLength={80} />
                        <Field label="One line on what it does" value={f.oneLiner} onChangeText={set("oneLiner")} maxLength={140} />
                        <View style={{ gap: 8 }}>
                            <T style={type.label}>Stage</T>
                            <Select
                                label="Stage"
                                value={f.stage || ""}
                                onChange={set("stage")}
                                options={[{ value: "", label: "Choose" }, { value: "idea", label: "Idea" }, { value: "prototype", label: "Prototype" }, { value: "launched", label: "Launched" }]}
                            />
                        </View>
                    </View>
                )}
                {has("builder") && (
                    <View style={section}>
                        <T display style={{ fontSize: 16, lineHeight: 22 }}>What you bring</T>
                        <Field label="Skills" hint="Separate with commas" value={f.skills} onChangeText={set("skills")} />
                        <Field label="Hours a week" keyboardType="number-pad" maxLength={2} value={f.hoursPerWeek} onChangeText={(v) => set("hoursPerWeek")(v.replace(/\D/g, ""))} />
                        <Field label="A link that shows your work" keyboardType="url" autoCapitalize="none" value={f.proofLink} onChangeText={set("proofLink")} />
                        <Check label="Open to joining a team" value={f.openToJoin} onChange={set("openToJoin")} />
                    </View>
                )}
                <FormError>{msg.error}</FormError>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
                    <Button title={busy ? "Saving…" : "Save changes"} busy={busy} disabled={!f.name.trim()} onPress={save} />
                    {!!msg.ok && <T style={[type.small, { color: colors.go }]}>{msg.ok}</T>}
                </View>
            </View>
            <EmailSettings />
            <View style={{ marginTop: 32, borderTopWidth: 1, borderTopColor: colors.line, paddingTop: 24 }}>
                <T style={type.h3} accessibilityRole="header">Account</T>
                <View style={{ marginTop: 8, marginHorizontal: -16 }}>
                    <Row label="Change password" onPress={() => navigation.push("ChangePassword")} />
                    <Row label="Privacy policy" out onPress={() => open("/privacy")} />
                    <Row label="Terms" out onPress={() => open("/terms")} />
                </View>
                <T muted style={[type.small, { marginTop: 16 }]}>To delete your account, email teamstartsy@gmail.com from {user.email}.</T>
                <Button variant="danger" title="Log out" style={{ marginTop: 24 }} onPress={signOut} />
                {!!VERSION && <T muted style={[type.xs, { marginTop: 16, textAlign: "center" }]}>Version {VERSION}</T>}
            </View>
        </Screen>
    );
}
