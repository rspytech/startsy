// Draws the green pictures used in the activity summary and profile reminder emails into public/email/ (run by hand: node scripts/email-art.mjs).
// Pictures, because Gmail's dark mode on Android repaints green text and buttons in a dull green, but never pictures.
import { chromium } from "playwright";
import fs from "node:fs";

const out = new URL("../public/email/", import.meta.url);
fs.mkdirSync(out, { recursive: true });
const go = "#00DE62";
const NOTE = fs.readFileSync(new URL("../src/world/light.jsx", import.meta.url), "utf8").match(/NOTE = '([^']+)'/)[1]; // the S bill of the game
// town.png is a photo of the start page of startsy world (/world/new, 560 px wide), taken from the running site.
const font = (f, size, color = go) => `font:${size}px/1 ${f};color:${color}`;
const art = {
  logo: `<div style="${font("Alata", 26, "#fff")};padding:2px 1px 6px 0">startsy<span style="color:${go}">.</span></div>`,
  open: `<div style="${font("Alata", 17, "#0A0A0A")};background:${go};border-radius:24px;width:152px;height:48px;line-height:47px;text-align:center">Open startsy</div>`,
  finish: `<div style="${font("Alata", 17, "#0A0A0A")};background:${go};border-radius:24px;width:192px;height:48px;line-height:47px;text-align:center">Finish my profile</div>`,
  play: `<div style="${font("Alata", 17, "#0A0A0A")};background:${go};border-radius:24px;width:200px;height:48px;line-height:47px;text-align:center">Play startsy world</div>`,
  bill: `<svg style="display:block" width="24" height="15" viewBox="0 0 22 14">${NOTE.replace("<rect", `<rect fill="${go}"`).replace("<path", `<path fill="none" stroke="#08130c" stroke-width="1.7" stroke-linecap="round"`).replace(/<circle/g, `<circle fill="#08130c"`)}</svg>`,
  see: `<svg style="display:block" width="20" height="20" fill="none" stroke="${go}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7.5 4.5 13 10l-5.5 5.5"/></svg>`,
  ...Object.fromEntries([..."0123456789"].map((n) => [n, `<div style="${font("Roboto", 32)};width:18px;height:32px;text-align:center">${n}</div>`])),
};
// node scripts/email-art.mjs finish: only those pictures (the others stay byte for byte)
const only = process.argv.slice(2);
for (const k of Object.keys(art)) if (only.length && !only.includes(k)) delete art[k];
const browser = await chromium.launch();
const page = await browser.newPage({ deviceScaleFactor: 3 });
await page.setContent(`<link href="https://fonts.googleapis.com/css2?family=Alata&family=Roboto&display=block" rel="stylesheet"><body style="background:transparent">${Object.entries(art).map(([k, v]) => `<div id="a-${k}" style="display:table;margin:9px">${v}</div>`).join("")}`, { waitUntil: "networkidle" });
const loaded = await page.evaluate(async () => { await document.fonts.ready; return [...document.fonts].filter((f) => f.status === "loaded").map((f) => f.family); });
for (const f of new Set(Object.values(art).join().match(/Alata|Roboto/g))) if (!loaded.includes(f)) throw new Error(`${f} did not load`);
for (const k of Object.keys(art)) {
  const el = page.locator(`[id="a-${k}"]`), box = await el.boundingBox();
  await el.screenshot({ path: new URL(`${k}.png`, out).pathname.replace(/^\/(\w:)/, "$1"), omitBackground: true });
  console.log(k, box.width, box.height);
}
await browser.close();
