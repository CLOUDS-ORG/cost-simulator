"use client";
import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { supabase, supabaseConfigured } from "../lib/supabase";
import { baliDate, dropInclusions, longDate } from "../bookings/lib";
import { canOpen, GUIDE_ROLE } from "../bookings/sections";
import ThemeToggle from "../bookings/ThemeToggle";
import AppMenu from "../bookings/AppMenu";
import QuestionnaireForm from "./QuestionnaireForm";
import { FORMS } from "./questionnaires";

// Guide schedule: the "GUIDE" block of the Schedule sheet (guides down, days across), plus a check
// of which bookings have no guide or a guide who is off.

const CODES = [
  { code: "M", label: "Office", cls: "bg-slate-100 text-slate-800" },
  { code: "S", label: "Snorkeling", cls: "bg-sky-100 text-sky-800" },
  { code: "T", label: "Tour", cls: "bg-emerald-100 text-emerald-800" },
  { code: "G", label: "Group", cls: "bg-violet-100 text-violet-800" },
  { code: "INSP", label: "Inspection", cls: "bg-indigo-100 text-indigo-800" },
  { code: "DO", label: "Day off", cls: "bg-amber-100 text-amber-800" },
  { code: "DO REQ", label: "Day off requested", cls: "bg-orange-100 text-orange-800" },
  { code: "DC", label: "Doctor certificate", cls: "bg-rose-100 text-rose-800" },
  { code: "CT", label: "Leave (cuti)", cls: "bg-pink-100 text-pink-800" },
  { code: "PH", label: "Public holiday", cls: "bg-teal-100 text-teal-800" },
  { code: "IB", label: "Input booking 10.00-18.00", cls: "bg-cyan-100 text-cyan-800" },
  { code: "BVS", label: "Booking vendor 13.00-19.00", cls: "bg-fuchsia-100 text-fuchsia-800" },
  { code: "P", label: "Pelabuhan 06.00-14.00", cls: "bg-lime-100 text-lime-800" },
];
// The schedule has one block per department; each has its own codes, counted columns and default rule.
const DEPTS = ["Guide", "Reservation", "Sales & Marketing"];
const DEPT_CODES = {
  Guide: ["M", "S", "T", "G", "INSP", "DO", "DO REQ", "DC", "CT", "PH"],
  Reservation: ["IB", "BVS", "P", "T", "DO", "DO REQ", "DC", "CT", "PH"],
  "Sales & Marketing": ["IB", "DO", "DO REQ", "DC", "CT", "PH"],
};
const DEPT_COLS = {
  Guide: [["M", "Office"], ["S", "Snork."], ["T", "Tour"]],
  Reservation: [["IB", "IB"], ["BVS", "BVS"], ["P", "P"]],
  "Sales & Marketing": [["IB", "IB"]],
};
const DEFAULT_RULE = { Guide: "5+1", Reservation: "5+1", "Sales & Marketing": "sunday" };
const RULES = [["5+1", "5 days + 1 DO"], ["sunday", "Sunday off"], ["friday", "Friday off"], ["none", "No rule"]];
const RULE_SHORT = { "5+1": "5+1 DO", sunday: "Sunday off", friday: "Friday off", none: "" };
const RULE_WEEKDAY = { sunday: 0, friday: 5 }; // rules that mean "off on this weekday" (0 = Sunday)
const RULE_DAYNAME = { sunday: "Sunday", friday: "Friday" };
const DAYOFF_CODES = ["DO", "DO REQ"]; // the days off of a locked person; only the owner may change these
const MANAGER_ROLES = ["GOD", "Operations & Finance", "Admin Manager"]; // may approve PH and type PH in the schedule
const ordinal = (n) => `${n}th`;
const CODE_CLS = Object.fromEntries(CODES.map((c) => [c.code, c.cls]));
const NO_GUIDE = "__none";
const OFF = ["DO", "DO REQ", "DC", "CT"];
const NOT_WORKING = [...OFF, "PH"];
const WEEKDAY = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const splitNames = (text) => String(text || "").split(/[,;&\n]+|\band\b|\//i).map((x) => x.trim()).filter(Boolean);

function monthDays(month) {
  const [y, m] = month.split("-").map(Number);
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return Array.from({ length: last }, (_, i) => {
    const d = String(i + 1).padStart(2, "0");
    const iso = `${month}-${d}`;
    return { iso, n: i + 1, dow: new Date(Date.UTC(y, m - 1, i + 1)).getUTCDay() };
  });
}
function shiftMonth(month, delta) {
  const [y, m] = month.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + delta, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

export default function GuidesPage() {
  const [auth, setAuth] = useState(() => ({ state: supabaseConfigured ? "loading" : "noconfig", profile: null }));
  const today = baliDate(0);
  const [month, setMonth] = useState(today.slice(0, 7));
  const [staff, setStaff] = useState([]); // everybody in the schedule: { name, department, rule }
  const [holidays, setHolidays] = useState({}); // iso -> { name, kind }
  const [roster, setRoster] = useState({}); // "guide|iso" -> code
  const [bookings, setBookings] = useState([]);
  const [bookingsOk, setBookingsOk] = useState(true);
  const [checkDate, setCheckDate] = useState(baliDate(1));
  const [newGuide, setNewGuide] = useState("");
  const [newDept, setNewDept] = useState("Guide");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [questionnaires, setQuestionnaires] = useState([]); // saved guest questionnaires this month (light columns)
  const [qForm, setQForm] = useState(null); // { booking, existing } while the questionnaire form is open

  const [viewAs, setViewAs] = useState(""); // GOD only: look at the page the way this guide sees it
  const canEdit = auth.profile ? canOpen(auth.profile, "guides_edit") && !viewAs : false;
  const canAssign = auth.profile ? canOpen(auth.profile, "booking_edit") && auth.profile.role !== GUIDE_ROLE : false;
  // A guide account only gets its own row and its own bookings (the database filters them; the day check is hidden).
  const isGuide = auth.profile?.role === GUIDE_ROLE;
  const asGuide = isGuide || Boolean(viewAs); // shows the guide's own view
  const days = useMemo(() => monthDays(month), [month]);
  const isManager = MANAGER_ROLES.includes(auth.profile?.role);
  const isGod = auth.profile?.role === "GOD";
  // Only the real guides are matched to bookings and shown in "Check a day"; reservation and sales are only in the schedule.
  const guides = useMemo(() => staff.filter((s) => s.department === "Guide").map((s) => s.name), [staff]);
  const monthName = new Date(`${month}-01T00:00:00Z`).toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });

  useEffect(() => {
    if (!supabaseConfigured) return;
    (async () => {
      const { data } = await supabase.auth.getSession();
      const uid = data?.session?.user?.id;
      if (!uid) return setAuth({ state: "loggedout", profile: null });
      const { data: p } = await supabase.from("profiles").select("*").eq("id", uid).maybeSingle();
      if (!p || p.status !== "Approved") return setAuth({ state: "loggedout", profile: null });
      if (!canOpen(p, "guides")) return setAuth({ state: "denied", profile: p });
      setAuth({ state: "ok", profile: p });
    })();
  }, []);

  useEffect(() => {
    if (auth.state !== "ok") return;
    (async () => {
      const first = days[0].iso;
      const last = days[days.length - 1].iso;
      const g = await supabase.from("guide_staff").select("name,department,rule,locked").order("sort_order").order("name");
      if (g.error) return setError(`Could not load guides: ${g.error.message}. Has supabase/booking-guides.sql and booking-schedule-staff.sql been run?`);
      setStaff((g.data || []).map((r) => ({ name: r.name, department: r.department || "Guide", rule: r.rule || "5+1", locked: Boolean(r.locked) })));
      const h = await supabase.from("public_holidays").select("day,name,kind").gte("day", first).lte("day", last);
      setHolidays(Object.fromEntries((h.data || []).map((x) => [x.day, { name: x.name, kind: x.kind }])));
      const r = await supabase.from("guide_roster").select("guide,day,code").gte("day", first).lte("day", last);
      if (r.error) return setError(`Could not load the schedule: ${r.error.message}`);
      setRoster(Object.fromEntries((r.data || []).map((x) => [`${x.guide}|${x.day}`, x.code])));
      const b = await supabase
        .from("bookings")
        .select("id,activity_date,guest_names,guide,status,pax,package,agent,not_included,inclusions")
        .gte("activity_date", first)
        .lte("activity_date", last)
        .order("activity_date");
      if (b.error) setBookingsOk(false);
      else { setBookingsOk(true); setBookings(b.data || []); }
      // Guest questionnaires (table may not exist yet: then the list simply stays empty).
      const q = await supabase
        .from("guide_questionnaires")
        .select("id,booking_id,tour_date,form_type,guest_name,guide,created_at,created_by,drive_status,drive_url")
        .gte("tour_date", first)
        .lte("tour_date", last)
        .order("tour_date", { ascending: false });
      setQuestionnaires(q.error ? [] : q.data || []);
    })();
  }, [auth.state, days]);

  // Match a guide name typed in a booking to a roster name ("Beby" -> "Mang Beby").
  const matchGuide = useMemo(() => {
    const lower = guides.map((g) => [g, g.toLowerCase()]);
    return (token) => {
      const t = token.toLowerCase();
      const exact = lower.find(([, l]) => l === t);
      if (exact) return exact[0];
      const near = lower.filter(([, l]) => l.split(/\s+/).includes(t) || t.split(/\s+/).includes(l));
      return near.length === 1 ? near[0][0] : null;
    };
  }, [guides]);

  const live = useMemo(() => bookings.filter((b) => b.status !== "Cancelled"), [bookings]);
  // What is shown in the table and in "My bookings": everything, or only the guide being viewed as.
  const shownStaff = viewAs ? staff.filter((s) => s.name === viewAs) : staff;
  const shownGuides = viewAs ? guides.filter((g) => g === viewAs) : guides;
  const liveShown = viewAs ? live.filter((b) => splitNames(b.guide).some((t) => matchGuide(t) === viewAs)) : live;
  const needsGuide = (b) => !(b.not_included || []).includes("guide"); // "No guide needed" bookings are never flagged
  const bookedBy = useMemo(() => {
    const m = {}; // "guide|iso" -> bookings
    const unknown = new Set();
    for (const b of live) {
      for (const tok of splitNames(b.guide)) {
        const g = matchGuide(tok);
        if (!g) { unknown.add(tok); continue; }
        (m[`${g}|${b.activity_date}`] ||= []).push(b);
      }
    }
    return { m, unknown: [...unknown] };
  }, [live, matchGuide]);

  const codeOf = (g, iso) => roster[`${g}|${iso}`] || "";

  async function openQuestionnaire(booking, row) {
    const { data, error: e } = await supabase.from("guide_questionnaires").select("*").eq("id", row.id).single();
    if (e) return setError(`Could not open the questionnaire: ${e.message}`);
    setQForm({ booking: booking || bookings.find((x) => x.id === row.booking_id) || null, existing: data });
  }

  async function setCode(g, iso, code) {
    const key = `${g}|${iso}`;
    const before = roster[key];
    setRoster((r) => { const n = { ...r }; if (code) n[key] = code; else delete n[key]; return n; });
    const res = code
      ? await supabase.from("guide_roster").upsert({ guide: g, day: iso, code, updated_at: new Date().toISOString() })
      : await supabase.from("guide_roster").delete().eq("guide", g).eq("day", iso);
    if (res.error) {
      setError(`Could not save: ${res.error.message}`);
      setRoster((r) => { const n = { ...r }; if (before) n[key] = before; else delete n[key]; return n; });
      return;
    }
    // A PH day is also a PH request (approved), so the monthly PH quota stays right. Only managers can get here.
    if (code === "PH" && before !== "PH") {
      await supabase.from("ph_requests").upsert(
        { employee: g, day: iso, status: "Approved", note: "Set in the schedule", created_by: auth.profile.id, decided_by: auth.profile.id, decided_at: new Date().toISOString() },
        { onConflict: "employee,day" },
      );
    } else if (before === "PH" && code !== "PH") {
      await supabase.from("ph_requests").delete().eq("employee", g).eq("day", iso);
    }
  }

  async function addGuide() {
    const name = newGuide.trim();
    if (!name || staff.some((s) => s.name.toLowerCase() === name.toLowerCase())) return;
    setBusy(true);
    const rule = DEFAULT_RULE[newDept] || "none";
    const res = await supabase.from("guide_staff").insert({ name, sort_order: staff.length + 1, department: newDept, rule });
    setBusy(false);
    if (res.error) return setError(`Could not add ${name}: ${res.error.message}`);
    setStaff((x) => [...x, { name, department: newDept, rule, locked: false }]);
    setNewGuide("");
  }
  async function removeGuide(g) {
    if (!window.confirm(`Remove ${g} from the schedule? Their codes in every month are deleted too.`)) return;
    const res = await supabase.from("guide_staff").delete().eq("name", g);
    if (res.error) return setError(`Could not remove ${g}: ${res.error.message}`);
    setStaff((x) => x.filter((s) => s.name !== g));
  }
  // Owner only: lock a person so that nobody else can change their days off (the database enforces it too).
  async function toggleLock(name) {
    const before = Boolean(staff.find((s) => s.name === name)?.locked);
    setStaff((x) => x.map((s) => (s.name === name ? { ...s, locked: !before } : s)));
    const res = await supabase.from("guide_staff").update({ locked: !before }).eq("name", name);
    if (res.error) {
      setError(`Could not change the lock: ${res.error.message}`);
      setStaff((x) => x.map((s) => (s.name === name ? { ...s, locked: before } : s)));
    }
  }
  async function setRule(name, rule) {
    const before = staff.find((s) => s.name === name)?.rule;
    setStaff((x) => x.map((s) => (s.name === name ? { ...s, rule } : s)));
    const res = await supabase.from("guide_staff").update({ rule }).eq("name", name);
    if (res.error) {
      setError(`Could not save the rule: ${res.error.message}`);
      setStaff((x) => x.map((s) => (s.name === name ? { ...s, rule: before } : s)));
    }
  }
  // "Sunday off" / "Friday off" people: put DO on every such weekday of the month that is still empty.
  async function fillOffDays(people) {
    const rows = [];
    for (const s of people) {
      for (const d of days) if (d.dow === RULE_WEEKDAY[s.rule] && !roster[`${s.name}|${d.iso}`]) rows.push({ guide: s.name, day: d.iso, code: "DO", updated_at: new Date().toISOString() });
    }
    if (rows.length === 0) return;
    setBusy(true);
    const res = await supabase.from("guide_roster").upsert(rows);
    setBusy(false);
    if (res.error) return setError(`Could not fill the days off: ${res.error.message}`);
    setRoster((r) => ({ ...r, ...Object.fromEntries(rows.map((x) => [`${x.guide}|${x.day}`, "DO"])) }));
  }

  // Quick fix from "Check a day": put a free guide on a booking. For a booking whose guide is off, the off guide is replaced.
  async function assignGuide(b, name) {
    if (!name) return;
    if (name === NO_GUIDE) {
      // Same as ticking "Guide" under "not included" in the booking form: no guide, no guide cost, no guide line on the passenger list.
      const patch = {
        guide: "",
        not_included: [...new Set([...(b.not_included || []), "guide"])],
        inclusions: dropInclusions(b.inclusions, ["guide"]),
      };
      setBusy(true);
      const r = await supabase.from("bookings").update(patch).eq("id", b.id);
      setBusy(false);
      if (r.error) return setError(`Could not save: ${r.error.message}`);
      setBookings((all) => all.map((x) => (x.id === b.id ? { ...x, ...patch } : x)));
      return;
    }
    const keep = splitNames(b.guide).filter((t) => {
      const g = matchGuide(t);
      return !(g && OFF.includes(codeOf(g, b.activity_date)));
    });
    const next = [...keep, name].join(", ");
    setBusy(true);
    const res = await supabase.from("bookings").update({ guide: next }).eq("id", b.id);
    setBusy(false);
    if (res.error) return setError(`Could not set the guide: ${res.error.message}`);
    setBookings((all) => all.map((x) => (x.id === b.id ? { ...x, guide: next } : x)));
    // The database fills the guide's cell in the schedule (G, S or T) when a guide goes on a booking: read it back.
    const r = await supabase.from("guide_roster").select("guide,day,code").gte("day", days[0].iso).lte("day", days[days.length - 1].iso);
    if (!r.error) setRoster(Object.fromEntries((r.data || []).map((x) => [`${x.guide}|${x.day}`, x.code])));
  }

  const totals = (g, cols) => {
    const t = { counts: cols.map(() => 0), off: 0, leave: 0, ph: 0 };
    for (const d of days) {
      const c = codeOf(g, d.iso);
      const i = cols.findIndex(([code]) => code === c);
      if (i >= 0) t.counts[i]++;
      else if (c === "DO" || c === "DO REQ") t.off++;
      else if (c === "CT" || c === "DC") t.leave++;
      else if (c === "PH") t.ph++;
    }
    return t;
  };

  // Schedule rules per person: "5+1" = at most five working days in a row, then a day off; "sunday" / "friday" = off on every such weekday.
  const ruleIssues = useMemo(() => {
    const out = {}; // "name|iso" -> message
    for (const s of staff) {
      let run = 0;
      for (const d of days) {
        const c = roster[`${s.name}|${d.iso}`] || "";
        if (RULE_WEEKDAY[s.rule] !== undefined && d.dow === RULE_WEEKDAY[s.rule]) {
          const nm = RULE_DAYNAME[s.rule];
          if (c && !NOT_WORKING.includes(c)) out[`${s.name}|${d.iso}`] = `${nm} should be off (it is ${c})`;
          else if (!c && d.iso >= today && !holidays[d.iso]) out[`${s.name}|${d.iso}`] = `${nm} has no DO yet`;
        }
        if (s.rule === "5+1") {
          if (c && !NOT_WORKING.includes(c)) {
            run++;
            if (run > 5) out[`${s.name}|${d.iso}`] = `${ordinal(run)} working day in a row (5 days, then DO)`;
          } else run = 0;
        }
      }
    }
    return out;
  }, [staff, roster, days, today, holidays]);

  // Everything to look at in the check: per day, who is off, who is free, bookings without a guide or with an off guide.
  const dayCheck = (iso) => {
    const dayBookings = live.filter((b) => b.activity_date === iso);
    const off = guides.filter((g) => OFF.includes(codeOf(g, iso)));
    const free = guides.filter((g) => !OFF.includes(codeOf(g, iso)));
    const noGuide = dayBookings.filter((b) => needsGuide(b) && splitNames(b.guide).length === 0);
    const clash = [];
    for (const b of dayBookings) {
      for (const tok of splitNames(b.guide)) {
        const g = matchGuide(tok);
        if (g && OFF.includes(codeOf(g, iso))) clash.push({ b, g, code: codeOf(g, iso) });
      }
    }
    return { dayBookings, off, free, noGuide, clash };
  };

  const problems = useMemo(() => {
    const out = [];
    for (const d of days) {
      if (d.iso < today) continue;
      const c = dayCheck(d.iso);
      if (c.noGuide.length || c.clash.length) out.push({ iso: d.iso, ...c });
    }
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [days, live, roster, guides, today]);

  if (auth.state === "loading") return <Shell><p className="p-6 text-slate-500">Loading…</p></Shell>;
  if (auth.state === "noconfig") return <Shell><p className="p-6 text-red-700">Supabase is not configured.</p></Shell>;
  if (auth.state === "loggedout")
    return (
      <Shell>
        <div className="p-6">
          <p className="mb-3 text-slate-700">Please log in first.</p>
          <Link href="/login" className="rounded-lg bg-teal-700 px-4 py-2 font-semibold text-white">Go to login</Link>
        </div>
      </Shell>
    );
  if (auth.state === "denied")
    return (
      <Shell>
        <div className="p-6">
          <p className="mb-3 text-slate-700">You do not have access to the guide schedule. Ask the master admin to switch it on for your account.</p>
          <Link href="/portal" className="rounded-lg bg-teal-700 px-4 py-2 font-semibold text-white">Back to home</Link>
        </div>
      </Shell>
    );

  const check = dayCheck(checkDate);
  const goDay = (delta) => {
    const d = new Date(`${checkDate}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() + delta);
    const iso = d.toISOString().slice(0, 10);
    setCheckDate(iso);
    setMonth(iso.slice(0, 7));
  };
  const cell = "border border-slate-200 px-0.5 py-1 text-center text-xs";
  const headCls = (d) =>
    d.iso === today ? "bg-teal-100 text-teal-800"
    : holidays[d.iso]?.kind === "National" ? "bg-red-100 text-red-800"
    : holidays[d.iso] ? "bg-amber-100 text-amber-800"
    : d.dow === 0 || d.dow === 6 ? "bg-slate-100" : "";
  const deptList = [...DEPTS, ...new Set(shownStaff.map((x) => x.department).filter((x) => !DEPTS.includes(x)))].filter((dp) => shownStaff.some((x) => x.department === dp));
  const monthHolidays = days.filter((d) => holidays[d.iso]);
  const phQuota = monthHolidays.filter((d) => holidays[d.iso].kind === "National").length;
  const issueList = Object.entries(ruleIssues)
    .map(([k, msg]) => { const i = k.lastIndexOf("|"); return [k.slice(0, i), k.slice(i + 1), msg]; })
    .filter(([name]) => shownStaff.some((x) => x.name === name))
    .sort((a, b) => a[1].localeCompare(b[1]) || a[0].localeCompare(b[0]));

  return (
    <Shell>
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white px-4 py-3">
        <div className="flex items-center gap-3">
          <AppMenu profile={auth.profile} />
          <div>
            <h1 className="text-lg font-bold text-slate-900">Guide &amp; staff schedule · {monthName}</h1>
            <p className="text-xs text-slate-500">Alam Bali Santhi · {auth.profile.name}{canEdit ? "" : " · view only"}</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <ThemeToggle />
        </div>
      </header>

      <div className="mx-auto w-full max-w-[1400px] space-y-4 p-4">
        {error && (
          <div className="flex items-start justify-between gap-3 rounded-lg bg-red-50 p-3 text-sm text-red-800">
            <span>{error}</span>
            <button type="button" onClick={() => setError("")} className="font-semibold">Close</button>
          </div>
        )}

        {viewAs && (
          <div className="flex items-center justify-between gap-3 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
            <span>Viewing as <span className="font-semibold">{viewAs}</span>: this is what that guide sees (own row and own bookings, no editing).</span>
            <button type="button" onClick={() => setViewAs("")} className="font-semibold">Back to master view</button>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => setMonth(shiftMonth(month, -1))} className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-semibold text-slate-700">← Previous</button>
          <button type="button" onClick={() => setMonth(today.slice(0, 7))} className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-semibold text-slate-700">This month</button>
          <button type="button" onClick={() => setMonth(shiftMonth(month, 1))} className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-semibold text-slate-700">Next →</button>
          {auth.profile.role === "GOD" && staff.length > 0 && (
            <label className="ml-2 flex items-center gap-1 text-sm font-semibold text-slate-700">
              View as
              <select value={viewAs} onChange={(e) => setViewAs(e.target.value)} className="rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-sm font-semibold">
                <option value="">Everyone (master view)</option>
                {staff.map((x) => <option key={x.name} value={x.name}>{x.name}</option>)}
              </select>
            </label>
          )}
          <span className="ml-2 text-xs text-slate-500">
            {CODES.map((c) => (
              <span key={c.code} className={`mr-1 inline-block rounded px-1.5 py-0.5 font-semibold ${c.cls}`}>{c.code} {c.label}</span>
            ))}
          </span>
        </div>

        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full border-collapse text-slate-800">
            <tbody>
              {deptList.map((dept) => {
                const people = shownStaff.filter((p) => p.department === dept);
                const cols = DEPT_COLS[dept] || [];
                const padded = [0, 1, 2].map((i) => cols[i] || null);
                const countCols = padded.map((c) => c || ["", ""]);
                const offDayPeople = people.filter((p) => RULE_WEEKDAY[p.rule] !== undefined);
                return (
                  <React.Fragment key={dept}>
                    <tr>
                      <th className={`${cell} sticky left-0 z-10 min-w-[130px] bg-white px-2 text-left font-bold uppercase`}>
                        <div className="flex items-center justify-between gap-1">
                          <span>{dept}</span>
                          {canEdit && offDayPeople.length > 0 && (
                            <button type="button" disabled={busy} onClick={() => fillOffDays(offDayPeople.filter((p) => !p.locked || isGod))} title="Put DO on every empty Sunday / Friday of this month, by each person's rule" className="rounded border border-slate-300 px-1 text-[10px] font-semibold normal-case text-slate-600">Fill days off</button>
                          )}
                        </div>
                      </th>
                      {days.map((d) => {
                        const h = holidays[d.iso];
                        return (
                          <th key={d.iso} title={h ? `${h.name} (${h.kind})` : undefined} className={`${cell} min-w-[54px] font-semibold ${headCls(d)}`}>
                            <div className="text-[10px] font-normal text-slate-500">{WEEKDAY[d.dow]}</div>
                            {d.n}
                            {h && <div className="text-[9px] font-bold">{h.kind === "National" ? "PH" : "CB"}</div>}
                          </th>
                        );
                      })}
                      {countCols.map((c, i) => <th key={i} className={`${cell} px-2 font-bold`}>{c[1]}</th>)}
                      <th className={`${cell} px-2 font-bold`}>Off</th>
                      <th className={`${cell} px-2 font-bold`}>Leave</th>
                      <th className={`${cell} px-2 font-bold`}>PH</th>
                    </tr>
                    {people.map((p) => {
                      const g = p.name;
                      const t = totals(g, cols);
                      const lockedOff = Boolean(p.locked) && !isGod; // a locked person's days off can only be changed by the owner
                      const options = (DEPT_CODES[dept] || DEPT_CODES.Guide).filter((x) => (x !== "PH" || isManager) && !(lockedOff && DAYOFF_CODES.includes(x)));
                      return (
                        <tr key={g}>
                          <td className={`${cell} sticky left-0 z-10 bg-white px-2 text-left font-semibold`}>
                            <div className="flex items-center justify-between gap-1">
                              <span>{g}{p.locked && <span title="Days off can only be changed by the owner"> 🔒</span>}</span>
                              {isGod && canEdit && (
                                <button type="button" onClick={() => toggleLock(g)} title={p.locked ? "Unlock: others may change the days off again" : "Lock: only the owner can change the days off"} className="text-[10px] font-normal text-slate-500 hover:text-slate-900">{p.locked ? "Unlock" : "Lock"}</button>
                              )}
                              {canEdit && !lockedOff && (
                                <button type="button" onClick={() => removeGuide(g)} aria-label={`Remove ${g}`} className="text-slate-400 hover:text-red-700">×</button>
                              )}
                            </div>
                            {canEdit && !lockedOff ? (
                              <select value={p.rule} onChange={(e) => setRule(g, e.target.value)} aria-label={`Rule for ${g}`} className="w-full bg-transparent text-[10px] font-normal text-slate-500">
                                {RULES.map(([v, label]) => <option key={v} value={v}>{label}</option>)}
                              </select>
                            ) : (
                              RULE_SHORT[p.rule] && <div className="text-[10px] font-normal text-slate-500">{RULE_SHORT[p.rule]}</div>
                            )}
                          </td>
                          {days.map((d) => {
                            const c = codeOf(g, d.iso);
                            const booked = bookedBy.m[`${g}|${d.iso}`] || [];
                            const clash = booked.length > 0 && OFF.includes(c);
                            const warn = ruleIssues[`${g}|${d.iso}`];
                            const tip = [booked.length ? `${booked.length} booking(s): ${booked.map((b) => b.guest_names[0] || "-").join(", ")}` : "", warn || ""].filter(Boolean).join(" · ") || undefined;
                            const opts = c && !options.includes(c) ? [...options, c] : options;
                            const locked = (c === "PH" && !isManager) || (lockedOff && DAYOFF_CODES.includes(c)); // PH is approved by a manager; the days off of a locked person only by the owner
                            return (
                              <td key={d.iso} title={tip} className={`${cell} relative ${CODE_CLS[c] || ""} ${clash ? "outline outline-2 -outline-offset-2 outline-red-600" : warn ? "outline outline-2 -outline-offset-2 outline-amber-500" : ""}`}>
                                {canEdit && !locked ? (
                                  <select
                                    value={c}
                                    onChange={(e) => setCode(g, d.iso, e.target.value)}
                                    className="w-full cursor-pointer appearance-none bg-transparent text-center text-xs font-semibold"
                                    aria-label={`${g} ${d.iso}`}
                                  >
                                    <option value="">·</option>
                                    {opts.map((x) => <option key={x} value={x}>{x}</option>)}
                                  </select>
                                ) : (
                                  <span className="font-semibold">{c || "·"}</span>
                                )}
                                {booked.length > 0 && <span className="absolute right-0.5 top-0 text-[9px] font-bold text-emerald-700">●{booked.length > 1 ? booked.length : ""}</span>}
                                {warn && <span className="absolute left-0.5 top-0 text-[9px] font-bold text-amber-700">!</span>}
                              </td>
                            );
                          })}
                          {countCols.map((c, i) => <td key={i} className={`${cell} px-2`}>{c[0] ? t.counts[i] : ""}</td>)}
                          <td className={`${cell} px-2`}>{t.off}</td>
                          <td className={`${cell} px-2`}>{t.leave}</td>
                          <td className={`${cell} px-2`}>{t.ph}</td>
                        </tr>
                      );
                    })}
                    {dept === "Guide" && (
                      <>
                        <tr className="bg-slate-50 font-semibold">
                          <td className={`${cell} sticky left-0 z-10 bg-slate-50 px-2 text-left`}>Guides free</td>
                          {days.map((d) => <td key={d.iso} className={cell}>{shownGuides.filter((g) => !OFF.includes(codeOf(g, d.iso))).length}</td>)}
                          <td colSpan={6} className={cell} />
                        </tr>
                        {bookingsOk && (
                          <tr className="bg-slate-50 font-semibold">
                            <td className={`${cell} sticky left-0 z-10 bg-slate-50 px-2 text-left`}>Bookings</td>
                            {days.map((d) => {
                              const n = liveShown.filter((b) => b.activity_date === d.iso).length;
                              const free = shownGuides.filter((g) => !OFF.includes(codeOf(g, d.iso))).length;
                              return <td key={d.iso} className={`${cell} ${n > free && shownGuides.length ? "bg-red-100 text-red-800" : ""}`}>{n || "·"}</td>;
                            })}
                            <td colSpan={6} className={cell} />
                          </tr>
                        )}
                      </>
                    )}
                  </React.Fragment>
                );
              })}
              {shownStaff.length === 0 && (
                <tr><td colSpan={days.length + 7} className="p-4 text-center text-sm text-slate-500">No staff yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-slate-500">
          ● in a cell = the guide is named on a booking that day (hover for the guest). A red frame means that guide is marked off but is on a booking.
          A red number under Bookings means more bookings than guides who are free.
          When a guide is put on a booking, their cell fills in by itself: G if the booking says group, S if it includes snorkeling, otherwise T (a day off is never overwritten).
          An amber frame with ! means the person&apos;s rule is broken that day (5 working days then a DO, or the Sunday / Friday off), hover for the reason. A 🔒 means only the owner can change that person&apos;s days off.
        </p>
        {monthHolidays.length > 0 && (
          <div className="rounded-lg border border-slate-200 bg-white p-3 text-sm text-slate-800">
            <p className="mb-1 font-semibold">Public holidays in {monthName}</p>
            <ul className="space-y-0.5 text-xs">
              {monthHolidays.map((d) => (
                <li key={d.iso}>
                  <span className="font-semibold">{WEEKDAY[d.dow]} {d.n}</span> · {holidays[d.iso].name}
                  <span className={`ml-1 rounded px-1.5 py-0.5 text-[10px] font-semibold ${holidays[d.iso].kind === "National" ? "bg-red-100 text-red-800" : "bg-amber-100 text-amber-800"}`}>
                    {holidays[d.iso].kind === "National" ? "National" : "Cuti bersama (no PH)"}
                  </span>
                </li>
              ))}
            </ul>
            <p className="mt-2 text-xs text-slate-500">
              {phQuota > 0
                ? `Everybody may take up to ${phQuota} PH day${phQuota > 1 ? "s" : ""} in ${monthName}. It does not carry over to the next month, and a manager has to approve it (ask on the Izin / Cuti page).`
                : `No national holiday in ${monthName}, so there is no PH this month.`}
            </p>
          </div>
        )}
        {issueList.length > 0 && (
          <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
            <p className="mb-1 font-semibold">Schedule rules ({issueList.length})</p>
            <ul className="space-y-0.5 text-xs">
              {issueList.slice(0, 40).map(([name, iso, msg]) => (
                <li key={`${name}|${iso}`}>
                  <span className="font-semibold">{name}</span> · {longDate(iso).replace(/, \d{4}$/, "")}: {msg}
                </li>
              ))}
              {issueList.length > 40 && <li>… and {issueList.length - 40} more</li>}
            </ul>
          </div>
        )}

        {canEdit && (
          <div className="flex flex-wrap items-center gap-2">
            <input
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              placeholder="New staff name"
              value={newGuide}
              onChange={(e) => setNewGuide(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && addGuide()}
            />
            <select value={newDept} onChange={(e) => setNewDept(e.target.value)} aria-label="Department" className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm">
              {DEPTS.map((x) => <option key={x} value={x}>{x}</option>)}
            </select>
            <button type="button" disabled={busy || !newGuide.trim()} onClick={addGuide} className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">+ Add staff</button>
          </div>
        )}

        {!bookingsOk && (
          <div className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">Your account cannot view bookings, so the booking checks below are hidden.</div>
        )}

        {isGuide && staff.length === 0 && !error && (
          <div className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
            No schedule found for &quot;{auth.profile.name}&quot;. The account name must be the same as your name in the guide schedule. Ask the office to check it.
          </div>
        )}

        {asGuide && bookingsOk && (
          <section className="rounded-xl border border-slate-200 bg-white p-4">
            <h2 className="mb-3 text-sm font-bold uppercase tracking-wide text-slate-500">{viewAs ? `${viewAs}'s bookings` : "My bookings"} in {monthName}</h2>
            {liveShown.length === 0 ? (
              <p className="text-sm text-slate-500">No booking is set for you this month.</p>
            ) : (
              <ul className="space-y-1 text-sm text-slate-800">
                {liveShown.map((b) => (
                  <li key={b.id} className="flex flex-wrap items-center gap-2">
                    <span>
                      <span className="font-semibold">{longDate(b.activity_date)}</span> · {b.guest_names[0] || "-"} · {b.pax} pax · {b.package}
                    </span>
                    {(() => {
                      const done = questionnaires.filter((x) => x.booking_id === b.id);
                      const started = b.activity_date <= today; // the tour day has come: the guide can fill it in
                      return (
                        <span className="flex items-center gap-1">
                          {done.map((x) => (
                            <button key={x.id} type="button" onClick={() => openQuestionnaire(b, x)} className="rounded-full bg-emerald-100 px-2 py-1 text-xs font-semibold text-emerald-800">
                              ✓ {FORMS[x.form_type]?.label || "Questionnaire"} · {x.guest_name || "guest"}{x.drive_status === "saved" ? " · ☁ Drive" : x.drive_status === "failed" ? " · ⚠ not in Drive" : ""}
                            </button>
                          ))}
                          <button
                            type="button"
                            disabled={!started}
                            onClick={() => setQForm({ booking: b, existing: null })}
                            title={started ? "Fill in the guest questionnaire for this tour" : "Available on the tour day"}
                            className="rounded-lg bg-teal-700 px-3 py-1 text-xs font-semibold text-white disabled:bg-slate-300"
                          >
                            {done.length ? "+ Another questionnaire" : "Questionnaire"}
                          </button>
                        </span>
                      );
                    })()}
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}

        {!asGuide && questionnaires.length > 0 && (
          <section className="rounded-xl border border-slate-200 bg-white p-4">
            <h2 className="mb-3 text-sm font-bold uppercase tracking-wide text-slate-500">Guest questionnaires in {monthName} ({questionnaires.length})</h2>
            <ul className="space-y-1 text-sm text-slate-800">
              {questionnaires.slice(0, 30).map((x) => (
                <li key={x.id} className="flex flex-wrap items-center gap-2">
                  <span><span className="font-semibold">{longDate(x.tour_date)}</span> · {x.guest_name || "-"} · {FORMS[x.form_type]?.label || x.form_type} · {x.guide || "-"}{x.drive_status === "failed" ? " · ⚠ not in Drive" : ""}</span>
                  {x.drive_url && <a href={x.drive_url} target="_blank" rel="noreferrer" className="rounded-lg border border-slate-300 px-2 py-1 text-xs font-semibold text-slate-700">PDF in Drive</a>}
                  <button type="button" onClick={() => openQuestionnaire(bookings.find((b) => b.id === x.booking_id), x)} className="rounded-lg border border-slate-300 px-2 py-1 text-xs font-semibold text-slate-700">Open</button>
                </li>
              ))}
            </ul>
          </section>
        )}

        {!asGuide && bookingsOk && (
          <div className="grid gap-4 lg:grid-cols-2">
            <section className="rounded-xl border border-slate-200 bg-white p-4">
              <h2 className="mb-3 text-sm font-bold uppercase tracking-wide text-slate-500">Check a day</h2>
              <div className="mb-3 flex flex-wrap items-center gap-2">
                <button type="button" aria-label="Previous day" onClick={() => goDay(-1)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700">←</button>
                <select
                  aria-label="Pick a day"
                  value={checkDate.slice(0, 7) === month ? checkDate : ""}
                  onChange={(e) => e.target.value && setCheckDate(e.target.value)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold"
                >
                  {checkDate.slice(0, 7) !== month && <option value="">Pick a day…</option>}
                  {days.map((d) => {
                    const c = dayCheck(d.iso);
                    return (
                      <option key={d.iso} value={d.iso}>
                        {WEEKDAY[d.dow]} {d.n}{d.iso === today ? " (today)" : ""} · {c.off.length} off · {c.free.length} free
                      </option>
                    );
                  })}
                </select>
                <button type="button" aria-label="Next day" onClick={() => goDay(1)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700">→</button>
                <input type="date" value={checkDate} onChange={(e) => { setCheckDate(e.target.value); if (e.target.value) setMonth(e.target.value.slice(0, 7)); }} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm" />
                <button type="button" onClick={() => { setCheckDate(today); setMonth(today.slice(0, 7)); }} className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700">Today</button>
                <button type="button" onClick={() => { const t = baliDate(1); setCheckDate(t); setMonth(t.slice(0, 7)); }} className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700">Tomorrow</button>
              </div>
              <p className="mb-2 text-sm font-semibold">{longDate(checkDate)}</p>
              {checkDate.slice(0, 7) !== month ? null : (
                <ul className="space-y-2 text-sm">
                  <li>
                    <p className="mb-1 font-semibold text-amber-800">Day off / leave ({check.off.length})</p>
                    <div className="flex flex-wrap gap-1">
                      {check.off.length === 0 && <span className="text-slate-500">nobody</span>}
                      {check.off.map((g) => (
                        <span key={g} className="rounded-full bg-amber-100 px-2 py-1 text-xs font-semibold text-amber-800">{g} · {codeOf(g, checkDate)}</span>
                      ))}
                    </div>
                  </li>
                  <li>
                    <p className="mb-1 font-semibold text-emerald-800">Free ({check.free.length})</p>
                    <div className="flex flex-wrap gap-1">
                      {check.free.length === 0 && <span className="text-slate-500">nobody</span>}
                      {check.free.map((g) => {
                        const n = (bookedBy.m[`${g}|${checkDate}`] || []).length;
                        const c = codeOf(g, checkDate);
                        return (
                          <span key={g} className="rounded-full bg-emerald-100 px-2 py-1 text-xs font-semibold text-emerald-800">
                            {g}{c ? ` · ${c}` : ""}{n ? ` · ${n} booking${n > 1 ? "s" : ""}` : ""}
                          </span>
                        );
                      })}
                    </div>
                  </li>
                  <li><span className="font-semibold">Bookings: </span>{check.dayBookings.length}</li>
                  {check.noGuide.length > 0 && (
                    <li className="rounded-lg bg-red-50 p-2 text-red-800">
                      <p className="mb-1 font-semibold">No guide yet</p>
                      <ul className="space-y-2">
                        {check.noGuide.map((b) => (
                          <FixRow key={b.id} b={b} free={check.free} bookedBy={bookedBy.m} date={checkDate} canAssign={canAssign} busy={busy} onAssign={assignGuide} />
                        ))}
                      </ul>
                    </li>
                  )}
                  {check.clash.length > 0 && (
                    <li className="rounded-lg bg-red-50 p-2 text-red-800">
                      <p className="mb-1 font-semibold">Guide is off</p>
                      <ul className="space-y-2">
                        {check.clash.map((c, i) => (
                          <FixRow key={`${c.b.id}-${i}`} b={c.b} note={`${c.g} is off (${c.code})`} free={check.free} bookedBy={bookedBy.m} date={checkDate} canAssign={canAssign} busy={busy} onAssign={assignGuide} />
                        ))}
                      </ul>
                    </li>
                  )}
                  {check.dayBookings.length > 0 && check.noGuide.length === 0 && check.clash.length === 0 && (
                    <li className="rounded-lg bg-emerald-50 p-2 text-emerald-800">Every booking has a guide who is not off.</li>
                  )}
                </ul>
              )}
            </section>

            <section className="rounded-xl border border-slate-200 bg-white p-4">
              <h2 className="mb-3 text-sm font-bold uppercase tracking-wide text-slate-500">Needs attention this month</h2>
              {problems.length === 0 ? (
                <p className="text-sm text-slate-500">No booking without a guide, and no guide on a booking while off, from today to the end of the month.</p>
              ) : (
                <ul className="divide-y divide-slate-100 text-sm">
                  {problems.map((p) => (
                    <li key={p.iso} className="py-2">
                      <button type="button" onClick={() => setCheckDate(p.iso)} className="font-semibold text-teal-800">{longDate(p.iso).replace(/, \d{4}$/, "")}</button>
                      {(p.noGuide.length > 0 || p.clash.length > 0) && (
                        <ul className="mt-1 space-y-2 rounded-lg bg-red-50 p-2 text-red-800">
                          {p.noGuide.map((b) => (
                            <FixRow key={b.id} b={b} note="no guide" free={p.free} bookedBy={bookedBy.m} date={p.iso} canAssign={canAssign} busy={busy} onAssign={assignGuide} />
                          ))}
                          {p.clash.map((c, i) => (
                            <FixRow key={`${c.b.id}-${i}`} b={c.b} note={`${c.g} is off (${c.code})`} free={p.free} bookedBy={bookedBy.m} date={p.iso} canAssign={canAssign} busy={busy} onAssign={assignGuide} />
                          ))}
                        </ul>
                      )}
                    </li>
                  ))}
                </ul>
              )}
              {bookedBy.unknown.length > 0 && (
                <p className="mt-3 text-xs text-slate-500">Names on bookings that are not in this schedule: {bookedBy.unknown.join(", ")}</p>
              )}
            </section>
          </div>
        )}
      </div>
      {qForm && (
        <QuestionnaireForm
          booking={qForm.booking}
          existing={qForm.existing}
          guideName={viewAs || auth.profile?.name}
          asGuide={asGuide}
          onClose={() => setQForm(null)}
          onSaved={(row) => {
            setQuestionnaires((list) => [row, ...list.filter((x) => x.id !== row.id)]);
            setQForm(null);
          }}
        />
      )}
    </Shell>
  );
}

// Opens the booking in the Bookings page, straight in its edit form (for accounts that may edit it).
function BookingLink({ b }) {
  return (
    <a href={`/bookings?edit=${b.id}`} target="_blank" rel="noreferrer" className="font-semibold underline decoration-dotted underline-offset-2" title="Open this booking">
      {b.guest_names[0] || "no name"}
    </a>
  );
}

// One highlighted booking in "Check a day" with a dropdown of the free guides to put on it.
function FixRow({ b, note, free, bookedBy, date, canAssign, busy, onAssign }) {
  return (
    <li className="flex flex-wrap items-center justify-between gap-2">
      <span>
        <BookingLink b={b} /> ({b.pax} pax{b.agent ? ` · ${b.agent}` : ""}){note ? ` · ${note}` : ""}
      </span>
      {canAssign && (
        <select
          value=""
          disabled={busy}
          onChange={(e) => onAssign(b, e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs font-semibold text-slate-800"
          aria-label={`Set guide for ${b.guest_names[0] || "booking"}`}
        >
          <option value="">{free.length ? "Set guide…" : "No free guide"}</option>
          <option value={NO_GUIDE}>No guide needed</option>
          {free.map((g) => {
            const n = (bookedBy[`${g}|${date}`] || []).length;
            return <option key={g} value={g}>{g}{n ? ` (${n} booking${n > 1 ? "s" : ""})` : ""}</option>;
          })}
        </select>
      )}
    </li>
  );
}

function Shell({ children }) {
  return <div className="min-h-screen bg-slate-50 text-slate-900">{children}</div>;
}
