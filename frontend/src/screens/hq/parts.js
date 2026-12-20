// Small pieces shared by the HQ screens: status names, an action-item row, and a preview card for submitted
// links and files. Same as website/src/pages/app/hq/parts.jsx.
import React from "react";
import { Image, Linking, Pressable, View } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { colors, type } from "../../lib/theme";
import { FileText, Link2 } from "../../components/icons";
import { T } from "../../components/ui";

export const STATUS = { todo: "To do", doing: "Doing", in_review: "In review", shipped: "Shipped" };
const PILL = {
    todo: { borderWidth: 1, borderColor: colors.lineStrong, color: colors.soft },
    doing: { backgroundColor: "rgba(255,255,255,0.1)", color: colors.ink },
    in_review: { backgroundColor: "rgba(245,184,61,0.15)", color: "#F5B83D" },
    shipped: { backgroundColor: "rgba(31,214,92,0.15)", color: "#1FD65C" },
};

export function StatusPill({ status }) {
    const { color, ...box } = PILL[status];
    return (
        <View style={[{ height: 24, paddingHorizontal: 8, borderRadius: 12, justifyContent: "center" }, box]}>
            <T style={{ fontSize: 12, lineHeight: 16, fontWeight: "500", color }}>{STATUS[status]}</T>
        </View>
    );
}

const dayFmt = (d) => new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
export function dueLabel(item) {
    if (!item.dueAt || item.status === "shipped") return "";
    const days = Math.ceil((new Date(item.dueAt) - Date.now()) / 864e5);
    if (days < 0) return `Overdue · ${dayFmt(item.dueAt)}`;
    if (days === 0) return "Due today";
    if (days === 1) return "Due tomorrow";
    return `Due ${dayFmt(item.dueAt)}`;
}

export function ItemRow({ hqId, item }) {
    const navigation = useNavigation();
    const due = dueLabel(item);
    const who = item.assignees.map((a) => a.name || a.username).join(", ") || "Unassigned";
    return (
        <Pressable
            onPress={() => navigation.push("HqItem", { id: hqId, itemId: item.id })}
            style={({ pressed }) => ({ flexDirection: "row", alignItems: "flex-start", gap: 12, borderBottomWidth: 1, borderBottomColor: colors.line, paddingHorizontal: 16, paddingVertical: 12, backgroundColor: pressed ? colors.surface : "transparent" })}
        >
            <View style={{ flex: 1, minWidth: 0 }}>
                <T style={{ fontWeight: "500" }}>
                    {item.priority === "high" && <T style={{ color: colors.alert }}>● </T>}
                    {item.title}
                </T>
                <T muted style={[type.small, { marginTop: 2 }]}>
                    {who}
                    {!!due && (
                        <>
                            {" · "}
                            <T style={[type.small, { color: due.startsWith("Overdue") ? colors.alert : colors.muted }]}>{due}</T>
                        </>
                    )}
                </T>
            </View>
            <StatusPill status={item.status} />
        </Pressable>
    );
}

export function AttachmentCard({ a }) {
    const { title, image, meta } = a.preview || {};
    const Icon = a.provider === "upload" && meta === "PDF" ? FileText : Link2;
    let host = "";
    try {
        host = new URL(a.url).hostname;
    } catch {
        /* not a full address */
    }
    return (
        <Pressable
            onPress={() => Linking.openURL(a.url).catch(() => {})}
            accessibilityRole="link"
            style={({ pressed }) => ({ flexDirection: "row", alignItems: "center", gap: 12, borderRadius: 12, borderWidth: 1, borderColor: colors.lineStrong, padding: 8, backgroundColor: pressed ? colors.surface : "transparent" })}
        >
            {image ? (
                <Image source={{ uri: image }} style={{ width: 48, height: 48, borderRadius: 8 }} />
            ) : (
                <View style={{ width: 48, height: 48, borderRadius: 8, backgroundColor: colors.surface, alignItems: "center", justifyContent: "center" }}>
                    <Icon size={20} color={colors.soft} />
                </View>
            )}
            <View style={{ flex: 1, minWidth: 0 }}>
                <T style={[type.small, { fontWeight: "500" }]} numberOfLines={1}>{title || a.url}</T>
                <T muted style={{ fontSize: 12, lineHeight: 16 }} numberOfLines={1}>{meta || host}</T>
            </View>
        </Pressable>
    );
}
