// Cleans what people type before it is saved: HTML tags are dropped (the site shows text and its own safe
// markdown, never stored HTML). Entities that sanitize-html adds are turned back, so "a < b" stays as typed.
import sanitizeHtml from "sanitize-html";

export const clean = (s) =>
  sanitizeHtml(String(s ?? ""), { allowedTags: [], allowedAttributes: {}, disallowedTagsMode: "discard" })
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, "&")
    .trim();

export const slugify = (s) =>
  String(s)
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 70) || "article";
