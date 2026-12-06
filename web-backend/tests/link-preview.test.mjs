// Unit tests for the link-preview safety guard (services/linkPreview.js): the server must never fetch our own
// network or anything that isn't public https. No internet needed.
import { test } from "node:test";
import assert from "node:assert/strict";

Object.assign(process.env, { NODE_ENV: "test", MONGODB_URI: "mongodb://unused", WEB_JWT_SECRET: "x".repeat(40) });
const { isPrivateIp, checkUrl, safeGet, providerFor, previewLink } = await import("../src/services/linkPreview.js");

test("private, local and special addresses are blocked", () => {
  for (const ip of ["127.0.0.1", "10.1.2.3", "172.20.0.1", "192.168.1.1", "169.254.169.254", "100.64.1.1", "0.0.0.0", "224.0.0.1", "::1", "::", "fd00::1", "fe80::1", "::ffff:7f00:1", "::ffff:10.0.0.1", "not-an-ip"])
    assert.equal(isPrivateIp(ip), true, ip);
  for (const ip of ["8.8.8.8", "140.82.112.3", "2606:4700::1111"]) assert.equal(isPrivateIp(ip), false, ip);
});

test("only plain public https links pass", () => {
  for (const u of ["http://example.com", "https://localhost/", "https://127.0.0.1/", "https://[::1]/", "https://[::ffff:127.0.0.1]/", "https://169.254.169.254/latest/meta-data", "https://example.com:8443/", "https://user:pass@example.com/", "https://intranet/", "https://x.internal/", "file:///etc/passwd", "javascript:alert(1)", "not a url"])
    assert.equal(checkUrl(u), null, u);
  for (const u of ["https://github.com/a/b", "https://www.figma.com/design/abc/Name", "https://docs.google.com/document/d/1"]) assert.ok(checkUrl(u), u);
});

test("safeGet refuses blocked URLs before any network call", async () => {
  await assert.rejects(safeGet("https://127.0.0.1/"), /blocked/);
  await assert.rejects(safeGet("http://example.com/"), /blocked/);
});

test("a name that resolves to a private address is refused at connect time", async () => {
  // localtest.me and its subdomains resolve to 127.0.0.1 in public DNS. If DNS is unavailable it fails anyway.
  await assert.rejects(safeGet("https://app.localtest.me/"), /blocked address|ENOTFOUND|EAI_AGAIN/);
});

test("providers: GitHub, Figma, Canva, then any link", async () => {
  assert.equal(providerFor("https://github.com/rspytech/startsy/pull/12").id, "github");
  assert.equal(providerFor("https://www.figma.com/design/abc/Landing").id, "figma");
  assert.equal(providerFor("https://www.canva.com/design/DAF/view").id, "canva");
  assert.equal(providerFor("https://notion.so/page").id, "link");
  assert.equal(await previewLink("https://10.0.0.1/"), null);
  const p = await previewLink("https://github.com/rspytech/startsy");
  assert.equal(p.provider, "github");
});
