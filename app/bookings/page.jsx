"use client";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { supabase, supabaseConfigured } from "../lib/supabase";
import {
  FORM_OPTIONS,
  PARTS,
  QUICK_PACKAGES_DEFAULT,
  clearedFields,
  dropInclusions,
  PACKAGE_TEMPLATES,
  TEMPLATE_FOR_PACKAGE,
  baliDate,
  boatTimesFromVendor,
  bookingFromQuote,
  duplicateGroups,
  emptyBooking,
  fillInclusions,
  longDate,
  missingFields,
  nameKey,
} from "./lib";
import ThemeToggle from "./ThemeToggle";
import AppMenu from "./AppMenu";
import { canOpen } from "./sections";
import { OFF_LABEL, guidesOff, loadRoster, matchGuideName, OFF, splitGuideNames } from "./guideRoster";
import {
  KNOWN_BOAT_VENDORS,
  KNOWN_LUNCH_VENDORS,
  KNOWN_SNORKEL_VENDORS,
  boatVendorOf,
  inclusionKnown,
  lunchMenusFor,
  lunchVendorKnown,
  snorkelVendorOf,
} from "./costing";

const idr = (n) => "Rp" + Math.round(n || 0).toLocaleString("id-ID");

// A booking can have several guides in one field ("Wayan, Komang").
const splitNames = (text) => String(text || "").split(/[,;&\n]+|\band\b/i).map((x) => x.trim()).filter(Boolean);

const QUOTE_BADGE = {
  Draft: "bg-slate-100 text-slate-700",
  Sent: "bg-amber-100 text-amber-800",
  Confirmed: "bg-emerald-100 text-emerald-800",
};

const inputCls =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-base text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20";
const labelCls = "mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500";

export default function BookingsPage() {
  const [auth, setAuth] = useState(() => ({ state: supabaseConfigured ? "loading" : "noconfig", profile: null }));
  const [bookings, setBookings] = useState([]);
  const [quotes, setQuotes] = useState([]);
  const [tab, setTab] = useState("bookings");
  const [range, setRange] = useState("all");
  const [search, setSearch] = useState("");
  const [month, setMonth] = useState("");
  const [dateFilter, setDateFilter] = useState("");
  const [agentFilter, setAgentFilter] = useState("");
  const [picFilter, setPicFilter] = useState("");
  const [guideFilter, setGuideFilter] = useState("");
  const [quoteFilter, setQuoteFilter] = useState("open");
  const [editing, setEditing] = useState(null);
  const [catalog, setCatalog] = useState(null); // only accounts that may read the cost catalog get it; others use the default menu names
  const [error, setError] = useState("");
  const [optionRows, setOptionRows] = useState([]);
  const [optionsError, setOptionsError] = useState("");
  const [quickRows, setQuickRows] = useState(null); // null = table not available: the built-in packages are used

  // What this account may do (see Accounts & permissions); the database enforces the same rules.
  const canViewB = canOpen(auth.profile, "bookings");
  const canAdd = canOpen(auth.profile, "booking_add");
  const canEditB = canOpen(auth.profile, "booking_edit");
  const canQuotes = canOpen(auth.profile, "quotes");
  const canManageLists = canOpen(auth.profile, "lists");
  const today = baliDate(0);
  const tomorrow = baliDate(1);

  const loadOptions = useCallback(async () => {
    const r = await supabase.from("booking_options").select("*").order("category").order("sort_order").order("value");
    if (r.error) setOptionsError(r.error.message);
    else { setOptionsError(""); setOptionRows(r.data || []); }
  }, []);

  const loadQuick = useCallback(async () => {
    const r = await supabase.from("booking_quick_packages").select("*").order("sort_order").order("label");
    setQuickRows(r.error ? null : r.data || []);
  }, []);

  const load = useCallback(async (profile) => {
    // Booking Staff own no quotes, so the database returns none for them.
    const q = await supabase.from("quotes").select("data").order("updated_at", { ascending: false }).limit(500);
    const all = [];
    let failed = null;
    for (let from = 0; ; from += 1000) {
      const page = await supabase
        .from("bookings")
        .select("*")
        .order("activity_date", { ascending: true })
        .order("created_at", { ascending: true })
        .range(from, from + 999);
      if (page.error) { failed = page.error; break; }
      all.push(...page.data);
      if (page.data.length < 1000) break;
    }
    if (failed) setError(`Could not load bookings: ${failed.message}. Has supabase/bookings.sql been run?`);
    else setError("");
    setBookings(all);
    setQuotes((q.data || []).map((r) => r.data));
    const cat = await supabase.from("app_state").select("value").eq("key", "catalog").maybeSingle();
    if (!cat.error && Array.isArray(cat.data?.value)) setCatalog(cat.data.value);
    // Link like /bookings?edit=<id> (from the Accounting guide) opens that booking's edit form straight away.
    const want = new URLSearchParams(window.location.search).get("edit");
    if (want && profile) {
      const found = all.find((b) => b.id === want);
      if (found && canOpen(profile, "booking_edit")) setEditing(found);
      else if (!found) setError("That booking was not found. It may have been deleted.");
      window.history.replaceState(null, "", window.location.pathname);
    }
  }, []);

  useEffect(() => {
    if (!supabaseConfigured) return;
    (async () => {
      const { data } = await supabase.auth.getSession();
      const uid = data?.session?.user?.id;
      if (!uid) return setAuth({ state: "loggedout", profile: null });
      const { data: p } = await supabase.from("profiles").select("*").eq("id", uid).maybeSingle();
      if (!p || p.status !== "Approved") return setAuth({ state: "loggedout", profile: null });
      setAuth({ state: "ok", profile: p });
      const want = new URLSearchParams(window.location.search).get("tab");
      if (want === "quotes" && canOpen(p, "quotes")) setTab("quotes");
      if (want === "lists" && canOpen(p, "lists")) setTab("lists");
      load(p);
      loadOptions();
      loadQuick();
    })();
  }, [load, loadOptions, loadQuick]);

  const quickPackages = quickRows === null ? QUICK_PACKAGES_DEFAULT : quickRows;

  const bookedQuoteIds = useMemo(() => new Set(bookings.filter((b) => b.quote_id).map((b) => b.quote_id)), [bookings]);

  const visibleBookings = useMemo(() => {
    const s = search.trim().toLowerCase();
    return bookings
      .filter((b) => {
        if (range === "today") return b.activity_date === today;
        if (range === "tomorrow") return b.activity_date === tomorrow;
        if (range === "upcoming") return b.activity_date >= today;
        if (range === "past") return b.activity_date < today;
        return true;
      })
      .filter((b) => !month || b.activity_date.startsWith(month))
      .filter((b) => !dateFilter || b.activity_date === dateFilter)
      .filter((b) => !agentFilter || b.agent === agentFilter)
      .filter((b) => !picFilter || b.pic_agent === picFilter)
      .filter((b) => !guideFilter || splitNames(b.guide).includes(guideFilter))
      .filter((b) => {
        if (!s) return true;
        return [b.guest_names.join(" "), b.agent, b.pic_agent, b.package, b.hotel, b.guide, b.driver].join(" ").toLowerCase().includes(s);
      })
      .sort((a, z) => {
        const aPast = a.activity_date < today;
        const zPast = z.activity_date < today;
        if (aPast !== zPast) return aPast ? 1 : -1; // upcoming and today first
        return aPast ? z.activity_date.localeCompare(a.activity_date) : a.activity_date.localeCompare(z.activity_date);
      });
  }, [bookings, range, search, month, dateFilter, agentFilter, picFilter, guideFilter, today, tomorrow]);

  // Guide schedule for the next 3 months (only if this account may read it): lets a booking warn when its guide is off.
  const [roster, setRoster] = useState(null);
  useEffect(() => {
    if (!auth.profile || !canOpen(auth.profile, "guides")) return;
    let live = true;
    loadRoster(today, baliDate(92)).then((r) => { if (live) setRoster(r); });
    return () => { live = false; };
  }, [auth.profile, today]);

  // Problems worth fixing before the day: gaps tomorrow, and a guide on two bookings the same day.
  const alerts = useMemo(() => {
    const out = [];
    const live = bookings.filter((b) => b.status !== "Cancelled");
    for (const b of live.filter((x) => x.activity_date === tomorrow)) {
      const miss = missingFields(b);
      if (miss.length) out.push(`Tomorrow, ${b.guest_names[0] || "no name"} (${b.agent || "no agent"}): missing ${miss.join(", ")}`);
    }
    for (const b of live.filter((x) => x.activity_date >= today)) {
      for (const o of guidesOff(roster, b)) out.push(`${longDate(b.activity_date)}: guide ${o.g} is off (${o.code}) but is on ${b.guest_names[0] || "no name"} (${b.agent || "no agent"})`);
    }
    const seen = {};
    for (const b of live.filter((x) => x.activity_date >= today && x.guide)) {
      const k = `${b.activity_date}|${b.guide.toLowerCase()}`;
      (seen[k] = seen[k] || []).push(b);
    }
    for (const [k, list] of Object.entries(seen)) {
      if (list.length > 1) {
        const [d] = k.split("|");
        out.push(`${list[0].guide} is on ${list.length} bookings on ${longDate(d)}`);
      }
    }
    return out;
  }, [bookings, today, tomorrow, roster]);

  // Same guest name on the same date in two live bookings = probably a double booking.
  const dupes = useMemo(() => duplicateGroups(bookings), [bookings]);
  const dupeGroups = useMemo(() => dupes.groups.filter((g) => g.date >= today), [dupes, today]);

  const quotesShown = useMemo(() => {
    return quotes
      .filter((q) => {
        if (quoteFilter === "open") return q.status !== "Confirmed" || !bookedQuoteIds.has(q.id);
        if (quoteFilter === "all") return true;
        return q.status === quoteFilter;
      })
      .sort((a, z) => (z.savedAt || "").localeCompare(a.savedAt || ""));
  }, [quotes, quoteFilter, bookedQuoteIds]);

  // Dropdown lists: from the database, falling back to the built-in Google Form lists if a category is empty.
  const options = useMemo(() => {
    const out = {};
    for (const cat of Object.keys(FORM_OPTIONS)) {
      const fromDb = optionRows.filter((r) => r.category === cat).map((r) => r.value);
      out[cat] = fromDb.length ? fromDb : FORM_OPTIONS[cat];
    }
    return out;
  }, [optionRows]);

  const suggestions = useMemo(() => {
    const uniq = (key) => [...new Set(bookings.map((b) => b[key]).filter(Boolean))].sort();
    return { guide: uniq("guide"), driver: uniq("driver"), agent: uniq("agent"), restaurant: uniq("restaurant") };
  }, [bookings]);

  // Choices for the filter dropdowns, from the bookings themselves.
  const filterOptions = useMemo(() => {
    const uniq = (list) => [...new Set(list.filter(Boolean))].sort((a, z) => a.localeCompare(z));
    return {
      months: [...new Set(bookings.map((b) => b.activity_date.slice(0, 7)))].sort(),
      agents: uniq(bookings.map((b) => b.agent)),
      pics: uniq(bookings.map((b) => b.pic_agent)),
      guides: uniq(bookings.flatMap((b) => splitNames(b.guide))),
    };
  }, [bookings]);
  const filtersOn = Boolean(month || dateFilter || agentFilter || picFilter || guideFilter || search);
  const clearFilters = () => { setMonth(""); setDateFilter(""); setAgentFilter(""); setPicFilter(""); setGuideFilter(""); setSearch(""); };
  const filteredIds = visibleBookings.filter((b) => b.status !== "Cancelled").map((b) => b.id);

  const save = async (b, price) => {
    const row = {
      ...b,
      guest_names: b.guest_names.map((n) => n.trim()).filter(Boolean),
      inclusions: b.inclusions.map((n) => n.trim()).filter(Boolean),
      pax: Number(b.pax) || 1,
      updated_at: new Date().toISOString(),
    };
    const saved = row.id
      ? await supabase.from("bookings").update(row).eq("id", row.id).select("id").single()
      : await supabase.from("bookings").insert(row).select("id").single();
    if (saved.error) {
      setError(`Could not save: ${saved.error.message}`);
      return false;
    }
    // Special price (accounting only): the form passes undefined when it was not touched.
    if (price !== undefined) {
      const fin = price === null
        ? await supabase.from("booking_finance").delete().eq("booking_id", saved.data.id)
        : await supabase.from("booking_finance").upsert({ booking_id: saved.data.id, sale_price: price, updated_at: new Date().toISOString() });
      if (fin.error) {
        setError(`The booking is saved, but the price was not: ${fin.error.message}`);
        setEditing(null);
        load();
        return false;
      }
    }
    setEditing(null);
    load();
    return true;
  };

  if (auth.state === "loading") return <Shell><p className="p-6 text-slate-500">Loading…</p></Shell>;
  if (auth.state === "noconfig")
    return <Shell><p className="p-6 text-red-700">Supabase is not configured. Add the .env values from .env.example.</p></Shell>;
  if (auth.state === "loggedout")
    return (
      <Shell>
        <div className="p-6">
          <p className="mb-3 text-slate-700">Please log in first.</p>
          <Link href="/login" className="rounded-lg bg-teal-700 px-4 py-2 font-semibold text-white">Go to login</Link>
        </div>
      </Shell>
    );

  if (!canViewB)
    return (
      <Shell>
        <div className="p-6">
          <p className="mb-3 text-slate-700">Your account cannot view bookings. Ask the master admin if you need access.</p>
          <Link href="/portal" className="rounded-lg bg-teal-700 px-4 py-2 font-semibold text-white">Back to home</Link>
        </div>
      </Shell>
    );

  const tomorrowIds = bookings.filter((b) => b.activity_date === tomorrow && b.status !== "Cancelled").map((b) => b.id);

  return (
    <Shell>
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white px-4 py-3">
        <div className="flex items-center gap-3">
          <AppMenu profile={auth.profile} />
          <div>
            <h1 className="text-lg font-bold text-slate-900">Bookings</h1>
            <p className="text-xs text-slate-500">Alam Bali Santhi · {auth.profile.name}</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <ThemeToggle />
          {canAdd && (
            <button
              onClick={() => setEditing(emptyBooking())}
              className="rounded-lg bg-teal-700 px-3 py-2 text-sm font-semibold text-white"
            >
              + New booking
            </button>
          )}
        </div>
      </header>

      <div className="mx-auto w-full max-w-5xl p-4">
        {error && <div className="mb-3 rounded-lg bg-red-50 p-3 text-sm text-red-800">{error}</div>}

        {dupeGroups.length > 0 && (
          <div className="mb-4 rounded-lg border-2 border-red-500 bg-red-50 p-3 text-sm text-red-800">
            <p className="mb-1 font-bold">Possible double booking: please check ({dupeGroups.length})</p>
            <ul className="list-disc pl-5">
              {dupeGroups.map((g, i) => (
                <li key={i}>
                  <span className="font-semibold">{g.name}</span> on {longDate(g.date)}: {g.bookings.map((x) => `${x.agent || "no agent"} (${x.pax} pax)`).join(" and ")}
                </li>
              ))}
            </ul>
            <p className="mt-1 text-xs">If it is the same trip booked twice, cancel one. If it is two different trips, you can ignore this.</p>
          </div>
        )}

        {alerts.length > 0 && (
          <div className="mb-4 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
            <p className="mb-1 font-semibold">Needs attention</p>
            <ul className="list-disc pl-5">{alerts.map((a, i) => <li key={i}>{a}</li>)}</ul>
          </div>
        )}

        <div className="mb-4 flex gap-2">
          {[["bookings", "Bookings"], ...(canQuotes ? [["quotes", "Quotes"]] : []), ...(canManageLists ? [["lists", "Vendor lists"]] : [])].map(([k, label]) => (
            <button
              key={k}
              onClick={() => setTab(k)}
              className={`rounded-full px-4 py-2 text-sm font-semibold ${tab === k ? "bg-teal-700 text-white" : "bg-white text-slate-700 border border-slate-300"}`}
            >
              {label}
              {k === "quotes" && ` (${quotes.filter((q) => q.status !== "Confirmed" || !bookedQuoteIds.has(q.id)).length})`}
            </button>
          ))}
        </div>

        {tab === "bookings" && (
          <>
            <div className="mb-3 flex flex-wrap items-center gap-2">
              {[["today", "Today"], ["tomorrow", "Tomorrow"], ["upcoming", "Upcoming"], ["past", "Past"], ["all", "All"]].map(([k, label]) => (
                <button
                  key={k}
                  onClick={() => setRange(k)}
                  className={`rounded-full px-3 py-1.5 text-sm font-medium ${range === k ? "bg-teal-700 text-white" : "bg-white border border-slate-300 text-slate-700"}`}
                >
                  {label}
                </button>
              ))}
              <input
                className={`${inputCls} max-w-xs`}
                placeholder="Search guest, agent, hotel, guide…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              {tomorrowIds.length > 0 && (
                <a
                  href={`/bookings/passenger-list?${tomorrowIds.map((id) => `id=${id}`).join("&")}`}
                  target="_blank"
                  className="ml-auto rounded-lg border border-teal-700 px-3 py-2 text-sm font-semibold text-teal-800"
                >
                  Passenger lists for tomorrow ({tomorrowIds.length})
                </a>
              )}
            </div>

            <div className="mb-3 grid gap-2 sm:grid-cols-3 lg:grid-cols-6">
              <label className="block">
                <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500">Month</span>
                <select className={inputCls} value={month} onChange={(e) => { setMonth(e.target.value); setDateFilter(""); if (e.target.value) setRange("all"); }}>
                  <option value="">All months</option>
                  {filterOptions.months.map((m) => (
                    <option key={m} value={m}>{new Date(`${m}-01T00:00:00Z`).toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" })}</option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500">Date</span>
                <input type="date" className={inputCls} value={dateFilter} onChange={(e) => { setDateFilter(e.target.value); if (e.target.value) { setMonth(""); setRange("all"); } }} />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500">Agent</span>
                <select className={inputCls} value={agentFilter} onChange={(e) => setAgentFilter(e.target.value)}>
                  <option value="">All agents</option>
                  {filterOptions.agents.map((a) => <option key={a}>{a}</option>)}
                </select>
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500">PIC</span>
                <select className={inputCls} value={picFilter} onChange={(e) => setPicFilter(e.target.value)}>
                  <option value="">All PICs</option>
                  {filterOptions.pics.map((a) => <option key={a}>{a}</option>)}
                </select>
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500">Guide</span>
                <select className={inputCls} value={guideFilter} onChange={(e) => setGuideFilter(e.target.value)}>
                  <option value="">All guides</option>
                  {filterOptions.guides.map((a) => <option key={a}>{a}</option>)}
                </select>
              </label>
              <div className="flex items-end">
                {filtersOn && (
                  <button onClick={clearFilters} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700">Clear filters</button>
                )}
              </div>
            </div>

            <p className="mb-2 flex flex-wrap items-center gap-x-3 text-xs text-slate-500">
              <span>{visibleBookings.length} of {bookings.length} bookings</span>
              {filtersOn && filteredIds.length > 0 && filteredIds.length <= 40 && (
                <a
                  href={`/bookings/passenger-list?${filteredIds.map((id) => `id=${id}`).join("&")}`}
                  target="_blank"
                  className="font-semibold text-teal-800"
                >
                  Passenger lists for these {filteredIds.length}
                </a>
              )}
            </p>
            {visibleBookings.length === 0 && <p className="py-10 text-center text-slate-500">No bookings here.</p>}
            <div className="grid gap-3">
              {visibleBookings.map((b, i) => {
                const isPast = b.activity_date < today;
                const prevPast = i > 0 && visibleBookings[i - 1].activity_date < today;
                const heading =
                  i === 0 ? (isPast ? "Past bookings" : "Today and upcoming") : isPast && !prevPast ? "Past bookings" : null;
                return (
                  <React.Fragment key={b.id}>
                    {heading && range === "all" && <h2 className="mt-3 text-sm font-bold uppercase tracking-wide text-slate-500">{heading}</h2>}
                    <BookingCard b={b} today={today} tomorrow={tomorrow} dupWith={dupes.byId.get(b.id)} guideOff={guidesOff(roster, b)} onEdit={canEditB ? () => setEditing(b) : null} />
                  </React.Fragment>
                );
              })}
            </div>
          </>
        )}

        {tab === "lists" && canManageLists && (
          <>
            <ListsManager rows={optionRows} error={optionsError} onChanged={loadOptions} />
            <QuickPackagesManager rows={quickRows} tourPackages={optionRows.filter((r) => r.category === "tourPackages").map((r) => r.value)} onChanged={loadQuick} />
          </>
        )}

        {tab === "quotes" && canQuotes && (
          <>
            <div className="mb-3 flex flex-wrap gap-2">
              {[["open", "To follow up / book"], ["Draft", "Draft"], ["Sent", "Sent"], ["Confirmed", "Confirmed"], ["all", "All"]].map(([k, label]) => (
                <button
                  key={k}
                  onClick={() => setQuoteFilter(k)}
                  className={`rounded-full px-3 py-1.5 text-sm font-medium ${quoteFilter === k ? "bg-teal-700 text-white" : "bg-white border border-slate-300 text-slate-700"}`}
                >
                  {label}
                </button>
              ))}
            </div>
            {quotesShown.length === 0 && <p className="py-10 text-center text-slate-500">No quotes here.</p>}
            <div className="grid gap-3">
              {quotesShown.map((q) => {
                const booked = bookedQuoteIds.has(q.id);
                return (
                  <div key={q.id} className="rounded-xl border border-slate-200 bg-white p-4">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="font-semibold text-slate-900">{q.title || q.id}</p>
                        <p className="text-sm text-slate-500">
                          {q.id} · PIC {q.pic || "-"} · {q.activityDate ? longDate(q.activityDate) : "date TBA"} · {(q.adults || 0) + (q.kids || 0)} pax
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${QUOTE_BADGE[q.status] || QUOTE_BADGE.Draft}`}>{q.status || "Draft"}</span>
                        {booked && <span className="rounded-full bg-teal-100 px-3 py-1 text-xs font-semibold text-teal-800">Booked</span>}
                      </div>
                    </div>
                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm text-slate-700">Price {idr(q.calculatedPrice)}</p>
                      {q.status === "Confirmed" && !booked && canAdd && (
                        <button onClick={() => setEditing(bookingFromQuote(q))} className="rounded-lg bg-teal-700 px-3 py-2 text-sm font-semibold text-white">
                          Create booking
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
            <p className="mt-4 text-xs text-slate-500">
              Quote status is changed in the cost simulator. Confirmed quotes show up here ready to turn into a booking.
            </p>
          </>
        )}
      </div>

      {editing && <BookingForm initial={editing} allBookings={bookings} suggestions={suggestions} options={options} catalog={catalog} quick={quickPackages} canPrice={canOpen(auth.profile, "accounting")} onSave={save} onClose={() => setEditing(null)} />}
    </Shell>
  );
}

function Shell({ children }) {
  return <div className="min-h-screen bg-slate-50 text-slate-900">{children}</div>;
}

// Guest names as a tidy list: groups of up to 4 show in full, bigger groups show the first 3 and a "+N more" toggle.
function GuestNames({ names }) {
  const [open, setOpen] = useState(false);
  const list = names.filter(Boolean);
  if (list.length === 0) return <p className="text-base font-semibold text-slate-900">No guest name yet</p>;
  const collapsible = list.length > 4;
  const shown = collapsible && !open ? list.slice(0, 3) : list;
  return (
    <div>
      <ol className={`text-base font-semibold text-slate-900 ${open && list.length > 8 ? "sm:columns-2 sm:gap-x-8" : ""}`}>
        {shown.map((n, i) => (
          <li key={i} className="flex gap-2 break-inside-avoid leading-snug">
            <span className="w-5 shrink-0 text-right text-sm font-normal text-slate-400">{i + 1}.</span>
            <span>{n}</span>
          </li>
        ))}
      </ol>
      {collapsible && (
        <button type="button" onClick={() => setOpen(!open)} className="mt-1 text-sm font-semibold text-teal-700">
          {open ? "Show fewer" : `+ ${list.length - 3} more guests`}
        </button>
      )}
    </div>
  );
}

function BookingCard({ b, today, tomorrow, dupWith, guideOff, onEdit }) {
  const miss = b.status === "Cancelled" ? [] : missingFields(b);
  const edge =
    b.status === "Cancelled" ? "border-l-slate-300 opacity-60" : b.activity_date === today ? "border-l-red-500" : b.activity_date === tomorrow ? "border-l-emerald-500" : "border-l-slate-200";
  const isDupe = b.status !== "Cancelled" && dupWith && dupWith.length > 0;
  return (
    <div className={`rounded-xl border border-l-8 bg-white p-4 ${isDupe ? "border-red-500 ring-2 ring-red-400 border-l-red-600" : `border-slate-200 ${edge}`}`}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-sm font-semibold text-slate-500">
            {longDate(b.activity_date)}
            {b.activity_date === today && <span className="ml-2 rounded bg-red-100 px-2 py-0.5 text-xs text-red-700">Today</span>}
            {b.activity_date === tomorrow && <span className="ml-2 rounded bg-emerald-100 px-2 py-0.5 text-xs text-emerald-700">Tomorrow</span>}
            {b.status !== "Confirmed" && <span className="ml-2 rounded bg-slate-200 px-2 py-0.5 text-xs text-slate-700">{b.status}</span>}
          </p>
          <GuestNames names={b.guest_names} />
          <p className="text-sm text-slate-600">{b.agent || "No agent"} · {b.pax} pax · {b.nationality || "nationality ?"}</p>
        </div>
        <div className="flex gap-2">
          {onEdit && <button onClick={onEdit} className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700">Edit</button>}
          <a href={`/bookings/passenger-list?id=${b.id}`} target="_blank" className="rounded-lg bg-teal-700 px-3 py-2 text-sm font-semibold text-white">
            Passenger list
          </a>
        </div>
      </div>
      <p className="mt-2 text-sm text-slate-700">{b.package || "No package"}</p>
      <p className="mt-1 text-sm text-slate-600">
        Hotel: {b.hotel || "-"} · Pick-up: {b.pickup_time || "-"} · Guide: {b.guide || "-"} · Driver: {b.driver || "-"}
      </p>
      {isDupe && (
        <p className="mt-2 rounded-lg bg-red-100 px-3 py-2 text-sm font-semibold text-red-700">
          Possible double booking: {dupWith[0].name} is also in {dupWith.map((d) => `${d.booking.agent || "no agent"} (${d.booking.pax} pax)`).join(", ")} on the same date. Please check.
        </p>
      )}
      {guideOff && guideOff.length > 0 && (
        <p className="mt-2 rounded-lg bg-amber-100 px-3 py-2 text-sm font-semibold text-amber-800">
          Guide is off that day: {guideOff.map((o) => `${o.g} (${OFF_LABEL[o.code] || o.code})`).join(", ")}. Please pick another guide.
        </p>
      )}
      {miss.length > 0 && <p className="mt-2 text-xs font-semibold text-amber-700">Missing: {miss.join(", ")}</p>}
    </div>
  );
}

// Under the Guide field: who is off and who is free on the booking's date (from the Guide schedule), so the right guide
// can be picked with one tap. Hidden for accounts that cannot read the Guide schedule.
function GuideAvailability({ date, value, bookingId, allBookings, onPick }) {
  const [loaded, setLoaded] = useState(null); // { date, roster }: only used while it is for the current date
  useEffect(() => {
    if (!date) return;
    let live = true;
    loadRoster(date, date).then((r) => { if (live) setLoaded({ date, roster: r }); });
    return () => { live = false; };
  }, [date]);
  const data = loaded?.date === date ? loaded.roster : null;
  if (!data || data.guides.length === 0) return null;

  const codeOf = (g) => data.codes[`${g}|${date}`] || "";
  const off = data.guides.filter((g) => OFF.includes(codeOf(g)));
  const free = data.guides.filter((g) => !OFF.includes(codeOf(g)));
  const busy = {}; // guide -> bookings that day (not counting this one)
  for (const o of allBookings || []) {
    if (o.id === bookingId || o.status === "Cancelled" || o.activity_date !== date) continue;
    for (const tok of splitGuideNames(o.guide)) {
      const g = matchGuideName(data.guides, tok);
      if (g) busy[g] = (busy[g] || 0) + 1;
    }
  }
  const chosen = splitGuideNames(value).map((t) => matchGuideName(data.guides, t)).filter(Boolean);
  const chosenOff = chosen.filter((g) => OFF.includes(codeOf(g)));
  const add = (g) => {
    const list = splitGuideNames(value);
    if (list.some((t) => matchGuideName(data.guides, t) === g)) return;
    onPick([...list, g].join(", "));
  };

  return (
    <div className="mt-2 text-xs">
      {chosenOff.length > 0 && (
        <p className="mb-2 rounded-lg border-2 border-red-500 bg-red-50 p-2 text-sm font-semibold text-red-800">
          {chosenOff.map((g) => `${g} (${OFF_LABEL[codeOf(g)] || codeOf(g)})`).join(", ")} is off on this date. Please pick another guide.
        </p>
      )}
      <p className="mb-1 font-semibold text-slate-500">Free on this date (tap to add):</p>
      <div className="flex flex-wrap gap-1">
        {free.length === 0 && <span className="text-slate-500">nobody</span>}
        {free.map((g) => (
          <button key={g} type="button" onClick={() => add(g)} className="rounded-full bg-emerald-100 px-2 py-1 font-semibold text-emerald-800">
            {g}{busy[g] ? ` · ${busy[g]} booking${busy[g] > 1 ? "s" : ""}` : ""}
          </button>
        ))}
      </div>
      {off.length > 0 && (
        <p className="mt-2 text-amber-800">
          <span className="font-semibold">Off: </span>{off.map((g) => `${g} (${codeOf(g)})`).join(", ")}
        </p>
      )}
    </div>
  );
}

// Dropdown with the Google Form's choices. A value that is not in the list (older bookings, new agents)
// shows as "Other" with a text box, so nothing typed before is lost.
function Choice({ label, value, onChange, options, required, placeholder }) {
  const known = options.includes(value);
  const [other, setOther] = useState(Boolean(value) && !known);
  return (
    <div>
      <label className={labelCls}>{label}</label>
      <select
        required={required && !other}
        className={inputCls}
        value={other ? "__other" : value}
        onChange={(e) => {
          if (e.target.value === "__other") {
            setOther(true);
            onChange("");
          } else {
            setOther(false);
            onChange(e.target.value);
          }
        }}
      >
        <option value="">Select…</option>
        {options.map((o) => <option key={o} value={o}>{o}</option>)}
        <option value="__other">Other (type it)…</option>
      </select>
      {other && (
        <input required={required} className={`${inputCls} mt-2`} placeholder={placeholder || "Type here"} value={value} onChange={(e) => onChange(e.target.value)} />
      )}
    </div>
  );
}

function NotIncluded({ label }) {
  return (
    <div>
      <label className={labelCls}>{label}</label>
      <p className="rounded-lg border border-dashed border-slate-300 px-3 py-2 text-sm text-slate-500">Not included in this booking</p>
    </div>
  );
}

function BookingForm({ initial, allBookings, suggestions, options, catalog, quick, canPrice, onSave, onClose }) {
  const [b, setB] = useState({
    ...initial,
    guest_names: initial.guest_names?.length ? initial.guest_names : [""],
    boat_vendor: initial.boat_vendor || [],
    inclusions: initial.inclusions || [],
    // The old "No fast boat" flag is the "boat" entry now.
    not_included: [...new Set([...(initial.not_included || []), ...(initial.no_fastboat ? ["boat"] : [])])],
    no_fastboat: false,
  });
  const standardIncl = options.inclusions;
  const [customIncl, setCustomIncl] = useState((initial.inclusions || []).filter((x) => !standardIncl.includes(x)).join("\n"));
  const [saving, setSaving] = useState(false);
  const set = (patch) => setB((prev) => ({ ...prev, ...patch }));

  // Special price for this booking (total in Rp, accounting only). Empty = use the quote or the agent's contract rate.
  const [price, setPrice] = useState("");
  const [priceLoaded, setPriceLoaded] = useState(null); // null = not loaded / none, number = saved price
  const [priceTouched, setPriceTouched] = useState(false);
  useEffect(() => {
    if (!canPrice || !initial.id) return;
    let live = true;
    supabase.from("booking_finance").select("sale_price").eq("booking_id", initial.id).maybeSingle().then(({ data }) => {
      if (!live || !data) return;
      setPriceLoaded(Number(data.sale_price));
      setPrice((p) => (p === "" ? String(Math.round(Number(data.sale_price))) : p));
    });
    return () => { live = false; };
  }, [canPrice, initial.id]);

  // Warn while typing if one of these guests is already booked on this date.
  const clashes = useMemo(() => {
    if (b.status === "Cancelled") return [];
    const mine = new Map(b.guest_names.map((n) => [nameKey(n), n.trim()]).filter(([k]) => k));
    if (!mine.size) return [];
    const out = [];
    for (const o of allBookings || []) {
      if (o.id === initial.id || o.status === "Cancelled" || o.activity_date !== b.activity_date) continue;
      for (const n of o.guest_names || []) {
        const k = nameKey(n);
        if (k && mine.has(k)) out.push(`${mine.get(k)} is already in a booking from ${o.agent || "no agent"} (${o.pax} pax) on this date`);
      }
    }
    return [...new Set(out)];
  }, [b.guest_names, b.activity_date, b.status, allBookings, initial.id]);

  const setGuest = (i, v) => set({ guest_names: b.guest_names.map((n, idx) => (idx === i ? v : n)) });

  // Tour package: the dropdown fills the wording; "Exotic 4 Places" also fills the standard inclusion lines.
  const exoticText = PACKAGE_TEMPLATES.Exotic.package;
  const packageSelect = options.tourPackages.includes(b.package) ? b.package : b.package === exoticText ? "Exotic 4 Places" : b.package ? "__other" : "";
  const pickPackage = (v) => {
    if (v === "__other") return;
    const tpl = PACKAGE_TEMPLATES[TEMPLATE_FOR_PACKAGE[v]];
    if (tpl) {
      const lines = fillInclusions(tpl.inclusions, b.restaurant);
      setCustomIncl(lines.filter((x) => !standardIncl.includes(x)).join("\n"));
      set({ package: tpl.package, inclusions: lines });
    } else {
      set({ package: v });
    }
  };

  const setInclusions = (checked, customText) =>
    set({ inclusions: [...standardIncl.filter((x) => checked.includes(x)), ...customText.split("\n")] });
  const toggleIncl = (name) => {
    const checked = standardIncl.filter((x) => b.inclusions.includes(x));
    setInclusions(checked.includes(name) ? checked.filter((x) => x !== name) : [...checked, name], customIncl);
  };

  // Boat vendor: ticking a "07.30-16.30 SANJAYA" style option fills the two boat times below (still editable).
  const toggleBoat = (name) => {
    const next = b.boat_vendor.includes(name) ? b.boat_vendor.filter((x) => x !== name) : [...b.boat_vendor, name];
    const patch = { boat_vendor: next };
    const times = boatTimesFromVendor(next.find((x) => boatTimesFromVendor(x)));
    if (times) Object.assign(patch, { boat_sanur: times.sanur, boat_panida: times.panida });
    set(patch);
  };

  // Parts the booking does not include (snorkeling, lunch, fast boat, ...): no cost line, no field, no inclusion line.
  const off = (key) => b.not_included.includes(key);
  const togglePart = (key, include) => {
    const next = include ? b.not_included.filter((k) => k !== key) : [...new Set([...b.not_included, key])];
    const patch = { not_included: next };
    if (!include) {
      const lines = dropInclusions(b.inclusions, [key]);
      setCustomIncl(lines.filter((x) => !standardIncl.includes(x)).join("\n"));
      Object.assign(patch, { inclusions: lines }, clearedFields([key]));
    }
    set(patch);
  };

  // Quick package: fills the tour package, the inclusion lines and which parts are not included.
  const applyQuick = (q) => {
    const notInc = q.not_included || [];
    const lines = dropInclusions(fillInclusions(q.inclusions || [], b.restaurant), notInc);
    setCustomIncl(lines.filter((x) => !standardIncl.includes(x)).join("\n"));
    set({ package: q.wording || q.tour_package || b.package, inclusions: lines, not_included: notInc, ...clearedFields(notInc) });
  };

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    let p;
    if (canPrice && priceTouched) {
      const clean = String(price).replace(/[^\d]/g, "");
      p = clean === "" ? null : Number(clean);
      if (p === null && priceLoaded === null) p = undefined; // nothing saved and nothing typed
    }
    await onSave(b, p);
    setSaving(false);
  };

  const dl = (id, list) => (
    <datalist id={id}>{list.map((v) => <option key={v} value={v} />)}</datalist>
  );

  const agentOptions = options.agents;
  const checkbox = "flex items-start gap-2 text-sm text-slate-800";

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/50 p-0 sm:p-6">
      <form onSubmit={submit} className="mx-auto w-full max-w-2xl rounded-none bg-white p-4 sm:rounded-2xl sm:p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900">{b.id ? "Edit booking" : "Input booking"}{b.quote_id ? ` · from ${b.quote_id}` : ""}</h2>
          <button type="button" onClick={onClose} className="rounded-lg px-3 py-1 text-slate-500">Close</button>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Choice label="Name of agent *" required value={b.agent} onChange={(v) => set({ agent: v })} options={agentOptions} placeholder="Agent name" />
          <div>
            <label className={labelCls}>PIC agent</label>
            <input className={inputCls} value={b.pic_agent} onChange={(e) => set({ pic_agent: e.target.value })} />
          </div>

          <div>
            <label className={labelCls}>Day of activity *</label>
            <input type="date" required className={inputCls} value={b.activity_date} onChange={(e) => set({ activity_date: e.target.value })} />
          </div>
          <div>
            <label className={labelCls}>Status</label>
            <select className={inputCls} value={b.status} onChange={(e) => set({ status: e.target.value })}>
              <option>Confirmed</option>
              <option>Done</option>
              <option>Cancelled</option>
            </select>
          </div>

          <div className="sm:col-span-2">
            <label className={labelCls}>Guest name * (include Mr./Ms., one guest per line)</label>
            {b.guest_names.map((n, i) => (
              <div key={i} className="mb-2 flex gap-2">
                <input required={i === 0} className={inputCls} placeholder="Mr. Noskov Aleksei" value={n} onChange={(e) => setGuest(i, e.target.value)} />
                {b.guest_names.length > 1 && (
                  <button type="button" className="rounded-lg border border-slate-300 px-3 text-slate-600" onClick={() => set({ guest_names: b.guest_names.filter((_, idx) => idx !== i) })}>
                    ×
                  </button>
                )}
              </div>
            ))}
            <button type="button" className="text-sm font-semibold text-teal-700" onClick={() => set({ guest_names: [...b.guest_names, ""] })}>
              + Add guest
            </button>
            {clashes.length > 0 && (
              <div className="mt-2 rounded-lg border-2 border-red-500 bg-red-50 p-3 text-sm font-semibold text-red-800">
                Possible double booking
                <ul className="mt-1 list-disc pl-5 font-normal">{clashes.map((c, i) => <li key={i}>{c}</li>)}</ul>
              </div>
            )}
          </div>

          <Choice label="Nationality *" required value={b.nationality} onChange={(v) => set({ nationality: v })} options={options.nationalities} placeholder="e.g. GERMANY" />
          <div>
            <label className={labelCls}>Total pax *</label>
            <input type="number" min="1" required className={inputCls} value={b.pax} onChange={(e) => set({ pax: e.target.value })} />
          </div>

          {quick.length > 0 && (
            <div className="sm:col-span-2 rounded-xl border border-teal-200 bg-teal-50 p-3">
              <p className="mb-2 text-xs font-bold uppercase tracking-wide text-teal-800">Quick package (fills the package, the inclusions and what is not included)</p>
              <div className="flex flex-wrap gap-2">
                {quick.map((q) => (
                  <button key={q.id} type="button" onClick={() => applyQuick(q)} className="rounded-lg bg-teal-700 px-3 py-1.5 text-sm font-semibold text-white">
                    + {q.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="sm:col-span-2">
            <label className={labelCls}>Tour package *</label>
            <select required className={inputCls} value={packageSelect} onChange={(e) => pickPackage(e.target.value)}>
              <option value="">Select…</option>
              {options.tourPackages.map((o) => <option key={o} value={o}>{o}</option>)}
              {packageSelect === "__other" && <option value="__other">Other / custom wording</option>}
            </select>
            <p className="mb-1 mt-2 text-xs text-slate-500">Wording printed on the passenger list (edit if needed):</p>
            <textarea rows={2} className={inputCls} value={b.package} onChange={(e) => set({ package: e.target.value })} />
          </div>

          <div className="sm:col-span-2 rounded-xl border border-slate-200 p-3">
            <p className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500">Included in this booking (untick what this booking does not have)</p>
            <div className="grid gap-1 sm:grid-cols-2">
              {PARTS.map((p) => (
                <label key={p.key} className={checkbox}>
                  <input type="checkbox" className="mt-1" checked={!off(p.key)} onChange={(e) => togglePart(p.key, e.target.checked)} />
                  <span>{p.label}</span>
                </label>
              ))}
            </div>
            <p className="mt-2 text-xs text-slate-500">An unticked part has no cost in Accounting and its fields below are hidden.</p>
          </div>

          <div className="sm:col-span-2">
            <label className={labelCls}>Special request</label>
            <textarea rows={2} className={inputCls} placeholder="Pick up at 06.00AM from Grand Hyatt Hotel" value={b.special_request} onChange={(e) => set({ special_request: e.target.value })} />
          </div>

          {off("boat") ? (
            <NotIncluded label="Fast boat" />
          ) : (
            <>
              <div className="sm:col-span-2">
                <label className={labelCls}>Boat vendor (fast boat)</label>
                <div className="grid gap-1 sm:grid-cols-2">
                  {options.boatVendors.map((o) => (
                    <label key={o} className={checkbox}>
                      <input type="checkbox" className="mt-1" checked={b.boat_vendor.includes(o)} onChange={() => toggleBoat(o)} />
                      <span>{o}</span>
                    </label>
                  ))}
                </div>
              </div>
              <div>
                <label className={labelCls}>Boat departure Sanur</label>
                <input className={inputCls} placeholder="07.30 hrs Sanjaya Fast Boat" value={b.boat_sanur} onChange={(e) => set({ boat_sanur: e.target.value })} />
              </div>
              <div>
                <label className={labelCls}>Boat departure Panida</label>
                <input className={inputCls} placeholder="16.30 hrs Sanjaya Fast Boat" value={b.boat_panida} onChange={(e) => set({ boat_panida: e.target.value })} />
              </div>
            </>
          )}

          {off("transfer") ? (
            <NotIncluded label="Hotel transfer in Bali" />
          ) : (
            <div>
              <label className={labelCls}>Transport vendor / Driver Bali</label>
              <input list="dl-driver" className={inputCls} value={b.driver} onChange={(e) => set({ driver: e.target.value })} />
              {dl("dl-driver", [...new Set([...options.transportVendors, ...suggestions.driver])])}
            </div>
          )}
          {off("car") ? (
            <NotIncluded label="Car in Nusa Penida" />
          ) : (
            <div>
              <label className={labelCls}>Car unit</label>
              <input className={inputCls} value={b.car_unit} onChange={(e) => set({ car_unit: e.target.value })} />
            </div>
          )}

          <div className="sm:col-span-2">
            <label className={labelCls}>Inclusion</label>
            <div className="grid gap-1 sm:grid-cols-2">
              {standardIncl.map((o) => (
                <label key={o} className={checkbox}>
                  <input type="checkbox" className="mt-1" checked={b.inclusions.includes(o)} onChange={() => toggleIncl(o)} />
                  <span>{o}</span>
                </label>
              ))}
            </div>
            <p className="mb-1 mt-3 text-xs text-slate-500">Other inclusion lines (one per line; lines with “ABS” print in red):</p>
            <textarea
              rows={4}
              className={inputCls}
              value={customIncl}
              onChange={(e) => {
                setCustomIncl(e.target.value);
                setInclusions(standardIncl.filter((x) => b.inclusions.includes(x)), e.target.value);
              }}
            />
          </div>

          {off("snorkeling") ? (
            <NotIncluded label="Snorkeling" />
          ) : (
            <Choice label="Snorkeling vendor" value={b.snorkeling_vendor} onChange={(v) => set({ snorkeling_vendor: v })} options={options.snorkelingVendors} />
          )}
          <div>
            <label className={labelCls}>Hotel Bali</label>
            <input className={inputCls} value={b.hotel} onChange={(e) => set({ hotel: e.target.value })} />
          </div>

          {off("lunch") ? (
            <NotIncluded label="Lunch" />
          ) : (
            <>
          <Choice
            label="Lunch vendor"
            value={b.restaurant}
            onChange={(v) => set({ restaurant: v, lunch_menu: lunchMenusFor(v, catalog).includes(b.lunch_menu) ? b.lunch_menu : "" })}
            options={options.lunchVendors}
            placeholder="e.g. ORCA BC (Booked by ABS)"
          />
          {lunchMenusFor(b.restaurant, catalog).length > 0 && (
            <div>
              <label className={labelCls}>Lunch menu (price)</label>
              <select className={inputCls} value={b.lunch_menu || ""} onChange={(e) => set({ lunch_menu: e.target.value })}>
                <option value="">Not chosen (the cheapest/first menu is assumed)</option>
                {lunchMenusFor(b.restaurant, catalog).map((m) => <option key={m} value={m}>{m}</option>)}
              </select>
            </div>
          )}
            </>
          )}

          {canPrice && (
            <div className="sm:col-span-2">
              <label className={labelCls}>Special price for this booking (total, Rp)</label>
              <input
                inputMode="numeric"
                className={inputCls}
                placeholder="Leave empty to use the quote or the agent's contract rate"
                value={price}
                onChange={(e) => { setPrice(e.target.value); setPriceTouched(true); }}
              />
              <p className="mt-1 text-xs text-slate-500">The total the guests pay for the whole booking, not per pax. It replaces the contract rate for this booking only.</p>
            </div>
          )}

          <div className="sm:col-span-2 mt-2 border-t border-slate-200 pt-3 text-xs font-semibold uppercase tracking-wide text-slate-400">
            Also printed on the passenger list
          </div>
          <div>
            <label className={labelCls}>Pick-up time</label>
            <input className={inputCls} placeholder="06.00" value={b.pickup_time} onChange={(e) => set({ pickup_time: e.target.value })} />
          </div>
          {off("guide") ? (
            <NotIncluded label="Guide" />
          ) : (
            <div>
              <label className={labelCls}>Guide</label>
              <input list="dl-guide" className={inputCls} value={b.guide} onChange={(e) => set({ guide: e.target.value })} />
              {dl("dl-guide", suggestions.guide)}
              <GuideAvailability date={b.activity_date} value={b.guide} bookingId={initial.id} allBookings={allBookings} onPick={(v) => set({ guide: v })} />
            </div>
          )}
        </div>

        <div className="mt-6 flex justify-end gap-2">
          <button type="button" onClick={onClose} className="rounded-lg border border-slate-300 px-4 py-2 font-semibold text-slate-700">Cancel</button>
          <button disabled={saving} className="rounded-lg bg-teal-700 px-5 py-2 font-semibold text-white disabled:opacity-60">
            {saving ? "Saving…" : "Save booking"}
          </button>
        </div>
      </form>
    </div>
  );
}

const LIST_LABELS = {
  agents: "Agents",
  nationalities: "Nationalities",
  tourPackages: "Tour packages",
  boatVendors: "Boat vendors",
  transportVendors: "Transport vendors",
  inclusions: "Inclusions",
  snorkelingVendors: "Snorkeling vendors",
  lunchVendors: "Lunch vendors",
};

// Add, rename and delete the dropdown choices used by the booking form.
// Changing a list never changes existing bookings (they keep the text they were saved with).
// How to write the names in each list so the cost (Accounting, Dashboard) and the contract rates can find them.
const LIST_HELP = {
  agents: {
    rule: "Write the agent exactly as in Contract rates (capital letters do not matter, spelling does). A different spelling means that agent gets no contract-rate price.",
    example: "PEGASUS · Bhara Bali Tour · JIVAN TOUR · JTB Indonesia",
  },
  tourPackages: {
    rule: "Use the same package names as in Contract rates. The island car is found from the words West Tour / Exotic, East Tour or Combination. Snorkeling needs the word Snorkeling, and the number of places (for example 4 Places) sets the snorkeling price.",
    example: "West Tour · East Tour · Combination · Exotic 4 Places · Snorkeling Only 3 Places",
  },
  boatVendors: {
    rule: `Going time, a dash, return time, then the vendor in capitals: H.MM-H.MM VENDOR. The vendor must be one the cost knows (${KNOWN_BOAT_VENDORS.join(", ")}). The two times fill the Sanur and Panida boat times by themselves. For a one-way trip type only one time. The Cost simulator catalog needs a "<Vendor> Return Ticket" (or One Way Ticket) to give a price.`,
    example: "7.30-16.30 SANJAYA · 9.00-16.30 ARJUNA · 10.30 ARJUNA (PENIDA - BALI)",
  },
  transportVendors: {
    rule: "Free text (the driver or transport company). It is printed on the passenger list. A booking with Own transport gets no Bali transfer cost.",
    example: "Pasek · Kadek · Wayan Lugage",
  },
  inclusions: {
    rule: "These are the tick boxes of the Inclusion field. Only the lines marked \"priced\" create a cost (guide, retribution, snack box, coconut, welcome drink, hotel transfer, snorkeling). Other lines are only printed on the passenger list.",
    example: "Private Guide · Retribution Island · Snack Box + Mineral Water · Whole Coconut · Driver Bali",
  },
  snorkelingVendors: {
    rule: `The name must contain ${KNOWN_SNORKEL_VENDORS.join(", ")} to be priced (the catalog item is "<Vendor> <N> Place", for example "Ocean 4 Place"). Another name is priced as Ocean and shown as a guess.`,
    example: "Ocean Rider Snorkeling · Elite Snorkeling · Wonderland Snorkeling",
  },
  lunchVendors: {
    rule: `The name must contain one of: ${KNOWN_LUNCH_VENDORS.join(", ")}. Text in brackets is ignored, so you can add "(Booked by ABS)". Menus and prices come from the Restaurant list of the Cost simulator catalog.`,
    example: "TA Restaurant · Arjuna Beach Club · AMOK SUNSET · ORCA BC (Booked by ABS)",
  },
};

// true = the cost can price this name, false = it cannot, null = nothing to check for this list.
function listCheck(cat, value) {
  if (cat === "boatVendors") return Boolean(boatVendorOf(value));
  if (cat === "snorkelingVendors") return Boolean(snorkelVendorOf(value));
  if (cat === "lunchVendors") return lunchVendorKnown(value);
  if (cat === "inclusions") return inclusionKnown(value) ? true : null;
  return null;
}

function ListsManager({ rows, error, onChanged }) {
  const [cat, setCat] = useState("agents");
  const [newValue, setNewValue] = useState("");
  const [msg, setMsg] = useState("");
  const items = rows.filter((r) => r.category === cat);

  const run = async (promise) => {
    const { error: err } = await promise;
    setMsg(err ? `Could not save: ${err.message}` : "");
    await onChanged();
  };

  const add = async (e) => {
    e.preventDefault();
    const value = newValue.trim();
    if (!value) return;
    if (items.some((r) => r.value.toLowerCase() === value.toLowerCase())) return setMsg(`"${value}" is already in the list.`);
    const order = items.reduce((m, r) => Math.max(m, r.sort_order || 0), 0) + 1;
    setNewValue("");
    await run(supabase.from("booking_options").insert({ category: cat, value, sort_order: order }));
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <p className="mb-3 text-sm text-slate-600">
        These are the dropdown choices in the booking form. Changing a list does not change bookings that are already saved.
      </p>
      {error && (
        <div className="mb-3 rounded-lg bg-red-50 p-3 text-sm text-red-800">
          Could not load the lists: {error}. Has supabase/booking-options.sql been run?
        </div>
      )}
      {msg && <div className="mb-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">{msg}</div>}

      <div className="mb-4 flex flex-wrap gap-2">
        {Object.entries(LIST_LABELS).map(([k, label]) => (
          <button
            key={k}
            onClick={() => { setCat(k); setMsg(""); }}
            className={`rounded-full px-3 py-1.5 text-sm font-medium ${cat === k ? "bg-teal-700 text-white" : "bg-white border border-slate-300 text-slate-700"}`}
          >
            {label} ({rows.filter((r) => r.category === k).length})
          </button>
        ))}
      </div>

      {LIST_HELP[cat] && (
        <div className="mb-3 rounded-lg border border-teal-200 bg-teal-50 p-3 text-sm text-slate-800">
          <p className="font-semibold text-teal-800">How to write the names in this list</p>
          <p className="mt-1">{LIST_HELP[cat].rule}</p>
          <p className="mt-1 text-xs text-slate-600">Examples: {LIST_HELP[cat].example}</p>
        </div>
      )}

      <form onSubmit={add} className="mb-3 flex gap-2">
        <input className={inputCls} placeholder={`Add to ${LIST_LABELS[cat]}…`} value={newValue} onChange={(e) => setNewValue(e.target.value)} />
        <button className="rounded-lg bg-teal-700 px-4 py-2 font-semibold text-white">Add</button>
      </form>

      <ul className="grid gap-2">
        {items.map((r) => (
          <li key={r.id} className="flex gap-2">
            <input
              className={inputCls}
              defaultValue={r.value}
              onBlur={(e) => {
                const v = e.target.value.trim();
                if (v && v !== r.value) run(supabase.from("booking_options").update({ value: v }).eq("id", r.id));
                else e.target.value = r.value;
              }}
            />
            {(() => {
              const ok = listCheck(cat, r.value);
              if (ok === null) return null;
              return ok
                ? <span className="self-center whitespace-nowrap rounded bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-800" title="The cost knows this name">priced</span>
                : <span className="self-center whitespace-nowrap rounded bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800" title="The cost does not know this name, so it cannot be priced. See the rule above.">not priced</span>;
            })()}
            <button
              type="button"
              className="rounded-lg border border-slate-300 px-3 text-slate-600"
              title="Remove from the list"
              onClick={() => run(supabase.from("booking_options").delete().eq("id", r.id))}
            >
              ×
            </button>
          </li>
        ))}
        {items.length === 0 && <li className="text-sm text-slate-500">Nothing here yet.</li>}
      </ul>
    </div>
  );
}

// Quick packages: one click in the booking form fills the tour package, the inclusion lines and the parts not included.
function QuickPackagesManager({ rows, tourPackages, onChanged }) {
  const [editing, setEditing] = useState(null); // a package row, or { id: null, ... } for a new one
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  if (rows === null) {
    return (
      <div className="mt-4 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
        Quick packages cannot be saved yet: run supabase/booking-quick-packages.sql once in the Supabase SQL editor. Until then the booking form uses the four built-in packages.
      </div>
    );
  }

  const blank = { id: null, label: "", tour_package: "", wording: "", inclusions: [], not_included: [], sort_order: rows.reduce((m, r) => Math.max(m, r.sort_order || 0), 0) + 1 };
  const choices = tourPackages.length ? tourPackages : FORM_OPTIONS.tourPackages;

  const save = async (e) => {
    e.preventDefault();
    const q = editing;
    if (!q.label.trim()) return setMsg("Give the package a name.");
    setBusy(true);
    const row = {
      label: q.label.trim(), tour_package: q.tour_package, wording: q.wording.trim(),
      inclusions: q.inclusions.map((x) => x.trim()).filter(Boolean), not_included: q.not_included, sort_order: q.sort_order,
      updated_at: new Date().toISOString(),
    };
    const res = q.id ? await supabase.from("booking_quick_packages").update(row).eq("id", q.id) : await supabase.from("booking_quick_packages").insert(row);
    setBusy(false);
    if (res.error) return setMsg(`Could not save: ${res.error.message}`);
    setMsg("");
    setEditing(null);
    onChanged();
  };

  const remove = async (q) => {
    if (!window.confirm(`Delete the quick package "${q.label}"? Bookings already saved are not changed.`)) return;
    const res = await supabase.from("booking_quick_packages").delete().eq("id", q.id);
    if (res.error) setMsg(`Could not delete: ${res.error.message}`);
    onChanged();
  };

  return (
    <div className="mt-4 rounded-xl border border-slate-200 bg-white p-4">
      <h2 className="mb-1 text-sm font-bold uppercase tracking-wide text-slate-500">Quick packages</h2>
      <p className="mb-3 text-sm text-slate-600">
        Buttons at the top of the booking form, like the Quick Package Shortcuts in the Cost simulator. One click fills the tour package and its inclusion lines,
        and unticks the parts this package does not have (for example no snorkeling or no lunch), so they carry no cost.
      </p>
      {msg && <div className="mb-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">{msg}</div>}

      {!editing && (
        <>
          <ul className="mb-3 divide-y divide-slate-100 text-sm text-slate-800">
            {rows.map((q) => (
              <li key={q.id} className="flex flex-wrap items-center gap-3 py-2">
                <span className="min-w-0 flex-1">
                  <span className="font-semibold">{q.label}</span>
                  <span className="block text-xs text-slate-500">
                    {q.tour_package || "no tour package"} · not included: {q.not_included.length ? q.not_included.map((k) => PARTS.find((p) => p.key === k)?.label || k).join(", ") : "nothing (everything included)"}
                  </span>
                </span>
                <button type="button" onClick={() => { setMsg(""); setEditing({ ...q }); }} className="text-xs font-semibold text-teal-700 hover:underline">Edit</button>
                <button type="button" onClick={() => remove(q)} className="text-xs font-semibold text-red-700 hover:underline">Delete</button>
              </li>
            ))}
            {rows.length === 0 && <li className="py-2 text-slate-500">No quick package yet.</li>}
          </ul>
          <button type="button" onClick={() => { setMsg(""); setEditing(blank); }} className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white">+ New quick package</button>
        </>
      )}

      {editing && (
        <form onSubmit={save} className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className={labelCls}>Name on the button *</label>
            <input className={inputCls} value={editing.label} onChange={(e) => setEditing({ ...editing, label: e.target.value })} placeholder="West Tour without lunch" />
          </div>
          <div>
            <label className={labelCls}>Tour package</label>
            <select className={inputCls} value={editing.tour_package} onChange={(e) => setEditing({ ...editing, tour_package: e.target.value })}>
              <option value="">Select…</option>
              {[...new Set([...choices, editing.tour_package].filter(Boolean))].map((o) => <option key={o} value={o}>{o}</option>)}
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className={labelCls}>Wording printed on the passenger list (optional)</label>
            <textarea rows={2} className={inputCls} value={editing.wording} onChange={(e) => setEditing({ ...editing, wording: e.target.value })} placeholder="Empty = the tour package name is printed" />
          </div>
          <div className="sm:col-span-2">
            <label className={labelCls}>Inclusion lines (one per line, {"{restaurant}"} becomes the lunch vendor)</label>
            <textarea rows={5} className={inputCls} value={editing.inclusions.join("\n")} onChange={(e) => setEditing({ ...editing, inclusions: e.target.value.split("\n") })} />
          </div>
          <div className="sm:col-span-2">
            <p className="mb-1 text-xs font-bold uppercase tracking-wide text-slate-500">Included (untick what this package does not have)</p>
            <div className="grid gap-1 sm:grid-cols-2">
              {PARTS.map((p) => (
                <label key={p.key} className="flex items-start gap-2 text-sm text-slate-800">
                  <input
                    type="checkbox"
                    className="mt-1"
                    checked={!editing.not_included.includes(p.key)}
                    onChange={(e) => setEditing({ ...editing, not_included: e.target.checked ? editing.not_included.filter((k) => k !== p.key) : [...editing.not_included, p.key] })}
                  />
                  <span>{p.label}</span>
                </label>
              ))}
            </div>
          </div>
          <div className="flex gap-2 sm:col-span-2">
            <button disabled={busy} className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">{busy ? "Saving…" : "Save package"}</button>
            <button type="button" onClick={() => { setEditing(null); setMsg(""); }} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700">Cancel</button>
          </div>
        </form>
      )}
    </div>
  );
}
