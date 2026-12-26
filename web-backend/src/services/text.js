// Cleans what people type before it is saved: HTML tags are dropped (the site shows text and its own safe
// markdown, never stored HTML). Entities that sanitize-html adds are turned back, so "a < b" stays as typed.
import { createRequire } from "node:module";

const load = createRequire(import.meta.url);
let sanitizeHtml = null; // loaded with the first text that has a "<" or a "&": without either there is nothing to clean

export const clean = (s) => (/[<&]/.test(s) ? strip(String(s)) : String(s ?? "").trim());
const strip = (s) =>
  (sanitizeHtml ||= load("sanitize-html"))(s, { allowedTags: [], allowedAttributes: {}, disallowedTagsMode: "discard" })
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, "&")
    .trim();

export const wordsOf = (q) => q.split(/\s+/).slice(0, 4).map((w) => new RegExp(w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i")); // for finding people: each word anywhere in one of their fields
export const slugify = (s) =>
  String(s)
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 70) || "article";
