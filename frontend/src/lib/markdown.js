// The small markdown the website supports (website/src/lib/markdown.jsx), drawn with React Native text:
// ## and ### headings, paragraphs, - and 1. lists, > quotes, **bold**, *italic*, `code`, [text](https://link)
// and bare https:// links. Nothing a person types can run as code.
import React from "react";
import { Linking, View } from "react-native";
import { colors } from "./theme";
import { T } from "../components/ui";

const INLINE = /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)|(https?:\/\/[^\s<]+[^\s<.,;:!?)\]'"])|\*\*([^*]+)\*\*|\*([^*\s][^*]*)\*|`([^`]+)`/g;

const open = (url) => Linking.openURL(url).catch(() => {});

function inline(text, keyBase, base) {
    const out = [];
    let last = 0;
    let m;
    let i = 0;
    INLINE.lastIndex = 0;
    while ((m = INLINE.exec(text))) {
        if (m.index > last) out.push(text.slice(last, m.index));
        const k = `${keyBase}-${i++}`;
        const link = [base, { color: colors.go, textDecorationLine: "underline" }];
        if (m[1]) out.push(<T key={k} style={link} onPress={() => open(m[2])} accessibilityRole="link">{m[1]}</T>);
        else if (m[3]) out.push(<T key={k} style={link} onPress={() => open(m[3])} accessibilityRole="link">{m[3].replace(/^https?:\/\//, "")}</T>);
        else if (m[4]) out.push(<T key={k} style={[base, { fontWeight: "500", color: colors.ink }]}>{m[4]}</T>);
        else if (m[5]) out.push(<T key={k} style={[base, { fontStyle: "italic" }]}>{m[5]}</T>);
        else if (m[6]) out.push(<T key={k} style={[base, { fontFamily: "monospace", backgroundColor: colors.raised }]}>{m[6]}</T>);
        last = INLINE.lastIndex;
    }
    if (last < text.length) out.push(text.slice(last));
    return out;
}

function blocksOf(text) {
    const blocks = [];
    const lines = String(text).replace(/\r\n/g, "\n").split("\n");
    let para = [];
    let list = null;
    const flushPara = () => {
        if (para.length) blocks.push({ t: "p", text: para.join(" ") });
        para = [];
    };
    const flushList = () => {
        if (list) blocks.push(list);
        list = null;
    };
    for (const raw of lines) {
        const line = raw.trimEnd();
        let m;
        if (!line.trim()) {
            flushPara();
            flushList();
            continue;
        }
        if ((m = line.match(/^(#{2,3})\s+(.*)/))) {
            flushPara();
            flushList();
            blocks.push({ t: m[1].length === 2 ? "h2" : "h3", text: m[2] });
            continue;
        }
        if ((m = line.match(/^#\s+(.*)/))) {
            flushPara();
            flushList();
            blocks.push({ t: "h2", text: m[1] });
            continue;
        }
        if ((m = line.match(/^\s*[-*]\s+(.*)/))) {
            flushPara();
            if (list?.t !== "ul") {
                flushList();
                list = { t: "ul", items: [] };
            }
            list.items.push(m[1]);
            continue;
        }
        if ((m = line.match(/^\s*\d+[.)]\s+(.*)/))) {
            flushPara();
            if (list?.t !== "ol") {
                flushList();
                list = { t: "ol", items: [] };
            }
            list.items.push(m[1]);
            continue;
        }
        if ((m = line.match(/^>\s?(.*)/))) {
            flushPara();
            flushList();
            blocks.push({ t: "q", text: m[1] });
            continue;
        }
        flushList();
        para.push(line.trim());
    }
    flushPara();
    flushList();
    return blocks;
}

// big: the long-form article style (.prose-startsy on the website). lines: cut the text after this many lines.
export function Markdown({ text = "", big = false, lines, style }) {
    const base = big ? { fontSize: 17, lineHeight: 29, color: colors.soft } : { fontSize: 15, lineHeight: 23, color: colors.soft };
    const blocks = blocksOf(text);
    if (lines) {
        // A preview: one block of text, cut after `lines` lines (like line-clamp on the website).
        return (
            <T style={[base, style]} numberOfLines={lines}>
                {blocks.map((b, i) => (
                    <T key={i} style={base}>
                        {i > 0 ? "\n" : ""}
                        {b.items ? b.items.map((it, j) => `${b.t === "ol" ? `${j + 1}.` : "•"} ${it}`).join("\n") : b.text.replace(/\*\*|`/g, "")}
                    </T>
                ))}
            </T>
        );
    }
    return (
        <View style={[{ gap: big ? 16 : 8 }, style]}>
            {blocks.map((b, i) => {
                if (b.t === "ul" || b.t === "ol")
                    return (
                        <View key={i} style={{ gap: 4 }}>
                            {b.items.map((it, j) => (
                                <View key={j} style={{ flexDirection: "row", gap: 8, paddingLeft: 4 }}>
                                    <T style={[base, { color: colors.go }]}>{b.t === "ol" ? `${j + 1}.` : "•"}</T>
                                    <T style={[base, { flex: 1 }]}>{inline(it, `${i}-${j}`, base)}</T>
                                </View>
                            ))}
                        </View>
                    );
                if (b.t === "h2")
                    return <T key={i} display style={{ fontSize: big ? 24 : 18, lineHeight: big ? 30 : 24, color: colors.ink, marginTop: big ? 12 : 4 }}>{inline(b.text, i, base)}</T>;
                if (b.t === "h3")
                    return <T key={i} style={{ fontSize: big ? 18 : 16, lineHeight: 24, fontWeight: "500", color: colors.ink, marginTop: big ? 8 : 2 }}>{inline(b.text, i, base)}</T>;
                if (b.t === "q")
                    return (
                        <View key={i} style={{ borderLeftWidth: 1, borderLeftColor: colors.go, paddingLeft: 16 }}>
                            <T style={[base, { color: colors.muted }]}>{inline(b.text, i, base)}</T>
                        </View>
                    );
                return <T key={i} style={base}>{inline(b.text, i, base)}</T>;
            })}
        </View>
    );
}

// Plain-text preview (for cards).
export const plain = (text = "") =>
    text
        .replace(/[#>*`_]/g, "")
        .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
        .replace(/\s+/g, " ")
        .trim();
