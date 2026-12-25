// Starts a private test server (in-memory database, made-up data) for one test file and gives small helpers.
import { spawn } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const flags = JSON.parse(readFileSync(path.join(root, "package.json"), "utf8")).scripts.start.split(" ").slice(1, -1); // as on Render

export async function startServer({ port, env = {} }) {
  const child = spawn(process.execPath, [...flags, "scripts/test-server.mjs"], { cwd: root, env: { ...process.env, PORT: String(port), ...env }, stdio: ["ignore", "pipe", "pipe"] });
  await new Promise((resolve, reject) => {
    let out = "";
    const onData = (d) => {
      out += d;
      if (out.includes("Test server ready")) resolve();
    };
    child.stdout.on("data", onData);
    child.stderr.on("data", onData);
    child.on("exit", (c) => reject(new Error("test server exited " + c + "\n" + out)));
    setTimeout(() => reject(new Error("test server did not start\n" + out)), 120000).unref();
  });
  const base = `http://localhost:${port}/web/v1`;
  const api = async (p, { method = "GET", token, body, headers = {} } = {}) => {
    const res = await fetch(base + p, {
      method,
      headers: { ...(body ? { "Content-Type": "application/json" } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}), ...headers },
      body: body ? JSON.stringify(body) : undefined,
    });
    let data = null;
    try { data = await res.json(); } catch { /* empty */ }
    return { status: res.status, data, headers: res.headers };
  };
  const code = async (email) => (await (await fetch(`http://localhost:${port + 1}/code?email=${encodeURIComponent(email)}`)).json()).code;
  const login = async (email, password = "Test@12345") => (await api("/auth/login", { method: "POST", body: { email, password } })).data;
  return { api, code, login, stop: () => child.kill() };
}
