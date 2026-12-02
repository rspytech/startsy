// "Login" button in the top bar. Clicking it opens a small panel just below it asking for the
// username and password, instead of going to a separate page.
//
// Same login as the app (POST /api/authenticate). Admin accounts: the token goes in the "admin" cookie the
// admin panel reads and the panel opens. Everyone else: the token is saved the way the web app keeps it
// (src/app/api.js) and the web app opens at /app, already logged in.
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

// Same live server the website and admin panel use. VITE_API_URL only overrides it for local tests.
const API_URL = import.meta.env.VITE_API_URL || "https://startsy.onrender.com";

export default function LoginDrawer() {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ identifier: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const boxRef = useRef(null);
  const firstFieldRef = useRef(null);

  // Close on a click outside the panel or on Escape.
  useEffect(() => {
    if (!open) return;
    const onClick = (e) => {
      if (boxRef.current && !boxRef.current.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    firstFieldRef.current?.focus();
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const response = await fetch(`${API_URL}/api/authenticate`, {
        method: "POST",
        body: JSON.stringify(form),
        headers: { "Content-Type": "application/json" },
      });
      const data = await response.json().catch(() => ({}));
      if (response.status === 200 && data.accessToken) {
        const role = JSON.parse(atob(data.accessToken.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))).role;
        if (role === "Admin") {
          document.cookie = `admin=${encodeURIComponent(data.accessToken)}; path=/; max-age=86400; samesite=lax${location.protocol === "https:" ? "; secure" : ""}`;
          window.location.href = "/admin/getUnverifiedInvetsor";
        } else {
          localStorage.setItem("startsy.access", data.accessToken);
          localStorage.setItem("startsy.refresh", data.refreshToken);
          window.location.href = "/app/";
        }
        return;
      }
      setError(data.message || "Login failed");
    } catch {
      setError("Could not reach the server");
    }
    setBusy(false);
  };

  return (
    <div className="relative" ref={boxRef}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="text-xs text-[#16181a] font-roboto bg-[#00de62] px-3 py-1.5 rounded-2xl transition-colors hover:bg-[#00c457]"
      >
        Login
      </button>

      <AnimatePresence>
        {open && (
          <motion.form
            onSubmit={handleSubmit}
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.15, ease: [0.2, 0, 0, 1] }}
            className="absolute right-0 top-full mt-3 w-72 rounded-2xl border border-white/10 bg-[#1d1f22] p-5 font-roboto text-left shadow-[0_12px_32px_rgba(0,0,0,0.45)]"
          >
            <label className="mb-1.5 block text-xs text-zinc-400" htmlFor="login-identifier">
              Username
            </label>
            <input
              ref={firstFieldRef}
              id="login-identifier"
              name="identifier"
              autoComplete="username"
              placeholder="Enter Username"
              value={form.identifier}
              onChange={handleChange}
              className="mb-4 w-full rounded-lg border border-white/15 bg-[#16181a] px-3 py-2 text-sm text-zinc-50 placeholder:text-zinc-500 outline-none transition-colors focus:border-[#00de62]"
            />

            <label className="mb-1.5 block text-xs text-zinc-400" htmlFor="login-password">
              Password
            </label>
            <input
              id="login-password"
              name="password"
              type="password"
              autoComplete="current-password"
              placeholder="Enter password"
              value={form.password}
              onChange={handleChange}
              className="mb-4 w-full rounded-lg border border-white/15 bg-[#16181a] px-3 py-2 text-sm text-zinc-50 placeholder:text-zinc-500 outline-none transition-colors focus:border-[#00de62]"
            />

            {error && <p className="mb-3 text-xs text-[#f26d6d]">{error}</p>}

            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-lg bg-[#00de62] py-2 font-alata text-sm text-[#16181a] transition-colors hover:bg-[#00c457] disabled:opacity-60"
            >
              Login
            </button>
            <p className="mt-3 text-center text-xs text-zinc-400">
              New here? <a href="/app/signup" className="text-[#00de62] hover:underline">Create an account</a>
              {" · "}<a href="/app/forgot" className="hover:text-zinc-50">Forgot password</a>
            </p>
          </motion.form>
        )}
      </AnimatePresence>
    </div>
  );
}
