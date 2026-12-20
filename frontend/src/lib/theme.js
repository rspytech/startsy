// startsy design tokens, the same as the website's (website/src/styles.css, CLAUDE.md section 9,
// "The Night Shift Ledger"): a dark, calm workspace where one green means "go".
export const colors = {
    night: "#0a0a0a",
    surface: "#141515",
    raised: "#1e2020",
    line: "rgba(255,255,255,0.08)",
    lineStrong: "rgba(255,255,255,0.16)",
    ink: "#ffffff",
    soft: "#d4d4d4",
    muted: "#a3a3a3",
    placeholder: "#8a8a8a",
    go: "#00de62",
    goPressed: "#00c457",
    onGo: "#0a0a0a",
    alert: "#f26d6d",
    gold: "#f0bf45", // level 3 and number one in the levels game
    silver: "#cfd4d8",
    bronze: "#d9a273",
};

// Alata for titles, the wordmark and primary buttons; Roboto (Android's own font) for reading and tapping.
export const fonts = {
    display: "Alata",
    sans: undefined,
};

// Text sizes on a phone (2026-12-21, the founder found the website's sizes too big here). Use only these, plus 11 for
// the tab labels and 12/16 for small details. Spacing is in steps of 4.
export const type = {
    body: { fontSize: 14, lineHeight: 20, color: colors.ink },
    small: { fontSize: 13, lineHeight: 18 },
    xs: { fontSize: 12, lineHeight: 16 },
    label: { fontSize: 13, lineHeight: 18, fontWeight: "500", color: colors.soft },
    title: { fontFamily: "Alata", fontSize: 24, lineHeight: 30, color: colors.ink },
    h2: { fontFamily: "Alata", fontSize: 18, lineHeight: 24, color: colors.ink },
    h3: { fontFamily: "Alata", fontSize: 16, lineHeight: 22, color: colors.ink },
};

export const radius = { field: 8, card: 12, sheet: 16, pill: 999 };
