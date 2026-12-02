"use client";
import React, { useEffect, useState } from "react";
import { AlertCircle } from "lucide-react";
import { supabase, supabaseConfigured } from "../lib/supabase";
import ThemeToggle from "../bookings/ThemeToggle";
import { homeFor } from "../bookings/sections";

// Only ever go to a page of this app after logging in (never to another website).
function safeNext(profile) {
  try {
    const next = new URLSearchParams(window.location.search).get("next") || "";
    if (next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/login")) return next;
  } catch {}
  return homeFor(profile);
}

// Standalone login page. Afterwards people land on the Dashboard if they may open it, otherwise on the welcome page (/portal).
export default function LoginPage() {
  const [ready, setReady] = useState(!supabaseConfigured);
  const [form, setForm] = useState({ username: "", password: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  // Already signed in: skip the form.
  useEffect(() => {
    if (!supabase) return;
    (async () => {
      const { data } = await supabase.auth.getSession();
      const uid = data?.session?.user?.id;
      if (uid) {
        const { data: p } = await supabase.from("profiles").select("*").eq("id", uid).maybeSingle();
        if (p && p.status === "Approved") return window.location.replace(safeNext(p));
        await supabase.auth.signOut();
      }
      setReady(true);
    })();
  }, []);

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    if (!supabase) return setError("The app is not connected to its database yet.");
    const identifier = form.username.trim().toLowerCase();
    // A short username is the part before @tourhq.com, same as in the Cost simulator.
    const email = identifier.includes("@") ? identifier : `${identifier}@tourhq.com`;
    setBusy(true);
    try {
      const { data, error: err } = await supabase.auth.signInWithPassword({ email, password: form.password });
      if (err || !data?.user) return setError("Invalid username or password.");
      const { data: p } = await supabase.from("profiles").select("*").eq("id", data.user.id).maybeSingle();
      if (!p || p.status !== "Approved") {
        await supabase.auth.signOut();
        return setError("This account is not active. Please contact your administrator.");
      }
      supabase.from("activity_logs").insert({
        data: {
          id: `log-${Date.now()}`,
          timestamp: new Date().toISOString(),
          userName: p.name,
          username: p.username,
          role: p.role,
          action: `Logged in as ${p.username} (${p.role})`,
          quoteId: "",
        },
      }).then(() => {});
      window.location.replace(safeNext(p));
    } finally {
      setBusy(false);
    }
  };

  const input = "w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20";

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
      <div className="relative w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="absolute right-4 top-4"><ThemeToggle /></div>

        <div className="mb-5 text-center">
          <img src="/abs-logo.png" alt="Alam Bali Santhi" className="mx-auto mb-3 h-16 w-auto" />
          <h1 className="text-xl font-bold text-slate-900">Alam Bali Santhi</h1>
          <p className="mt-1 text-sm text-slate-500">Sign in to continue</p>
        </div>

        {!supabaseConfigured && (
          <p className="mb-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">Supabase is not configured.</p>
        )}

        {!ready ? (
          <p className="py-6 text-center text-sm text-slate-500">Loading…</p>
        ) : (
          <form onSubmit={submit} className="flex flex-col gap-3">
            {error && (
              <div className="flex items-center gap-2 rounded-lg border border-red-100 bg-red-50 px-3 py-2 text-sm text-red-700">
                <AlertCircle size={16} className="shrink-0" />
                <span>{error}</span>
              </div>
            )}
            <label className="text-xs font-bold text-slate-700">
              Username or email
              <input
                type="text"
                required
                autoFocus
                autoComplete="username"
                placeholder="Enter your username or email"
                value={form.username}
                onChange={(e) => setForm({ ...form, username: e.target.value })}
                className={`${input} mt-1 font-normal`}
              />
            </label>
            <label className="text-xs font-bold text-slate-700">
              Password
              <input
                type="password"
                required
                autoComplete="current-password"
                placeholder="••••••••"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                className={`${input} mt-1 font-normal`}
              />
            </label>
            <button
              type="submit"
              disabled={busy || !supabaseConfigured}
              className="mt-2 rounded-lg bg-teal-700 px-4 py-3 text-sm font-bold text-white hover:bg-teal-800 disabled:opacity-60"
            >
              {busy ? "Signing in…" : "Sign In"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
