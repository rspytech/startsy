// One HQ: header, then tabs Overview · Items · Team · Ship Log · Reports (founder) · Chat. Someone removed from
// the team is sent back at once (the server sends "hq:removed"). Same as website/src/pages/app/hq/Hq.jsx.
import React, { useState } from "react";
import { Pressable, ScrollView, Share, View } from "react-native";
import { DateTimePickerAndroid } from "@react-native-community/datetimepicker";
import { api } from "../../lib/api";
import * as haptics from "../../lib/haptics";
import { useAuth } from "../../lib/auth";
import { useLive } from "../../lib/live";
import { STAGES, fullDate, timeAgo } from "../../lib/format";
import { colors, type } from "../../lib/theme";
import { HqLogo, ProgressBar } from "../../components/HqCard";
import TopBar from "../../components/TopBar";
import { MessageCircle, Share2 } from "../../components/icons";
import { confirm, Select } from "../../components/sheets";
import { Avatar, Button, Chip, Empty, ErrorState, Field, FormError, Loading, Screen, T, useLoad } from "../../components/ui";
import { ItemRow, STATUS } from "./parts";

const B = ({ children }) => <T style={[type.small, { fontWeight: "700" }]}>{children}</T>;

function Section({ title, children }) {
    return (
        <View style={{ borderBottomWidth: 1, borderBottomColor: colors.line, paddingVertical: 16 }}>
            <T display style={{ fontSize: 18, paddingHorizontal: 16 }} accessibilityRole="header">{title}</T>
            {children}
        </View>
    );
}
const ItemList = ({ hqId, items, empty }) =>
    items.length ? (
        <View style={{ marginTop: 8 }}>{items.map((i) => <ItemRow key={i.id} hqId={hqId} item={i} />)}</View>
    ) : (
        <T muted style={[type.small, { paddingHorizontal: 16, paddingTop: 8 }]}>{empty}</T>
    );

function Overview({ data, reload }) {
    const { hq, me, stats } = data;
    const [goal, setGoal] = useState(null);
    const [err, setErr] = useState("");
    const saveGoal = async () => {
        setErr("");
        try {
            await api(`/hq/${hq.id}`, { method: "PATCH", body: { goal } });
            setGoal(null);
            reload();
        } catch (x) {
            setErr(x.message);
        }
    };
    return (
        <>
            <View style={{ borderBottomWidth: 1, borderBottomColor: colors.line, padding: 16 }}>
                <T muted style={type.small}>Build Week {hq.week} goal</T>
                {goal === null ? (
                    <View style={{ marginTop: 4, flexDirection: "row", alignItems: "center", gap: 12 }}>
                        <T display style={{ flex: 1, fontSize: 18 }}>{hq.goal || (me.canManage ? "No goal yet. What should the team ship this week?" : "No goal set for this week.")}</T>
                        {me.canManage && <Button variant="quiet" title={hq.goal ? "Edit" : "Set goal"} onPress={() => setGoal(hq.goal || "")} />}
                    </View>
                ) : (
                    <View style={{ marginTop: 8, gap: 12 }}>
                        <Field label="This week's goal" value={goal} onChangeText={setGoal} maxLength={140} autoFocus />
                        <FormError>{err}</FormError>
                        <View style={{ flexDirection: "row", gap: 8 }}>
                            <Button title="Save" onPress={saveGoal} />
                            <Button variant="quiet" title="Cancel" onPress={() => setGoal(null)} />
                        </View>
                    </View>
                )}
                <View style={{ marginTop: 12, flexDirection: "row", alignItems: "center", gap: 12 }}>
                    <View style={{ flex: 1 }}><ProgressBar done={stats.weekShipped} total={stats.weekTotal} /></View>
                    <T muted style={type.small}>{stats.weekShipped}/{stats.weekTotal} this week</T>
                </View>
                <T soft style={[type.small, { marginTop: 12 }]}>
                    <B>{stats.open}</B> open · <B>{stats.inReview}</B> in review · <B>{stats.shipped}</B> shipped
                </T>
            </View>
            {data.waitingReview.length > 0 && (
                <Section title={me.canManage ? "Waiting for your review" : "Waiting for review"}>
                    <ItemList hqId={hq.id} items={data.waitingReview} />
                </Section>
            )}
            <Section title="Due soon"><ItemList hqId={hq.id} items={data.dueSoon} empty="Nothing with a due date." /></Section>
            <Section title="Latest shipped"><ItemList hqId={hq.id} items={data.latestShipped} empty="Nothing shipped yet. The first one is the hardest." /></Section>
        </>
    );
}

function NewItem({ hqId, team, onDone }) {
    const [f, setF] = useState({ title: "", brief: "", dueAt: null, priority: "normal", assigneeIds: [] });
    const [err, setErr] = useState("");
    const [busy, setBusy] = useState(false);
    const toggle = (uid) => setF({ ...f, assigneeIds: f.assigneeIds.includes(uid) ? f.assigneeIds.filter((x) => x !== uid) : [...f.assigneeIds, uid] });
    const pickDate = () =>
        DateTimePickerAndroid.open({
            value: f.dueAt || new Date(),
            mode: "date",
            minimumDate: new Date(),
            onChange: (e, d) => e.type === "set" && d && setF((x) => ({ ...x, dueAt: d })),
        });
    const submit = async () => {
        setErr("");
        setBusy(true);
        try {
            const body = { title: f.title, brief: f.brief, priority: f.priority, assigneeIds: f.assigneeIds };
            if (f.dueAt) {
                const d = new Date(f.dueAt);
                d.setHours(18, 0, 0, 0); // same as the website: due at 6 pm that day
                body.dueAt = d.toISOString();
            }
            // No date: leave dueAt out. Sending null makes the server store 1 January 1970 (a server bug).
            await api(`/hq/${hqId}/items`, { method: "POST", body });
            haptics.success();
            onDone(true);
        } catch (x) {
            setErr(x.message);
        } finally {
            setBusy(false);
        }
    };
    return (
        <View style={{ gap: 16, borderBottomWidth: 1, borderBottomColor: colors.line, backgroundColor: colors.surface, padding: 16 }}>
            <Field label="What needs doing?" value={f.title} onChangeText={(title) => setF({ ...f, title })} maxLength={140} autoFocus />
            <Field label="Brief (optional)" multiline value={f.brief} onChangeText={(brief) => setF({ ...f, brief })} maxLength={2000} />
            <View style={{ gap: 8 }}>
                <T style={type.label}>Assign to</T>
                <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                    {team.map((m) => (
                        <Chip key={m.id} label={m.name || m.username} on={f.assigneeIds.includes(m.id)} onPress={() => toggle(m.id)} />
                    ))}
                </View>
            </View>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 16 }}>
                <View style={{ gap: 6 }}>
                    <T style={type.label}>Due (optional)</T>
                    <Button variant="quiet" title={f.dueAt ? fullDate(f.dueAt) : "Pick a date"} onPress={pickDate} />
                </View>
                <View style={{ gap: 6, minWidth: 140 }}>
                    <T style={type.label}>Priority</T>
                    <Select label="Priority" value={f.priority} onChange={(priority) => setF({ ...f, priority })} options={[{ value: "normal", label: "Normal" }, { value: "high", label: "High" }]} />
                </View>
            </View>
            <FormError>{err}</FormError>
            <View style={{ flexDirection: "row", gap: 8 }}>
                <Button title={busy ? "Adding…" : "Add item"} busy={busy} disabled={!f.title.trim()} onPress={submit} />
                <Button variant="quiet" title="Cancel" onPress={() => onDone(false)} />
            </View>
        </View>
    );
}

function Items({ data }) {
    const { hq, me, team } = data;
    const [mine, setMine] = useState(!me.canManage);
    const [status, setStatus] = useState("");
    const [adding, setAdding] = useState(false);
    const q = [mine && "mine=1", status && `status=${status}`].filter(Boolean).join("&");
    const list = useLoad(() => api(`/hq/${hq.id}/items?${q}`), [hq.id, mine, status]);
    return (
        <>
            <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 8, borderBottomWidth: 1, borderBottomColor: colors.line, paddingHorizontal: 16, paddingVertical: 12 }}>
                <Chip label="My items" on={mine} onPress={() => setMine(true)} />
                <Chip label="All" on={!mine} onPress={() => setMine(false)} />
                <Select small label="Status" value={status} onChange={setStatus} options={[{ value: "", label: "Any status" }, ...Object.entries(STATUS).map(([value, label]) => ({ value, label }))]} />
                {me.canManage && !adding && <Button title="New item" onPress={() => setAdding(true)} style={{ marginLeft: "auto" }} />}
            </View>
            {adding && (
                <NewItem
                    hqId={hq.id}
                    team={team.filter((m) => m.status === "active")}
                    onDone={(made) => {
                        setAdding(false);
                        if (made) list.retry();
                    }}
                />
            )}
            {list.loading && !list.data ? (
                <Loading />
            ) : list.error ? (
                <ErrorState error={list.error} onRetry={list.retry} />
            ) : list.data.items.length ? (
                list.data.items.map((i) => <ItemRow key={i.id} hqId={hq.id} item={i} />)
            ) : (
                <Empty title={mine ? "Nothing assigned to you" : "No action items yet"}>
                    {me.canManage ? "Make one with New item and assign it to someone on the team." : "When the founder assigns you work, it shows here."}
                </Empty>
            )}
        </>
    );
}

function Team({ data, reload, isNew, navigation }) {
    const { hq, me, team } = data;
    const { user } = useAuth();
    const [add, setAdd] = useState({ username: "", title: "" });
    const [err, setErr] = useState("");
    const [link, setLink] = useState("");
    const [editing, setEditing] = useState(null);
    const run = async (fn) => {
        setErr("");
        try {
            await fn();
            reload();
        } catch (x) {
            setErr(x.message);
        }
    };
    const invite = () =>
        run(async () => {
            await api(`/hq/${hq.id}/members`, { method: "POST", body: { username: add.username.replace(/^@/, "").trim(), title: add.title } });
            setAdd({ username: "", title: "" });
        });
    const makeLink = async () => {
        setErr("");
        try {
            setLink((await api(`/hq/${hq.id}/invites`, { method: "POST" })).url);
        } catch (x) {
            setErr(x.message);
        }
    };
    const share = () => Share.share({ message: `Join ${hq.name} on startsy: ${link}` }).catch(() => {});
    const remove = async (m) => {
        const self = m.id === user.id;
        const ok = await confirm(
            self ? `Leave ${hq.name}?` : `Remove ${m.name || m.username} from the team?`,
            self ? "You'll lose the team chat too." : "They lose the HQ and the team chat at once.",
            self ? "Leave" : "Remove",
        );
        if (!ok) return;
        run(async () => {
            await api(`/hq/${hq.id}/members/${m.id}`, { method: "DELETE" });
            if (self) navigation.goBack();
        });
    };
    const saveTitle = () =>
        run(async () => {
            await api(`/hq/${hq.id}/members/${editing.id}`, { method: "PATCH", body: { title: editing.title } });
            setEditing(null);
        });
    return (
        <>
            {isNew && me.canManage && (
                <T soft style={[type.small, { marginHorizontal: 16, marginTop: 16, borderRadius: 12, borderWidth: 1, borderColor: "rgba(0,222,98,0.4)", paddingHorizontal: 12, paddingVertical: 10 }]}>
                    Your HQ is ready. Add your team by username, or send them an invite link.
                </T>
            )}
            <View style={{ paddingHorizontal: 16, paddingTop: 12 }}><FormError>{err}</FormError></View>
            {me.canManage && (
                <View style={{ borderBottomWidth: 1, borderBottomColor: colors.line, padding: 16 }}>
                    <T display style={{ fontSize: 18 }} accessibilityRole="header">Add someone</T>
                    <View style={{ marginTop: 12, gap: 12 }}>
                        <Field label="Username" value={add.username} onChangeText={(username) => setAdd({ ...add, username })} placeholder="@asha" autoCapitalize="none" autoCorrect={false} />
                        <Field label="Title (optional)" value={add.title} onChangeText={(title) => setAdd({ ...add, title })} placeholder="Designer" maxLength={40} />
                        <Button title="Invite" disabled={!add.username.trim()} onPress={invite} style={{ alignSelf: "flex-start" }} />
                    </View>
                    <View style={{ marginTop: 16 }}>
                        {link ? (
                            <View style={{ gap: 8 }}>
                                <T selectable style={[type.small, { borderRadius: 8, backgroundColor: colors.surface, paddingHorizontal: 12, paddingVertical: 8 }]}>{link}</T>
                                <Button variant="quiet" icon={Share2} title="Share" onPress={share} style={{ alignSelf: "flex-start" }} />
                            </View>
                        ) : (
                            <Button variant="quiet" title="Make an invite link" onPress={makeLink} style={{ alignSelf: "flex-start" }} />
                        )}
                        <T muted style={{ fontSize: 12, marginTop: 8 }}>The link works 10 times and for 7 days. Anyone who has it can join the team.</T>
                    </View>
                </View>
            )}
            {team.map((m) => (
                <View key={m.id} style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 12, borderBottomWidth: 1, borderBottomColor: colors.line, paddingHorizontal: 16, paddingVertical: 12 }}>
                    <Avatar user={m} size={40} />
                    <View style={{ flex: 1, minWidth: 140 }}>
                        <T style={{ fontWeight: "500" }} numberOfLines={1} onPress={() => navigation.push("Profile", { username: m.username })}>{m.name || m.username}</T>
                        {editing?.id === m.id ? (
                            <View style={{ marginTop: 4, flexDirection: "row", gap: 8, alignItems: "center" }}>
                                <Field style={{ flex: 1 }} accessibilityLabel="Title" value={editing.title} maxLength={40} onChangeText={(title) => setEditing({ ...editing, title })} autoFocus />
                                <Button title="Save" onPress={saveTitle} />
                            </View>
                        ) : (
                            <T muted style={type.small} numberOfLines={1}>
                                {[m.title, m.status === "invited" && "Invited", m.permission === "owner" && "Founder"].filter(Boolean).filter((x, i, a) => a.indexOf(x) === i).join(" · ") || "Team member"}
                            </T>
                        )}
                    </View>
                    {editing?.id !== m.id && (
                        <View style={{ flexDirection: "row", gap: 8 }}>
                            {me.canManage && <Button variant="quiet" title="Title" onPress={() => setEditing({ id: m.id, title: m.title || "" })} />}
                            {m.permission !== "owner" && (me.canManage || m.id === user.id) && (
                                <Button variant="danger" title={m.id === user.id ? "Leave" : m.status === "invited" ? "Cancel" : "Remove"} onPress={() => remove(m)} />
                            )}
                        </View>
                    )}
                </View>
            ))}
        </>
    );
}

function ShipLog({ hqId, navigation }) {
    const { data, error, loading, retry } = useLoad(() => api(`/hq/${hqId}/shipped`), [hqId]);
    if (loading) return <Loading />;
    if (error) return <ErrorState error={error} onRetry={retry} />;
    if (!data.items.length) return <Empty title="Nothing shipped yet">Work the founder approves with Ship it lands here, newest first.</Empty>;
    return data.items.map((i) => (
        <Pressable
            key={i.id}
            onPress={() => navigation.push("HqItem", { id: hqId, itemId: i.id })}
            style={({ pressed }) => ({ flexDirection: "row", alignItems: "flex-start", gap: 12, borderBottomWidth: 1, borderBottomColor: colors.line, paddingHorizontal: 16, paddingVertical: 14, backgroundColor: pressed ? colors.surface : "transparent" })}
        >
            <View style={{ marginTop: 6, width: 10, height: 10, borderRadius: 5, backgroundColor: colors.go }} />
            <View style={{ flex: 1, minWidth: 0 }}>
                <T style={{ fontWeight: "500" }}>{i.title}</T>
                <T muted style={type.small}>{i.assignees.map((a) => a.name || a.username).join(", ") || "The team"} · Week {i.week} · {timeAgo(i.shippedAt)}</T>
            </View>
        </Pressable>
    ));
}

function Report({ r }) {
    const d = r.data;
    const List = ({ title, rows, render }) =>
        rows.length > 0 && (
            <View style={{ marginTop: 12 }}>
                <T soft style={[type.small, { fontWeight: "500" }]}>{title}</T>
                <View style={{ marginTop: 4, gap: 4 }}>{rows.map((x, i) => <T key={i} style={type.small}>{render(x)}</T>)}</View>
            </View>
        );
    const cell = { flex: 1, fontSize: 14 };
    return (
        <View style={{ borderBottomWidth: 1, borderBottomColor: colors.line, padding: 16 }}>
            <T display style={{ fontSize: 18 }}>Build Week {r.week}</T>
            <T muted style={{ fontSize: 12 }}>Made {fullDate(r.generatedAt)}</T>
            {!!d.goal && (
                <T style={[type.small, { marginTop: 8 }]}>
                    Goal: {d.goal}{" "}
                    <T style={[type.small, { color: d.goalMet ? colors.go : colors.muted }]}>({d.progress.shipped}/{d.progress.total}{d.goalMet ? ", met" : ""})</T>
                </T>
            )}
            <List title="Shipped" rows={d.shipped} render={(x) => <>{x.title} <T muted style={type.small}>· {x.who}</T></>} />
            <List title="Overdue" rows={d.overdue} render={(x) => <>{x.title} <T style={[type.small, { color: colors.alert }]}>· {x.days} {x.days === 1 ? "day" : "days"} late</T> <T muted style={type.small}>· {x.who}</T></>} />
            <List title="Waiting for review" rows={d.waitingReview} render={(x) => <>{x.title} <T muted style={type.small}>· {x.who}</T></>} />
            <View style={{ marginTop: 12 }}>
                <View style={{ flexDirection: "row", paddingVertical: 4 }}>
                    {["Person", "Assigned", "Shipped", "Late"].map((h, i) => <T key={h} muted style={[cell, i === 0 && { flex: 2 }]}>{h}</T>)}
                </View>
                {d.members.map((m) => (
                    <View key={m.username || m.name} style={{ flexDirection: "row", borderTopWidth: 1, borderTopColor: colors.line, paddingVertical: 6 }}>
                        <T style={[cell, { flex: 2 }]} numberOfLines={1}>{m.name}{m.title ? <T muted style={cell}> · {m.title}</T> : null}</T>
                        <T style={cell}>{m.assigned}</T>
                        <T style={cell}>{m.shipped}</T>
                        <T style={cell}>{m.overdue}</T>
                    </View>
                ))}
            </View>
            {!d.shipped.length && !d.overdue.length && !d.waitingReview.length && <T muted style={[type.small, { marginTop: 8 }]}>A quiet week: nothing shipped, late or waiting.</T>}
        </View>
    );
}

function Reports({ hqId }) {
    const { data, error, loading, retry, set } = useLoad(() => api(`/hq/${hqId}/reports`), [hqId]);
    const [busy, setBusy] = useState(false);
    const [err, setErr] = useState("");
    const make = async () => {
        setErr("");
        setBusy(true);
        try {
            const { report } = await api(`/hq/${hqId}/reports`, { method: "POST" });
            set({ reports: [report, ...data.reports] });
        } catch (x) {
            setErr(x.message);
        } finally {
            setBusy(false);
        }
    };
    if (loading) return <Loading />;
    if (error) return <ErrorState error={error} onRetry={retry} />;
    return (
        <>
            <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 12, borderBottomWidth: 1, borderBottomColor: colors.line, padding: 16 }}>
                <T soft style={[type.small, { flex: 1, minWidth: 160 }]}>A summary of the last 7 days: what shipped, what's late, who did what.</T>
                <Button title={busy ? "Making…" : "Make a report"} busy={busy} onPress={make} />
            </View>
            <View style={{ paddingHorizontal: 16, paddingTop: 12 }}><FormError>{err}</FormError></View>
            {data.reports.length ? data.reports.map((r) => <Report key={r.id} r={r} />) : <Empty title="No reports yet">Make one any time. It's saved here so you can compare weeks.</Empty>}
        </>
    );
}

export default function Hq({ route, navigation }) {
    const { id, isNew } = route.params;
    const [tab, setTab] = useState(route.params.tab || "");
    const { data, error, loading, retry } = useLoad(() => api(`/hq/${id}`), [id]);
    useLive("hq:removed", (d) => {
        if (d.hqId === id) navigation.goBack();
    });
    let body;
    if (loading && !data) body = <Loading />;
    else if (error) body = <ErrorState error={error} onRetry={retry} />;
    if (body) return <Screen header={<TopBar back title="HQ" />}>{body}</Screen>;

    const { hq, me } = data;
    const tabs = [["", "Overview"], ["items", "Items"], ["team", "Team"], ["shipped", "Ship Log"], ...(me.canManage ? [["reports", "Reports"]] : [])];
    const header = (
        <View style={{ borderBottomWidth: 1, borderBottomColor: colors.line }}>
            <TopBar back left={<HqLogo hq={hq} size={36} />} title={hq.name} sub={[hq.stage && STAGES[hq.stage], `Build Week ${hq.week}`, me.title].filter(Boolean).join(" · ")} />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 8 }} accessibilityRole="tablist">
                {tabs.map(([key, label]) => (
                    <Pressable
                        key={key}
                        onPress={() => setTab(key)}
                        accessibilityRole="tab"
                        accessibilityState={{ selected: tab === key }}
                        style={{ paddingHorizontal: 12, paddingVertical: 10, borderBottomWidth: 2, borderBottomColor: tab === key ? colors.go : "transparent" }}
                    >
                        <T style={[type.small, { color: tab === key ? colors.ink : colors.muted }]}>{label}</T>
                    </Pressable>
                ))}
                {!!hq.chatId && (
                    <Pressable onPress={() => navigation.push("Chat", { id: hq.chatId })} accessibilityRole="link" style={{ flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 12, paddingVertical: 10 }}>
                        <MessageCircle size={15} color={colors.muted} />
                        <T muted style={type.small}>Chat</T>
                    </Pressable>
                )}
            </ScrollView>
        </View>
    );
    return (
        <Screen scroll header={header}>
            {tab === "" && <Overview data={data} reload={retry} />}
            {tab === "items" && <Items data={data} />}
            {tab === "team" && <Team data={data} reload={retry} isNew={isNew} navigation={navigation} />}
            {tab === "shipped" && <ShipLog hqId={id} navigation={navigation} />}
            {tab === "reports" && me.canManage && <Reports hqId={id} />}
        </Screen>
    );
}
