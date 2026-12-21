// The HQs you're on, invitations waiting for you, and "Set up HQ" for a founder who has none (the website's /hq).
// With exactly one HQ and no invitations it opens that HQ straight away, as the website does.
import React, { useEffect, useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { api } from "../../lib/api";
import { useAuth } from "../../lib/auth";
import { STAGES } from "../../lib/format";
import { colors, type } from "../../lib/theme";
import { HqLogo } from "../../components/HqCard";
import TopBar from "../../components/TopBar";
import { Button, Empty, ErrorState, FormError, Loading, Screen, T, useLoad } from "../../components/ui";

export default function HqHome({ navigation }) {
    const { user } = useAuth();
    const { data, error, loading, retry } = useLoad(() => api("/hq/mine"), []);
    const [err, setErr] = useState("");
    const answer = async (id, yes) => {
        setErr("");
        try {
            await api(`/hq/${id}/${yes ? "accept" : "decline"}`, { method: "POST" });
            if (yes) navigation.replace("Hq", { id });
            else retry();
        } catch (e) {
            setErr(e.message);
        }
    };
    useEffect(() => {
        if (data && data.hqs.length === 1 && !data.invites.length) navigation.replace("Hq", { id: data.hqs[0].hq.id });
    }, [data]);
    const founder = user.roles.includes("founder");
    let body;
    if (loading) body = <Loading />;
    else if (error) body = <ErrorState error={error} onRetry={retry} />;
    else {
        const owns = data.hqs.some((x) => x.permission === "owner");
        body = (
            <ScrollView>
                <View style={{ paddingHorizontal: 16 }}><FormError>{err}</FormError></View>
                {data.invites.length > 0 && (
                    <View style={{ borderBottomWidth: 1, borderBottomColor: colors.line, padding: 16 }}>
                        <T display style={{ fontSize: 16, lineHeight: 22 }} accessibilityRole="header">Invitations</T>
                        <View style={{ marginTop: 12, gap: 12 }}>
                            {data.invites.map(({ hq, title }) => (
                                <View key={hq.id} style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 12, borderRadius: 12, borderWidth: 1, borderColor: colors.lineStrong, padding: 12 }}>
                                    <HqLogo hq={hq} size={40} />
                                    <View style={{ flex: 1, minWidth: 120 }}>
                                        <T display numberOfLines={1}>{hq.name}</T>
                                        <T muted style={type.small}>{title ? `As ${title}` : "Join the team"}</T>
                                    </View>
                                    <View style={{ flexDirection: "row", gap: 8 }}>
                                        <Button title="Join" onPress={() => answer(hq.id, true)} />
                                        <Button variant="quiet" title="Decline" onPress={() => answer(hq.id, false)} />
                                    </View>
                                </View>
                            ))}
                        </View>
                    </View>
                )}
                {data.hqs.length
                    ? data.hqs.map(({ hq, title }) => (
                          <Pressable
                              key={hq.id}
                              onPress={() => navigation.push("Hq", { id: hq.id })}
                              style={({ pressed }) => ({ flexDirection: "row", alignItems: "center", gap: 12, borderBottomWidth: 1, borderBottomColor: colors.line, padding: 16, backgroundColor: pressed ? colors.surface : "transparent" })}
                          >
                              <HqLogo hq={hq} size={44} />
                              <View style={{ flex: 1, minWidth: 0 }}>
                                  <T display style={{ fontSize: 16, lineHeight: 22 }} numberOfLines={1}>{hq.name}</T>
                                  <T muted style={type.small}>{[title, hq.stage && STAGES[hq.stage], `Build Week ${hq.week}`].filter(Boolean).join(" · ")}</T>
                              </View>
                          </Pressable>
                      ))
                    : !data.invites.length && (
                          <Empty
                              title="You're not on a team yet"
                              action={founder ? <Button title="Set up HQ" onPress={() => navigation.replace("HqSetup")} /> : <Button variant="quiet" title="Back to the Community" onPress={() => navigation.navigate("Tabs", { screen: "Home" })} />}
                          >
                              {founder ? "Run your startup from here. Add your team, assign work, get a weekly report." : "When a founder adds you to their team, it shows here."}
                          </Empty>
                      )}
                {!owns && data.hqs.length > 0 && founder && (
                    <View style={{ padding: 16 }}>
                        <Button variant="quiet" title="Set up your own HQ" onPress={() => navigation.push("HqSetup")} style={{ alignSelf: "flex-start" }} />
                    </View>
                )}
            </ScrollView>
        );
    }
    return <Screen header={<TopBar back title="HQ" />}>{body}</Screen>;
}
