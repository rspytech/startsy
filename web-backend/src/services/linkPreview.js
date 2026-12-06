// Preview cards for links in submitted work (GitHub, Figma, Canva, anything else).
// Providers are small entries { id, label, match(url), fetchPreview(url) }; add one to PROVIDERS to support a
// new site. The generic provider (page title and image) catches everything else.
//
// Safety (the server fetches a URL someone typed, so it must not be tricked into reaching our own network):
// https only, port 443 only, every address the name resolves to must be public (checked at connect time, so a
// DNS answer can't change in between), redirects re-checked (3 at most), 3 s timeout, 1 MB at most.
import https from "node:https";
import dns from "node:dns";
import net from "node:net";
import env from "../config/env.js";

// ---------- address checks ----------
const V4_BLOCKED = [
  ["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8], ["169.254.0.0", 16], ["172.16.0.0", 12],
  ["192.0.0.0", 24], ["192.0.2.0", 24], ["192.168.0.0", 16], ["198.18.0.0", 15], ["198.51.100.0", 24], ["203.0.113.0", 24], ["224.0.0.0", 3],
];
const v4num = (ip) => ip.split(".").reduce((n, x) => n * 256 + Number(x), 0);
export function isPrivateIp(ip) {
  if (net.isIPv4(ip)) return V4_BLOCKED.some(([base, bits]) => Math.floor(v4num(ip) / 2 ** (32 - bits)) === Math.floor(v4num(base) / 2 ** (32 - bits)));
  if (!net.isIPv6(ip)) return true;
  const x = ip.toLowerCase();
  const mapped = x.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
  if (mapped) return isPrivateIp(mapped[1]);
  const hexMapped = x.match(/^::ffff:([0-9a-f]{1,4}):([0-9a-f]{1,4})$/); // the URL parser writes ::ffff:127.0.0.1 as ::ffff:7f00:1
  if (hexMapped) {
    const [a, b] = hexMapped.slice(1).map((h) => parseInt(h, 16));
    return isPrivateIp(`${a >> 8}.${a & 255}.${b >> 8}.${b & 255}`);
  }
  return x === "::" || x === "::1" || /^f[cd]/.test(x) || /^fe[89ab]/.test(x) || x.startsWith("ff") || x.startsWith("64:ff9b") || x.startsWith("2001:db8");
}

// The URL as it may be fetched, or null.
export function checkUrl(raw) {
  let u;
  try {
    u = new URL(String(raw).trim());
  } catch {
    return null;
  }
  if (u.protocol !== "https:" || (u.port && u.port !== "443") || u.username || u.password) return null;
  const host = u.hostname.replace(/^\[|\]$/g, "");
  if (net.isIP(host) && isPrivateIp(host)) return null;
  if (host === "localhost" || host.endsWith(".localhost") || host.endsWith(".internal") || host.endsWith(".local") || !host.includes(".")) return null;
  return u;
}

// Used by https.request: resolves the name and refuses private answers (so no DNS-rebinding trick).
function safeLookup(hostname, options, cb) {
  dns.lookup(hostname, { all: true }, (err, addrs) => {
    if (err) return cb(err);
    if (!addrs.length || addrs.some((a) => isPrivateIp(a.address))) return cb(new Error("blocked address"));
    if (options?.all) return cb(null, addrs);
    cb(null, addrs[0].address, addrs[0].family);
  });
}

const MAX_BYTES = 1024 * 1024;
const TIMEOUT = 3000;

// GET a public https URL; resolves { status, type, body } (body: text, cut at 1 MB). Throws when blocked.
export function safeGet(raw, { redirects = 3, accept = "text/html,application/json" } = {}) {
  const u = checkUrl(raw);
  if (!u) return Promise.reject(new Error("blocked url"));
  return new Promise((resolve, reject) => {
    const req = https.get(u, { lookup: safeLookup, timeout: TIMEOUT, headers: { "user-agent": "startsy-link-preview", accept } }, (res) => {
      if ([301, 302, 303, 307, 308].includes(res.statusCode) && res.headers.location) {
        res.resume();
        if (!redirects) return reject(new Error("too many redirects"));
        return resolve(safeGet(new URL(res.headers.location, u).href, { redirects: redirects - 1, accept }));
      }
      let size = 0;
      const chunks = [];
      res.on("data", (c) => {
        size += c.length;
        if (size > MAX_BYTES) return res.destroy(); // keep what we have
        chunks.push(c);
      });
      res.on("close", () => resolve({ status: res.statusCode, type: res.headers["content-type"] || "", body: Buffer.concat(chunks).toString("utf8") }));
      res.on("error", reject);
    });
    req.on("timeout", () => req.destroy(new Error("timeout")));
    req.on("error", reject);
    setTimeout(() => req.destroy(new Error("timeout")), TIMEOUT * 2).unref(); // whole request, not just idle time
  });
}

// ---------- providers ----------
const decode = (s) => String(s || "").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").trim();
const meta = (html, prop) => decode(html.match(new RegExp(`<meta[^>]+(?:property|name)=["']${prop}["'][^>]*content=["']([^"']*)`, "i"))?.[1] || html.match(new RegExp(`<meta[^>]+content=["']([^"']*)["'][^>]*(?:property|name)=["']${prop}["']`, "i"))?.[1]);
const httpsOnly = (img) => (/^https:\/\//.test(img || "") ? img : "");

async function pagePreview(url) {
  const r = await safeGet(url);
  if (!/html/i.test(r.type)) return { title: new URL(url).hostname, image: "", meta: "" };
  const title = meta(r.body, "og:title") || decode(r.body.match(/<title[^>]*>([^<]*)/i)?.[1]) || new URL(url).hostname;
  return { title: title.slice(0, 200), image: httpsOnly(meta(r.body, "og:image")), meta: (meta(r.body, "og:description") || "").slice(0, 200) };
}

const GH = /^https:\/\/(?:www\.)?github\.com\/([\w.-]+)\/([\w.-]+)(?:\/(pull|issues|commit)\/(\w+))?/i;

export const PROVIDERS = [
  {
    id: "github",
    label: "GitHub",
    match: (u) => GH.test(u),
    async fetchPreview(u) {
      const [, owner, repo, kind, ref] = u.match(GH);
      const path = kind === "pull" ? `pulls/${ref}` : kind === "issues" ? `issues/${ref}` : kind === "commit" ? `commits/${ref}` : "";
      const r = await safeGet(`https://api.github.com/repos/${owner}/${repo}${path ? "/" + path : ""}`, { accept: "application/vnd.github+json" });
      if (r.status !== 200) return { title: `${owner}/${repo}`, image: "", meta: "Private or not found" }; // private repos stay a plain link
      const d = JSON.parse(r.body);
      if (kind === "commit") return { title: (d.commit?.message || "").split("\n")[0].slice(0, 200), image: "", meta: `Commit in ${owner}/${repo}` };
      if (kind) return { title: d.title?.slice(0, 200) || `${owner}/${repo}`, image: "", meta: `${kind === "pull" ? "Pull request" : "Issue"} #${ref} · ${d.merged_at ? "merged" : d.state}` };
      return { title: d.full_name, image: httpsOnly(d.owner?.avatar_url), meta: [d.description, d.stargazers_count != null && `★ ${d.stargazers_count}`].filter(Boolean).join(" · ").slice(0, 200) };
    },
  },
  {
    id: "figma",
    label: "Figma",
    match: (u) => /^https:\/\/(?:www\.)?figma\.com\/(file|design|proto|board)\//i.test(u),
    async fetchPreview(u) {
      const r = await safeGet(`https://www.figma.com/api/oembed?url=${encodeURIComponent(u)}`, { accept: "application/json" });
      if (r.status !== 200) return { title: "Figma file", image: "", meta: "Private or not found" };
      const d = JSON.parse(r.body);
      return { title: (d.title || "Figma file").slice(0, 200), image: httpsOnly(d.thumbnail_url), meta: "Figma" };
    },
  },
  {
    id: "canva",
    label: "Canva",
    match: (u) => /^https:\/\/(?:www\.)?canva\.com\/design\//i.test(u),
    fetchPreview: async (u) => ({ ...(await pagePreview(u).catch(() => ({ title: "Canva design", image: "" }))), meta: "Canva" }),
  },
  { id: "link", label: "Link", match: () => true, fetchPreview: pagePreview },
];

export const providerFor = (url) => PROVIDERS.find((p) => p.match(url));

// shortcut: in-memory cache (one server); move to the database if we ever run more than one.
const cache = new Map();
const TTL = 60 * 60_000;

// { provider, url, preview } for a safe URL, or null when the URL may not be fetched at all.
export async function previewLink(raw) {
  const u = checkUrl(raw);
  if (!u) return null;
  const url = u.href;
  const provider = providerFor(url);
  const hit = cache.get(url);
  if (hit && Date.now() - hit.at < TTL) return hit.value;
  let preview;
  // The test server never goes on the internet.
  if (env.isTest && process.env.LINK_PREVIEW_NET !== "on") preview = { title: u.hostname + u.pathname, image: "", meta: provider.label };
  else preview = await provider.fetchPreview(url).catch(() => ({ title: u.hostname + u.pathname.slice(0, 80), image: "", meta: provider.label }));
  const value = { provider: provider.id, url, preview };
  cache.set(url, { at: Date.now(), value });
  if (cache.size > 500) cache.delete(cache.keys().next().value);
  return value;
}
