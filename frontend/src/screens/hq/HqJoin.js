// The invite link a founder shares (startsy.in/hq/join/<token>): shows whose team it is, then Join.
// Same as website/src/pages/app/hq/HqJoin.jsx.
import React, { useEffect, useState } from "react";
import { View } from "react-native";
import { api } from "../../lib/api";
import { STAGES } from "../../lib/format";
import { HqLogo } from "../../components/HqCard";
import TopBar from "../../components/TopBar";
import { Button, Empty, ErrorState, FormError, Loading, Screen, T, useLoad } from "../../components/ui";

export default function HqJoin({ route, navigation }) {
    const { token } = route.params;
    const { data, error, loading, retry } = useLoad(() => api(`/hq/invites/${encodeURIComponent(token)}`), [token]);
    const [err, setErr] = useState("");
    const [busy, setBusy] = useState(false);
    useEffect(() => {
        if (data?.alreadyMember) navigation.replace("Hq", { id: data.hq.id });
    }, [data]);
    const join = async () => {
        setBusy(true);
        setErr("");
        try {
            const { hq } = await api("/hq/join", { method: "POST", body: { token } });
            navigation.replace("Hq", { id: hq.id });
        } catch (e) {
            setErr(e.message);
            setBusy(false);
        }
    };
    let body;
    if (loading || data?.alreadyMember) body = <Loading />;
    else if (error) body = error.status === 404 ? <Empty title="This link has expired">Ask the founder for a new invite link.</Empty> : <ErrorState error={error} onRetry={retry} />;
    else
        body = (
            <View style={{ paddingHorizontal: 16, paddingVertical: 40, alignItems: "center" }}>
                <HqLogo hq={data.hq} size={64} />
                <T display style={{ marginTop: 16, fontSize: 20, lineHeight: 26, textAlign: "center" }}>Join {data.hq.name}</T>
                <T soft style={{ marginTop: 4, textAlign: "center" }}>
                    {data.owner?.name || data.owner?.username} invited you to their team{data.hq.stage ? ` (${STAGES[data.hq.stage]})` : ""}.
                </T>
                {!!data.hq.oneLiner && <T muted style={{ marginTop: 8, textAlign: "center" }}>{data.hq.oneLiner}</T>}
                <View style={{ marginTop: 24, alignSelf: "stretch", gap: 12 }}>
                    <FormError>{err}</FormError>
                    <Button size="lg" title={busy ? "Joining…" : "Join the team"} busy={busy} onPress={join} />
                    <T muted style={{ fontSize: 13, lineHeight: 18, textAlign: "center" }}>You'll be added to the team chat. You can leave any time.</T>
                </View>
            </View>
        );
    return <Screen header={<TopBar back title="Join a team" />}>{body}</Screen>;
}
