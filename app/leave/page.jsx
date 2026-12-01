"use client";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { supabase, supabaseConfigured } from "../lib/supabase";
import { baliDate } from "../bookings/lib";
import { canOpen } from "../bookings/sections";
import ThemeToggle from "../bookings/ThemeToggle";
import AppMenu from "../bookings/AppMenu";
import { countDays, idDate, usage, STATUS_CLS } from "./leaveLib";

// Izin / Cuti: yearly leave quota per person (12 days, from the CT Summary of the Schedule sheet), a request form and the
// printable leave form. Every person sees only their own leave; managers see and approve everyone's (the database enforces it).

const MANAGER_ROLES = ["GOD", "Operations & Finance", "Admin Manager"];
const input = "w-full rounded-lg border border-slate-300 px-3 py-2 text-sm";
const card = "rounded-xl border border-slate-200 bg-white p-4";

function Shell({ children }) {
  return <div className="min-h-screen bg-slate-50">{children}</div>;
}

// "sri" or "Gung Indri" belongs to employee "Sri" / "Indri": same rule as leave_is_mine() in the database.
const letters = (s) => String(s || "").replace(/[^a-zA-Z ]/g, "").toLowerCase();
function isMine(emp, profile) {
  if (emp.profile_id) return emp.profile_id === profile.id;
  return new RegExp(`(^| )${letters(emp.name)}( |$)`).test(letters(profile.name));
}

function Meter({ u }) {
  const pct = Math.min(100, Math.round((u.used / u.quota) * 100));
  const over = u.left < 0;
  return (
    <div className="h-2 w-full rounded-full bg-slate-200">
      <div className={`h-2 rounded-full ${over ? "bg-rose-600" : u.left <= 2 ? "bg-amber-500" : "bg-teal-600"}`} style={{ width: `${pct}%` }} />
    </div>
  );
}

function leftText(u) {
  return u.left < 0 ? `Over by ${-u.left} day${-u.left === 1 ? "" : "s"}` : `${u.left} day${u.left === 1 ? "" : "s"} left`;
}

export default function LeavePage() {
  const [auth, setAuth] = useState({ state: "loading", profile: null });
  const [employees, setEmployees] = useState([]);
  const [requests, setRequests] = useState([]);
  const [settings, setSettings] = useState({});
  const [accounts, setAccounts] = useState([]);
  const [year, setYear] = useState(Number(baliDate(0).slice(0, 4)));
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState(null); // {id, text}
  const [busy, setBusy] = useState(false);
  const [who, setWho] = useState(""); // manager: filter the history by person
  const [showSettings, setShowSettings] = useState(false);
  const [form, setForm] = useState({ employee: "", kind: "Cuti", start: baliDate(1), end: baliDate(1), days: 1, reason: "", perihal: "" });

  const profile = auth.profile;
  const isManager = profile ? MANAGER_ROLES.includes(profile.role) : false;

  useEffect(() => {
    if (!supabaseConfigured) return setAuth({ state: "noconfig", profile: null });
    (async () => {
      const { data } = await supabase.auth.getSession();
      const uid = data?.session?.user?.id;
      if (!uid) return setAuth({ state: "loggedout", profile: null });
      const { data: p } = await supabase.from("profiles").select("*").eq("id", uid).maybeSingle();
      if (!p || p.status !== "Approved") return setAuth({ state: "loggedout", profile: null });
      if (!canOpen(p, "leave")) return setAuth({ state: "denied", profile: p });
      setAuth({ state: "ok", profile: p });
    })();
  }, []);

  const load = useCallback(async () => {
    const [e, r, s] = await Promise.all([
      supabase.from("leave_employees").select("*").eq("active", true).order("sort_order"),
      supabase.from("leave_requests").select("*").order("start_date", { ascending: false }),
      supabase.from("leave_settings").select("*"),
    ]);
    const err = e.error || r.error || s.error;
    if (err) setError(`Could not load the leave data: ${err.message}`);
    setEmployees(e.data || []);
    setRequests(r.data || []);
    setSettings(Object.fromEntries((s.data || []).map((x) => [x.key, x.value])));
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (auth.state !== "ok") return;
    load();
    if (MANAGER_ROLES.includes(auth.profile.role)) {
      supabase.from("profiles").select("id,name,role").eq("status", "Approved").order("name").then(({ data }) => setAccounts(data || []));
    }
  }, [auth.state, auth.profile, load]);

  const mine = useMemo(() => (profile ? employees.filter((e) => isMine(e, profile)) : []), [employees, profile]);
  const choices = isManager ? employees : mine;
  // Pick the first person available as soon as the list arrives (a normal user: themself).
  useEffect(() => {
    if (!form.employee && choices.length) setForm((f) => ({ ...f, employee: (mine[0] || choices[0]).name }));
  }, [choices, mine, form.employee]);

  const empByName = useMemo(() => Object.fromEntries(employees.map((e) => [e.name, e])), [employees]);
  const formEmp = empByName[form.employee];
  const formUsage = formEmp ? usage(formEmp, requests, form.start.slice(0, 4)) : null;
  const over = form.kind === "Cuti" && formUsage && Number(form.days) > formUsage.left;

  const setDates = (patch) =>
    setForm((f) => {
      const n = { ...f, ...patch };
      if (n.end < n.start) n.end = n.start;
      n.days = countDays(n.start, n.end);
      return n;
    });

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setNotice(null);
    const emp = empByName[form.employee];
    if (!emp) return setError("Choose who the leave is for.");
    if (!form.start || !form.end || form.end < form.start) return setError("Check the dates: the last day cannot be before the first day.");
    const days = Number(form.days);
    if (!days || days < 1) return setError("Number of days must be at least 1.");
    if (!form.reason.trim()) return setError("Please write the reason (alasan), it is printed on the form.");
    setBusy(true);
    // A manager entering leave for somebody else records it as approved; everything else waits for a manager.
    const status = isManager && !isMine(emp, profile) ? "Approved" : "Pending";
    const row = {
      employee: emp.name,
      kind: form.kind,
      start_date: form.start,
      end_date: form.end,
      days,
      reason: form.reason.trim(),
      perihal: form.perihal.trim() || `${form.kind} ${form.reason.trim()}`,
      status,
      created_by: profile.id,
      decided_by: status === "Approved" ? profile.id : null,
      decided_at: status === "Approved" ? new Date().toISOString() : null,
    };
    const { data, error: err } = await supabase.from("leave_requests").insert(row).select().single();
    setBusy(false);
    if (err) return setError(err.message);
    setNotice({ id: data.id, text: `${form.kind} for ${emp.name} saved (${idDate(row.start_date)}${row.end_date !== row.start_date ? ` - ${idDate(row.end_date)}` : ""}, ${days} day${days > 1 ? "s" : ""}).` });
    setForm((f) => ({ ...f, reason: "", perihal: "", days: 1, start: baliDate(1), end: baliDate(1) }));
    load();
  };

  const decide = async (r, status) => {
    setError("");
    const { error: err } = await supabase.from("leave_requests").update({ status, decided_by: profile.id, decided_at: new Date().toISOString() }).eq("id", r.id);
    if (err) setError(err.message);
    load();
  };
  const remove = async (r) => {
    if (!window.confirm(`Delete this ${r.kind.toLowerCase()} request of ${r.employee} (${idDate(r.start_date)})?`)) return;
    const { error: err } = await supabase.from("leave_requests").delete().eq("id", r.id);
    if (err) setError(err.message);
    load();
  };

  const yearRequests = requests.filter((r) => r.start_date.startsWith(String(year)) && (!who || r.employee === who));
  const years = [2026, 2027, 2028];
  const departments = useMemo(() => {
    const out = {};
    for (const e of employees) (out[e.department] ||= []).push(e);
    return out;
  }, [employees]);

  if (auth.state === "loading") return <Shell><p className="p-6 text-slate-500">Loading…</p></Shell>;
  if (auth.state === "noconfig") return <Shell><p className="p-6 text-red-700">Supabase is not configured.</p></Shell>;
  if (auth.state === "loggedout" || auth.state === "denied")
    return (
      <Shell>
        <div className="p-6">
          <p className="mb-3 text-slate-700">{auth.state === "denied" ? "Izin / Cuti is for staff accounts." : "Please log in first."}</p>
          <Link href={auth.state === "denied" ? "/portal" : "/login"} className="rounded-lg bg-teal-700 px-4 py-2 font-semibold text-white">
            {auth.state === "denied" ? "Back to home" : "Go to login"}
          </Link>
        </div>
      </Shell>
    );

  return (
    <Shell>
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white px-4 py-3">
        <div>
          <h1 className="text-lg font-bold text-slate-900">Izin / Cuti · {year}</h1>
          <p className="text-xs text-slate-500">Alam Bali Santhi · {profile.name}{isManager ? " · manager view (everyone)" : ""}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select value={year} onChange={(e) => setYear(Number(e.target.value))} className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold">
            {years.map((y) => <option key={y} value={y}>{y}</option>)}
          </select>
          <ThemeToggle />
          <AppMenu profile={profile} />
        </div>
      </header>

      <div className="mx-auto w-full max-w-5xl space-y-4 p-4">
        {error && (
          <div className="flex items-start justify-between gap-3 rounded-lg bg-red-50 p-3 text-sm text-red-800">
            <span>{error}</span>
            <button type="button" onClick={() => setError("")} className="font-semibold">Close</button>
          </div>
        )}

        {loaded && employees.length === 0 && (
          <div className={card}>
            <p className="font-semibold text-slate-900">No leave record is linked to your account yet.</p>
            <p className="mt-1 text-sm text-slate-600">Ask a manager to link your account to your name in Izin / Cuti, then open this page again.</p>
          </div>
        )}

        {/* My balance (or the people I may see) */}
        {mine.length > 0 && (
          <div className="grid gap-3 sm:grid-cols-2">
            {mine.map((e) => {
              const u = usage(e, requests, year);
              return (
                <div key={e.name} className={card}>
                  <div className="flex items-baseline justify-between">
                    <p className="font-bold text-slate-900">{e.full_name}</p>
                    <p className="text-xs text-slate-500">{e.department}</p>
                  </div>
                  <p className={`mt-2 text-3xl font-extrabold ${u.left < 0 ? "text-rose-600" : "text-teal-700"}`}>{leftText(u)}</p>
                  <div className="my-2"><Meter u={u} /></div>
                  <p className="text-xs text-slate-600">
                    Quota {u.quota} days a year · used {u.used}
                    {u.opening > 0 ? ` (${u.opening} before this app, ${u.inApp} in this app)` : ""}
                  </p>
                </div>
              );
            })}
          </div>
        )}

        {/* Request */}
        {choices.length > 0 && (
          <form onSubmit={submit} className={`${card} space-y-3`}>
            <h2 className="font-bold text-slate-900">Request leave (izin / cuti)</h2>
            <div className="grid gap-3 sm:grid-cols-3">
              <label className="text-sm">
                <span className="mb-1 block font-semibold text-slate-700">Who</span>
                <select className={input} value={form.employee} onChange={(e) => setForm({ ...form, employee: e.target.value })} disabled={!isManager && choices.length === 1}>
                  {choices.map((e) => <option key={e.name} value={e.name}>{e.full_name}</option>)}
                </select>
              </label>
              <label className="text-sm">
                <span className="mb-1 block font-semibold text-slate-700">Type</span>
                <select className={input} value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value })}>
                  <option value="Cuti">Cuti (uses the 12-day quota)</option>
                  <option value="Izin">Izin (does not use the quota)</option>
                </select>
              </label>
              <label className="text-sm">
                <span className="mb-1 block font-semibold text-slate-700">Days</span>
                <input type="number" min="1" className={input} value={form.days} onChange={(e) => setForm({ ...form, days: e.target.value })} />
              </label>
              <label className="text-sm">
                <span className="mb-1 block font-semibold text-slate-700">From</span>
                <input type="date" className={input} value={form.start} onChange={(e) => setDates({ start: e.target.value })} />
              </label>
              <label className="text-sm">
                <span className="mb-1 block font-semibold text-slate-700">Until</span>
                <input type="date" className={input} value={form.end} min={form.start} onChange={(e) => setDates({ end: e.target.value })} />
              </label>
              <label className="text-sm">
                <span className="mb-1 block font-semibold text-slate-700">Reason (alasan)</span>
                <input className={input} value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} placeholder="Kepentingan keluarga" />
              </label>
              <label className="text-sm sm:col-span-3">
                <span className="mb-1 block font-semibold text-slate-700">Perihal (subject line on the form, optional)</span>
                <input className={input} value={form.perihal} onChange={(e) => setForm({ ...form, perihal: e.target.value })} placeholder={`${form.kind} urusan keluarga`} />
              </label>
            </div>
            {over && (
              <p className="rounded-lg bg-amber-50 p-2 text-sm text-amber-800">
                This is more than the leave that is left ({formUsage.left} day{formUsage.left === 1 ? "" : "s"} for {form.start.slice(0, 4)}). You can still send it; a manager will decide.
              </p>
            )}
            {form.kind === "Cuti" && formEmp?.department === "Guide" && (
              <p className="text-xs text-slate-500">Cuti of a guide is put in the Guide schedule as “CT” on each of these days automatically (and taken away again if the request is rejected or deleted).</p>
            )}
            <div className="flex flex-wrap items-center gap-3">
              <button type="submit" disabled={busy} className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">
                {busy ? "Saving…" : "Save request"}
              </button>
              {notice && (
                <span className="text-sm text-emerald-700">
                  {notice.text}{" "}
                  <Link href={`/leave/form?id=${notice.id}`} className="font-semibold underline">Open the leave form to print</Link>
                </span>
              )}
            </div>
          </form>
        )}

        {/* Manager: everyone's balance */}
        {isManager && employees.length > 0 && (
          <div className={card}>
            <h2 className="mb-3 font-bold text-slate-900">Everyone's leave · {year}</h2>
            {Object.entries(departments).map(([dep, list]) => (
              <div key={dep} className="mb-3 last:mb-0">
                <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-500">{dep}</p>
                <div className="divide-y divide-slate-100">
                  {list.map((e) => {
                    const u = usage(e, requests, year);
                    return (
                      <button type="button" key={e.name} onClick={() => setWho(who === e.name ? "" : e.name)} className={`grid w-full grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1 rounded px-2 py-2 text-left sm:grid-cols-[180px_1fr_120px_110px] ${who === e.name ? "bg-teal-50" : ""}`}>
                        <span className="text-sm font-semibold text-slate-900">{e.name}</span>
                        <span className="hidden sm:block"><Meter u={u} /></span>
                        <span className="text-xs text-slate-600">{u.used} / {u.quota} used</span>
                        <span className={`text-right text-sm font-semibold ${u.left < 0 ? "text-rose-600" : "text-slate-800"}`}>{leftText(u)}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
            <p className="mt-2 text-xs text-slate-500">Tap a name to show only that person's requests below. Days before this app (Jan–Nov 2026) come from the CT Summary sheet.</p>
          </div>
        )}

        {/* History */}
        <div className={card}>
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-bold text-slate-900">{isManager ? "Requests" : "My requests"} · {year}{who ? ` · ${who}` : ""}</h2>
            {who && <button type="button" onClick={() => setWho("")} className="text-sm font-semibold text-teal-700">Show everyone</button>}
          </div>
          {yearRequests.length === 0 ? (
            <p className="text-sm text-slate-500">No requests in {year} yet.</p>
          ) : (
            <div className="space-y-2">
              {yearRequests.map((r) => {
                const emp = empByName[r.employee];
                const canDelete = isManager || r.status === "Pending";
                return (
                  <div key={r.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 p-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900">
                        {isManager ? `${emp?.full_name || r.employee} · ` : ""}{r.kind} · {r.days} day{r.days > 1 ? "s" : ""}
                        <span className={`ml-2 rounded-full px-2 py-0.5 text-xs font-semibold ${STATUS_CLS[r.status]}`}>{r.status}</span>
                      </p>
                      <p className="text-xs text-slate-600">
                        {idDate(r.start_date)}{r.end_date !== r.start_date ? ` - ${idDate(r.end_date)}` : ""}{r.reason ? ` · ${r.reason}` : ""}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Link href={`/leave/form?id=${r.id}`} className="rounded-lg bg-teal-700 px-3 py-1.5 text-sm font-semibold text-white">Leave form</Link>
                      {isManager && r.status !== "Approved" && <button type="button" onClick={() => decide(r, "Approved")} className="rounded-lg border border-emerald-600 px-3 py-1.5 text-sm font-semibold text-emerald-700">Approve</button>}
                      {isManager && r.status !== "Rejected" && <button type="button" onClick={() => decide(r, "Rejected")} className="rounded-lg border border-rose-600 px-3 py-1.5 text-sm font-semibold text-rose-700">Reject</button>}
                      {canDelete && <button type="button" onClick={() => remove(r)} className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-semibold text-slate-700">Delete</button>}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {isManager && (
          <div className={card}>
            <button type="button" onClick={() => setShowSettings(!showSettings)} className="font-bold text-slate-900">
              {showSettings ? "▾" : "▸"} People &amp; form settings
            </button>
            {showSettings && <Settings employees={employees} settings={settings} accounts={accounts} onSaved={load} onError={setError} />}
          </div>
        )}
      </div>
    </Shell>
  );
}

// Managers: names printed on the form, quota, taken-before-the-app, and which login belongs to whom.
function Settings({ employees, settings, accounts, onSaved, onError }) {
  const [manager, setManager] = useState(settings.manager_name || "");
  useEffect(() => setManager(settings.manager_name || ""), [settings.manager_name]);
  const [rows, setRows] = useState({});
  const val = (e, k) => (rows[e.name]?.[k] !== undefined ? rows[e.name][k] : e[k] ?? "");
  const set = (e, k, v) => setRows((r) => ({ ...r, [e.name]: { ...r[e.name], [k]: v } }));

  const saveManager = async () => {
    const { error } = await supabase.from("leave_settings").upsert({ key: "manager_name", value: manager.trim() });
    if (error) onError(error.message);
    else onSaved();
  };
  const saveRow = async (e) => {
    const p = rows[e.name];
    if (!p) return;
    const patch = { ...p };
    if ("annual_quota" in patch) patch.annual_quota = Number(patch.annual_quota) || 12;
    if ("opening_2026" in patch) patch.opening_2026 = Number(patch.opening_2026) || 0;
    if ("profile_id" in patch && !patch.profile_id) patch.profile_id = null;
    if ("supervisor_name" in patch && !patch.supervisor_name) patch.supervisor_name = null;
    const { error } = await supabase.from("leave_employees").update(patch).eq("name", e.name);
    if (error) return onError(error.message);
    setRows((r) => ({ ...r, [e.name]: undefined }));
    onSaved();
  };

  const small = "w-full rounded border border-slate-300 px-2 py-1 text-sm";
  return (
    <div className="mt-3 space-y-4">
      <div className="flex flex-wrap items-end gap-2">
        <label className="text-sm">
          <span className="mb-1 block font-semibold text-slate-700">Manager who signs “Mengetahui”</span>
          <input className={small} value={manager} onChange={(e) => setManager(e.target.value)} />
        </label>
        <button type="button" onClick={saveManager} className="rounded-lg bg-teal-700 px-3 py-1.5 text-sm font-semibold text-white">Save</button>
      </div>
      <div className="space-y-3">
        {employees.map((e) => (
          <div key={e.name} className="grid gap-2 rounded-lg border border-slate-200 p-3 sm:grid-cols-6">
            <p className="text-sm font-bold text-slate-900 sm:col-span-6">{e.name} <span className="font-normal text-slate-500">· {e.department}</span></p>
            <label className="text-xs sm:col-span-2">Name on the form<input className={small} value={val(e, "full_name")} onChange={(x) => set(e, "full_name", x.target.value)} /></label>
            <label className="text-xs">Divisi<input className={small} value={val(e, "division")} onChange={(x) => set(e, "division", x.target.value)} /></label>
            <label className="text-xs sm:col-span-2">Supervisor (left signature)<input className={small} value={val(e, "supervisor_name")} onChange={(x) => set(e, "supervisor_name", x.target.value)} /></label>
            <label className="text-xs">Quota / year<input type="number" className={small} value={val(e, "annual_quota")} onChange={(x) => set(e, "annual_quota", x.target.value)} /></label>
            <label className="text-xs">Taken Jan–Nov 2026<input type="number" className={small} value={val(e, "opening_2026")} onChange={(x) => set(e, "opening_2026", x.target.value)} /></label>
            <label className="text-xs sm:col-span-3">
              Login account
              <select className={small} value={val(e, "profile_id") || ""} onChange={(x) => set(e, "profile_id", x.target.value)}>
                <option value="">Automatic (account name contains “{e.name}”)</option>
                {accounts.map((a) => <option key={a.id} value={a.id}>{a.name} · {a.role}</option>)}
              </select>
            </label>
            <div className="flex items-end sm:col-span-2">
              <button type="button" disabled={!rows[e.name]} onClick={() => saveRow(e)} className="rounded-lg bg-teal-700 px-3 py-1.5 text-sm font-semibold text-white disabled:opacity-40">Save {e.name}</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
