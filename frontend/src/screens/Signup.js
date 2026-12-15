// Sign-up in 3 steps, as website/src/pages/public/Signup.jsx:
//   1) email, 6-digit code, password  (AccountStep, signed out)
//   2) Founder, Builder or both       (ProfileSteps, signed in with an unfinished profile)
//   3) a short profile
import React, { useEffect, useState } from "react";
import { Pressable, View } from "react-native";
import { Check, Hammer, Rocket } from "../components/icons";
import { api } from "../lib/api";
import * as haptics from "../lib/haptics";
import { useAuth } from "../lib/auth";
import { colors, type } from "../lib/theme";
import AuthFrame from "../components/AuthFrame";
import { Button, Chip, Field, FormError, T } from "../components/ui";

const USERNAME = /^(?![._])[a-z0-9._]{3,24}(?<![._])$/;
const ROLE_NAME = { founder: "Founder", builder: "Builder" };
const RESEND_WAIT = 30; // seconds; the server allows one code per 30 s per email

// The role picked on the welcome screen, remembered across the switch from step 1 to step 2.
let chosenRole = null;
// Set when the profile is finished, so the community screen can greet the new member once.
export const justJoined = { value: false };

export function AccountStep({ navigation, route }) {
    const { signIn } = useAuth();
    const role = ROLE_NAME[route.params?.role] ? route.params.role : null;
    const other = role === "founder" ? "builder" : "founder";
    const [stage, setStage] = useState("email");
    const [slow, setSlow] = useState(false); // the free server can take up to a minute to wake
    const [wait, setWait] = useState(0); // seconds until "Send a new code" works again
    useEffect(() => {
        if (!wait) return;
        const t = setTimeout(() => setWait((w) => w - 1), 1000);
        return () => clearTimeout(t);
    }, [wait]);
    const [form, setForm] = useState({ email: "", code: "", password: "" });
    const [proof, setProof] = useState("");
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);
    const email = form.email.trim();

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
    const send = run(async () => {
        const timer = setTimeout(() => setSlow(true), 3000);
        try {
            await api("/auth/start", { method: "POST", body: { email }, auth: false });
        } finally {
            clearTimeout(timer);
            setSlow(false);
        }
        setWait(RESEND_WAIT);
        setStage("code");
    });
    const verify = run(async () => {
        const d = await api("/auth/verify", { method: "POST", body: { email, code: form.code }, auth: false });
        setProof(d.emailProof);
        setStage("password");
    });
    const create = run(async () => {
        chosenRole = role;
        await signIn(await api("/auth/set-password", { method: "POST", body: { emailProof: proof, password: form.password }, auth: false }));
    });
    const pwOk = form.password.length >= 8 && /[A-Za-z]/.test(form.password) && /\d/.test(form.password);

    const intro = {
        email: "Start with your email. We send a 6-digit code to check it is yours.",
        code: `We sent a code to ${email}. It works for 10 minutes.`,
        password: "Email confirmed. Choose a password.",
    }[stage];
    const link = [type.small, { color: colors.ink, textDecorationLine: "underline" }];
    return (
        <AuthFrame
            title={role ? `Joining as a ${ROLE_NAME[role]}` : "Create your account"}
            intro={
                <View style={{ gap: 8 }}>
                    {role && stage === "email" && (
                        <T soft style={type.small}>
                            Doing both? You can pick Founder and Builder in step 2.{" "}
                            <T style={link} onPress={() => navigation.setParams({ role: other })} accessibilityRole="link">
                                Change to {ROLE_NAME[other]}
                            </T>
                        </T>
                    )}
                    <T soft>{intro}</T>
                </View>
            }
            step={[1, 3]}
            below={
                <T muted style={type.small}>
                    Already a member?{" "}
                    <T style={link} onPress={() => navigation.navigate("Login")} accessibilityRole="link">
                        Log in
                    </T>
                    . By joining you accept the terms and privacy policy at startsy.in.
                </T>
            }
        >
            {stage === "email" && (
                <View style={{ gap: 16 }}>
                    <Field label="Email" keyboardType="email-address" autoCapitalize="none" autoComplete="email" value={form.email} onChangeText={(v) => setForm({ ...form, email: v })} />
                    <FormError>{error}</FormError>
                    <Button size="lg" title={busy ? "Sending…" : "Send code"} busy={busy} disabled={!/.+@.+\..+/.test(email)} onPress={send} />
                    {busy && slow && (
                        <T soft style={type.small} accessibilityLiveRegion="polite">
                            Waking up startsy after a quiet spell. This can take up to a minute; keep this screen open.
                        </T>
                    )}
                </View>
            )}
            {stage === "code" && (
                <View style={{ gap: 16 }}>
                    <Field
                        label="6-digit code"
                        keyboardType="number-pad"
                        autoComplete="one-time-code"
                        textContentType="oneTimeCode"
                        maxLength={6}
                        autoFocus
                        value={form.code}
                        onChangeText={(v) => setForm({ ...form, code: v.replace(/\D/g, "") })}
                    />
                    <FormError>{error}</FormError>
                    <Button size="lg" title={busy ? "Checking…" : "Confirm email"} busy={busy} disabled={form.code.length !== 6} onPress={verify} />
                    <T muted style={type.small}>Didn't get it? Check your spam or promotions folder.</T>
                    <View style={{ flexDirection: "row", gap: 16 }}>
                        <Button variant="text" title={wait > 0 ? `Resend in ${wait}s` : "Send a new code"} disabled={busy || wait > 0} onPress={send} />
                        <Button variant="text" title="Change email" onPress={() => setStage("email")} />
                    </View>
                </View>
            )}
            {stage === "password" && (
                <View style={{ gap: 16 }}>
                    <Field
                        label="Password"
                        secureTextEntry
                        autoComplete="new-password"
                        autoFocus
                        hint="8+ characters with a letter and a number"
                        value={form.password}
                        onChangeText={(v) => setForm({ ...form, password: v })}
                    />
                    <FormError>{error}</FormError>
                    <Button size="lg" title={busy ? "Creating…" : "Create account"} busy={busy} disabled={!pwOk} onPress={create} />
                </View>
            )}
        </AuthFrame>
    );
}

function RoleOption({ on, onPress, Icon, title, text }) {
    return (
        <Pressable
            onPress={onPress}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: on }}
            style={{
                flexDirection: "row",
                alignItems: "flex-start",
                gap: 16,
                borderRadius: 12,
                borderWidth: 1,
                borderColor: on ? colors.go : colors.lineStrong,
                backgroundColor: on ? colors.surface : "transparent",
                paddingHorizontal: 16,
                paddingVertical: 16,
            }}
        >
            <Icon size={22} strokeWidth={1.75} color={on ? colors.go : colors.muted} style={{ marginTop: 2 }} />
            <View style={{ flex: 1 }}>
                <T display style={{ fontSize: 18, lineHeight: 26 }}>{title}</T>
                <T muted style={type.small}>{text}</T>
            </View>
            <View
                style={{
                    marginTop: 4,
                    width: 20,
                    height: 20,
                    borderRadius: 10,
                    borderWidth: 1,
                    borderColor: on ? colors.go : colors.lineStrong,
                    backgroundColor: on ? colors.go : "transparent",
                    alignItems: "center",
                    justifyContent: "center",
                }}
            >
                {on && <Check size={13} strokeWidth={3} color={colors.onGo} />}
            </View>
        </Pressable>
    );
}

export function ProfileSteps() {
    const { user, setUser, signOut } = useAuth();
    const [step, setStep] = useState(user.roles?.length ? 3 : 2);
    const [roles, setRoles] = useState(user.roles?.length ? user.roles : chosenRole ? [chosenRole] : []);
    const [f, setF] = useState({
        name: user.name || "",
        username: user.username || "",
        place: user.college || user.city || "",
        startupName: "",
        oneLiner: "",
        stage: "",
        skills: "",
        hoursPerWeek: "",
        proofLink: "",
    });
    const [nameState, setNameState] = useState(null);
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);
    const set = (k) => (v) => setF({ ...f, [k]: v });
    const toggle = (r) => setRoles((rs) => (rs.includes(r) ? rs.filter((x) => x !== r) : [...rs, r]));

    useEffect(() => {
        const u = f.username;
        if (!u) return setNameState(null);
        if (!USERNAME.test(u)) return setNameState("bad");
        setNameState("checking");
        const t = setTimeout(
            () =>
                api(`/users/check-username?u=${encodeURIComponent(u)}`)
                    .then((d) => setNameState(d.available ? "ok" : "taken"))
                    .catch(() => setNameState(null)),
            350,
        );
        return () => clearTimeout(t);
    }, [f.username]);

    const founder = roles.includes("founder");
    const builder = roles.includes("builder");
    const ready =
        f.name.trim() &&
        nameState === "ok" &&
        f.place.trim() &&
        (!founder || (f.startupName.trim() && f.oneLiner.trim() && f.stage)) &&
        (!builder || f.skills.trim());

    const finish = async () => {
        setError("");
        setBusy(true);
        try {
            const body = { name: f.name.trim(), username: f.username, roles, college: f.place.trim() };
            if (founder) body.founder = { startupName: f.startupName.trim(), oneLiner: f.oneLiner.trim(), stage: f.stage };
            if (builder)
                body.builder = {
                    skills: f.skills
                        .split(",")
                        .map((s) => s.trim())
                        .filter(Boolean)
                        .slice(0, 12),
                    hoursPerWeek: Number(f.hoursPerWeek) || 0,
                    proofLink: f.proofLink.trim(),
                    openToJoin: true,
                };
            const { user: saved } = await api("/me", { method: "PATCH", body });
            justJoined.value = true;
            haptics.success();
            setUser(saved); // a finished profile switches the app to the community
        } catch (err) {
            setError(err.message);
            setBusy(false);
        }
    };

    const leave = (
        <Button variant="text" title="Not you? Log out" onPress={signOut} />
    );

    if (step === 2)
        return (
            <AuthFrame title="What brings you here?" intro="Pick one or both. You can change this later." step={[2, 3]} below={leave} back={false}>
                <View style={{ gap: 12 }} accessibilityRole="radiogroup" accessibilityLabel="Your role">
                    <RoleOption on={founder} onPress={() => toggle("founder")} Icon={Rocket} title="Founder" text="I'm building something." />
                    <RoleOption on={builder} onPress={() => toggle("builder")} Icon={Hammer} title="Builder" text="I want to join or help a startup." />
                </View>
                <Button size="lg" style={{ marginTop: 24 }} title="Continue" disabled={!roles.length} onPress={() => setStep(3)} />
            </AuthFrame>
        );

    const nameHint = { bad: "3 to 24 lowercase letters, numbers, . or _", taken: "That username is taken.", checking: "Checking…", ok: "Available." }[nameState];
    const section = { marginTop: 8, gap: 16, borderTopWidth: 1, borderTopColor: colors.line, paddingTop: 20 };
    return (
        <AuthFrame title="Your profile" intro="Just the basics. A photo and bio can wait." step={[3, 3]} below={leave} back={false}>
            <View style={{ gap: 16 }}>
                <Field label="Full name" autoComplete="name" value={f.name} onChangeText={set("name")} maxLength={60} />
                <Field
                    label="Username"
                    autoCapitalize="none"
                    autoCorrect={false}
                    value={f.username}
                    onChangeText={(v) => setF({ ...f, username: v.toLowerCase().replace(/\s/g, "") })}
                    hint={nameState === "ok" || nameState === "checking" ? nameHint : "startsy.in/u/your-username"}
                    error={nameState === "bad" || nameState === "taken" ? nameHint : ""}
                    maxLength={24}
                />
                <Field label="College or city" value={f.place} onChangeText={set("place")} maxLength={100} placeholder="e.g. VJTI Mumbai" />
                {founder && (
                    <View style={section}>
                        <T display style={{ fontSize: 18 }}>Your startup</T>
                        <Field label="Startup name" value={f.startupName} onChangeText={set("startupName")} maxLength={80} />
                        <Field label="One line on what it does" value={f.oneLiner} onChangeText={set("oneLiner")} maxLength={140} placeholder="We help students find hostel rooms near campus" />
                        <View style={{ gap: 6 }} accessibilityRole="radiogroup" accessibilityLabel="Stage">
                            <T style={type.label}>Stage</T>
                            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                                {[["idea", "Idea"], ["prototype", "Prototype"], ["launched", "Launched"]].map(([v, l]) => (
                                    <Chip key={v} label={l} on={f.stage === v} onPress={() => setF({ ...f, stage: v })} />
                                ))}
                            </View>
                        </View>
                    </View>
                )}
                {builder && (
                    <View style={section}>
                        <T display style={{ fontSize: 18 }}>What you bring</T>
                        <Field label="Skills" value={f.skills} onChangeText={set("skills")} placeholder="React, Figma, sales" hint="Separate with commas" />
                        <Field label="Hours a week you can give" keyboardType="number-pad" maxLength={2} value={f.hoursPerWeek} onChangeText={(v) => set("hoursPerWeek")(v.replace(/\D/g, ""))} />
                        <Field label="One link that shows your work (optional)" keyboardType="url" autoCapitalize="none" value={f.proofLink} onChangeText={set("proofLink")} placeholder="https://github.com/you" />
                    </View>
                )}
                <FormError>{error}</FormError>
                <Button size="lg" style={{ marginTop: 8 }} title={busy ? "Saving…" : "Finish and enter startsy"} busy={busy} disabled={!ready} onPress={finish} />
                <Button variant="text" title="Back" onPress={() => setStep(2)} />
            </View>
        </AuthFrame>
    );
}
