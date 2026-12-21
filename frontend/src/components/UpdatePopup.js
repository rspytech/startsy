// Pops up over the feed when a newer startsy is ready (lib/update.js).
import React, { useState } from "react";
import { Linking, View } from "react-native";
import { installInside, useUpdate, VERSION } from "../lib/update";
import { colors, type } from "../lib/theme";
import Dot from "./Dot";
import { Download, RefreshCw } from "./icons";
import { Sheet } from "./sheets";
import { Button, FormError, T } from "./ui";

export default function UpdatePopup() {
    const { update, later } = useUpdate();
    const [busy, setBusy] = useState(false);
    const [started, setStarted] = useState(false);
    const [error, setError] = useState("");
    const apk = update?.kind === "apk";
    const go = async () => {
        setError("");
        try {
            if (apk) {
                await Linking.openURL(update.url);
                return setStarted(true);
            }
            setBusy(true);
            await installInside(); // restarts the app
        } catch {
            setBusy(false);
            setError(apk ? "The download did not open. Try again." : "The update did not download. Check your connection and try again.");
        }
    };
    const notes = (update?.notes || "").split("\n").map((n) => n.replace(/^[-•*]\s*/, "").trim()).filter(Boolean);
    return (
        <Sheet open={!!update} onClose={later}>
            <View style={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 12 }}>
                <View style={{ flexDirection: "row", alignItems: "flex-end", gap: 8, marginLeft: -28 }}>
                    <Dot px={2.5} pose={started ? { eyes: "happy", arms: "thumb" } : { eyes: "happy", arms: "up" }} />
                </View>
                <T style={[type.h2, { marginTop: 16 }]} accessibilityRole="header">{started ? "Almost there" : "A new startsy is ready"}</T>
                {started ? (
                    <T soft style={{ marginTop: 8 }}>When the download finishes, open the file and tap Update. Your account and posts stay as they are.</T>
                ) : (
                    <>
                        {apk && <T muted style={[type.small, { marginTop: 4 }]}>Version {update.version}. You have {VERSION}.</T>}
                        {notes.length > 0 ? (
                            <View style={{ marginTop: 12, gap: 8 }}>
                                {notes.map((n) => (
                                    <View key={n} style={{ flexDirection: "row", gap: 12 }}>
                                        <View style={{ marginTop: 8, width: 4, height: 4, backgroundColor: colors.go }} />
                                        <T soft style={{ flex: 1 }}>{n}</T>
                                    </View>
                                ))}
                            </View>
                        ) : (
                            <T soft style={{ marginTop: 8 }}>{apk ? "Download it and install it over this one." : "It takes a few seconds, then the app restarts."}</T>
                        )}
                    </>
                )}
                <View style={{ marginTop: 16, gap: 8 }}>
                    <FormError>{error}</FormError>
                    <Button size="lg" variant={started ? "quiet" : "go"} icon={apk ? Download : RefreshCw} title={started ? "Download again" : apk ? "Download update" : busy ? "Updating…" : "Update now"} busy={busy} onPress={go} />
                    <Button variant="text" style={{ alignSelf: "center", minHeight: 44 }} title={started ? "Close" : "Later"} disabled={busy} onPress={later} />
                </View>
            </View>
        </Sheet>
    );
}
