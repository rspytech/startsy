// The role tag beside a member's name, with their level from the levels game (Search): "L2 Founder · L1 Builder".
// Level 1 keeps the text's own colour, level 2 is startsy green, level 3 gold. No level: "Founder".
// Same as website/src/components/RoleTag.jsx. Put it inside a <T>.
import React from "react";
import { colors } from "../lib/theme";
import { T } from "./ui";

const NAME = { founder: "Founder", builder: "Builder" };
export const levelColor = (level) => (level === 3 ? colors.gold : level === 2 ? colors.go : null);

export function roleParts(user) {
    return ["founder", "builder"]
        .filter((r) => user?.roles?.includes(r))
        .map((r) => {
            const level = user.levels?.[r] || 0;
            return { role: r, level, text: `${level ? `L${level} ` : ""}${NAME[r]}` };
        });
}

export default function RoleTag({ user }) {
    return roleParts(user).map((p, i) => (
        <React.Fragment key={p.role}>
            {i > 0 && " · "}
            {p.level > 1 ? <T style={{ fontSize: undefined, lineHeight: undefined, fontWeight: "500", color: levelColor(p.level) }}>{p.text}</T> : p.text}
        </React.Fragment>
    ));
}

// "L2 Founder · Pune": the tag, then more parts, with " · " between. Use inside a <T>.
export function TagLine({ user, parts = [] }) {
    const rest = parts.filter(Boolean);
    const has = roleParts(user).length > 0;
    return (
        <>
            <RoleTag user={user} />
            {rest.map((p, i) => `${has || i > 0 ? " · " : ""}${p}`).join("")}
        </>
    );
}
