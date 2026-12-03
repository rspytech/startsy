---
name: Startsy
description: The network for India's first-time founders and the builders who join them (R1, 2026-12-03: brand colours from the restructure plan)
colors:
  night: "#0A0A0A"
  surface: "#141515"
  surface-raised: "#1E2020"
  hairline: "rgba(255,255,255,0.08)"
  hairline-strong: "rgba(255,255,255,0.14)"
  text: "#FFFFFF"
  text-secondary: "#cccccc"
  text-muted: "#a1a1aa"
  go-green: "#00DE62"
  go-green-pressed: "#00C457"
  ink-on-green: "#0A0A0A"
  alert-red: "#f26d6d"
typography:
  display:
    fontFamily: "Alata, Roboto, sans-serif"
    fontSize: "2rem"
    fontWeight: 400
    lineHeight: 1.15
  headline:
    fontFamily: "Alata, Roboto, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 400
    lineHeight: 1.2
  title:
    fontFamily: "Roboto, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 500
    lineHeight: 1.35
  body:
    fontFamily: "Roboto, system-ui, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Roboto, system-ui, sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 500
    lineHeight: 1.3
rounded:
  control: "8px"
  card: "12px"
  sheet: "16px"
  pill: "999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "32px"
components:
  button-primary:
    backgroundColor: "{colors.go-green}"
    textColor: "{colors.ink-on-green}"
    rounded: "{rounded.pill}"
    padding: "10px 16px"
  button-primary-hover:
    backgroundColor: "{colors.go-green-pressed}"
  button-quiet:
    backgroundColor: "transparent"
    textColor: "{colors.text}"
    rounded: "{rounded.control}"
    padding: "10px 16px"
  card:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.card}"
    padding: "16px"
  input:
    backgroundColor: "{colors.night}"
    textColor: "{colors.text}"
    rounded: "{rounded.control}"
    padding: "10px 12px"
---

# Design System: Startsy

## Overview
**North Star: "The Night Shift Ledger."** Founders do the real work late, on a phone, between other jobs.
The interface is a dark, calm workspace that gets out of the way; the one green means "go": the next action,
the thing that moved. Confident, direct, a little bold, like startsy.in. Never a generic SaaS template:
no gradients, glows, glass, emoji labels or purple. Mode: **Operate** (an app people use daily).

## Colors
One neutral ramp from the website's background (`night` → `surface` → `surface-raised`), separated by
hairlines, not shadows. `go-green` is the only accent: the primary action, the active tab, upvoted state,
unread dot. Text on green is always `ink-on-green` (contrast 9.9:1). `alert-red` only for destructive actions
and errors. Body text `text-secondary` on `night` is 12.8:1, `text-muted` 7.5:1 (both pass WCAG AA).

## Typography
Roboto for everything you read and tap; Alata only for page titles, the wordmark and primary buttons, as on
the website. Hierarchy from size and colour, weights 400/500 only. Sentence case. Numbers `tabular-nums`.

## Layout
Mobile-first: one column at 360px with 16px gutters and a bottom tab bar (Feed, Search, Create, Inbox, Profile),
like the app. From 1024px the tabs move to a 240px left rail and content sits in a 640px column; wide
screens add a 320px right column for context (suggestions, newsletter). Checked at 360, 768, 1280, 1440.

## Entry page (startsy.in/)
The name is always written in lowercase: **startsy**.
Kept from the old startsy.in (2025): smooth "glide" scrolling (Lenis, lerp 0.05), the big green "startsy." word (Poppins Bold,
drawn as text) that opens out and zooms as you scroll, three colour-drawn cards (green marble, white, grey
plastic) that float past at different speeds, "Starting made easy." with a
moving focus frame (TrueFocus), and sections that rise 48px into view over 0.75s. Hero background `#16181A`.
All of it stops for people who turn off motion on their device.

## Elevation & Depth
Flat and tonal. Depth = a step up the ramp plus a hairline. Only floating things (menus, sheets, toasts) get a
soft neutral shadow `0 12px 32px rgba(0,0,0,0.45)`.

## Shapes
Buttons are pills, as on the old startsy.in. Text fields 8px, cards 12px, sheets 16px, avatars and chips are pills. Inner radius =
outer minus padding.

## Components
- **Buttons:** primary green with dark ink (one per view); quiet outline for the rest; destructive = red outline
  that fills on hover. Press = scale 0.98, 100ms.
- **Inputs:** `night` fill, strong hairline, green border on focus plus a 3px green ring at 20%.
- **Post card:** author row (avatar 40, name, role, time), body, action row (upvote, comment, save, share) as
  16px line icons in `text-muted`, upvoted turns green.
- **Skeletons:** `surface-raised` blocks, no shimmer; fade in content in 200ms.
- **Motion:** 150–250ms, ease `cubic-bezier(0.2,0,0,1)`, transform and opacity only, off under
  `prefers-reduced-motion`.
- **Focus:** visible 2px green outline with 2px offset on every interactive element.

## Do's and Don'ts
- Do keep one green action per screen. Don't colour icons or labels for decoration.
- Do use real states: skeleton, empty, error with retry, offline. Don't leave a blank screen while the server wakes.
- Don't use gradients, glows, glassmorphism, emoji as icons, uppercase tracked labels or exclamation marks.
