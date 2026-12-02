"use client";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { supabase, supabaseConfigured } from "../../lib/supabase";
import { baliDate, longDate } from "../lib";
import ThemeToggle from "../ThemeToggle";
import AppMenu from "../AppMenu";
import { costBooking, guessArea, hotelSegments, idr, transferAreas } from "../costing";
import { canOpen } from "../sections";
import { guideFor } from "../accountingGuide";
import { financeMaps, salePriceFor, contractCheck } from "../finance";
import { amountInWords, invoiceTotal, numberSuffix, printInvoice, rowsFromBookings } from "../invoice";
import { createInvoiceSheet, googleConfigured } from "../googleSheet";

// Accounting view: every booking with its cost, worked out from the cost simulator catalog.
// Open to the roles in ACCOUNTING_ROLES only.

const inputCls =
  "rounded-lg border border-slate-300 bg-white px-3 py-2 text-base text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20";

const STATUS_BADGE = {
  ok: null,
  guess: "bg-amber-100 text-amber-800",
  missing: "bg-red-100 text-red-800",
};

function csvCell(v) {
  const s = String(v ?? "");
  return /[",\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
}

export default function AccountingPage() {
  const [auth, setAuth] = useState(() => ({ state: supabaseConfigured ? "loading" : "noconfig", profile: null }));
  const [bookings, setBookings] = useState([]);
  const [catalog, setCatalog] = useState(null);
  const [areaRows, setAreaRows] = useState([]);
  const [financeRows, setFinanceRows] = useState([]);
  const [quotes, setQuotes] = useState([]);
  const [overrideRows, setOverrideRows] = useState([]); // manual cost lines (booking_cost_overrides)
  const [rates, setRates] = useState([]);
  const [error, setError] = useState("");
  const [month, setMonth] = useState(baliDate(0).slice(0, 7));
  const [search, setSearch] = useState("");
  const [showCancelled, setShowCancelled] = useState(false);
  const [open, setOpen] = useState({});
  const [showAreas, setShowAreas] = useState(false);
  const [perPax, setPerPax] = useState({}); // booking id -> true when its sale price is typed per pax
  const [picked, setPicked] = useState({}); // booking id -> true, for the invoice
  const [invoice, setInvoice] = useState(null); // open invoice dialog

  const load = useCallback(async () => {
    const all = [];
    for (let from = 0; ; from += 1000) {
      const page = await supabase
        .from("bookings")
        .select("*")
        .order("activity_date", { ascending: true })
        .order("created_at", { ascending: true })
        .range(from, from + 999);
      if (page.error) return setError(`Could not load bookings: ${page.error.message}`);
      all.push(...page.data);
      if (page.data.length < 1000) break;
    }
    setBookings(all);

    const cat = await supabase.from("app_state").select("value").eq("key", "catalog").maybeSingle();
    if (cat.error) setError(`Could not load the cost catalog: ${cat.error.message}`);
    else if (!cat.data?.value) setError("The cost catalog has not been saved yet. Open the Cost simulator > Catalog and save it once.");
    else setCatalog(cat.data.value);

    const fin = await supabase.from("booking_finance").select("*");
    if (fin.error) setError((e) => e || `Could not load sale prices: ${fin.error.message}. Has supabase/booking-dashboard.sql been run?`);
    else setFinanceRows(fin.data || []);
    const qs = await supabase.from("quotes").select("data").order("updated_at", { ascending: false }).limit(1000);
    if (!qs.error) setQuotes((qs.data || []).map((r) => r.data));
    const cr = await supabase.from("contract_rates").select("*");
    if (!cr.error) setRates(cr.data || []); // no table yet (booking-rates.sql not run): no CR prices or checks

    const ov = await supabase.from("booking_cost_overrides").select("*");
    if (!ov.error) setOverrideRows(ov.data || []); // no table yet (booking-cost-overrides.sql not run): no manual costs

    const areas = await supabase.from("booking_hotel_areas").select("*");
    if (areas.error) setError((e) => e || `Could not load hotel areas: ${areas.error.message}. Has supabase/booking-accounting.sql been run?`);
    else setAreaRows(areas.data || []);
  }, []);

  useEffect(() => {
    if (!supabaseConfigured) return;
    (async () => {
      const { data } = await supabase.auth.getSession();
      const uid = data?.session?.user?.id;
      if (!uid) return setAuth({ state: "loggedout", profile: null });
      const { data: p } = await supabase.from("profiles").select("*").eq("id", uid).maybeSingle();
      if (!p || p.status !== "Approved") return setAuth({ state: "loggedout", profile: null });
      if (!canOpen(p, "accounting")) return setAuth({ state: "denied", profile: p });
      setAuth({ state: "ok", profile: p });
      load();
    })();
  }, [load]);

  const fin = useMemo(() => financeMaps(bookings, financeRows, quotes, rates), [bookings, financeRows, quotes, rates]);

  const saveSale = async (b, text) => {
    const clean0 = String(text).replace(/[^\d.]/g, "");
    // Typed per pax: store the whole sale (price x pax); the table always keeps the total.
    const clean = clean0 !== "" && perPax[b.id] ? String(Math.round(Number(clean0) * (Number(b.pax) || 1))) : clean0;
    const res = clean === ""
      ? await supabase.from("booking_finance").delete().eq("booking_id", b.id)
      : await supabase.from("booking_finance").upsert({ booking_id: b.id, sale_price: Number(clean), updated_at: new Date().toISOString() });
    if (res.error) setError(`Could not save the sale price: ${res.error.message}`);
    else setError("");
    const fresh = await supabase.from("booking_finance").select("*");
    if (!fresh.error) setFinanceRows(fresh.data || []);
  };

  const overrideMap = useMemo(() => {
    const m = {};
    for (const r of overrideRows) (m[r.booking_id] ||= {})[r.category] = Number(r.amount);
    return m;
  }, [overrideRows]);

  // Manual cost for a cost line (private snorkeling): empty text = back to the catalog price.
  const saveOverride = async (b, category, text) => {
    const clean = String(text).replace(/[^\d.]/g, "");
    const res = clean === ""
      ? await supabase.from("booking_cost_overrides").delete().eq("booking_id", b.id).eq("category", category)
      : await supabase.from("booking_cost_overrides").upsert({ booking_id: b.id, category, amount: Number(clean), updated_at: new Date().toISOString() });
    if (res.error) setError(`Could not save the manual price: ${res.error.message}. Has supabase/booking-cost-overrides.sql been run?`);
    else setError("");
    const fresh = await supabase.from("booking_cost_overrides").select("*");
    if (!fresh.error) setOverrideRows(fresh.data || []);
  };

  const areaMap = useMemo(() => Object.fromEntries(areaRows.map((r) => [r.hotel_key, r.area])), [areaRows]);
  const areas = useMemo(() => (catalog ? transferAreas(catalog) : []), [catalog]);

  const months = useMemo(() => {
    const set = new Set(bookings.map((b) => b.activity_date.slice(0, 7)));
    set.add(baliDate(0).slice(0, 7));
    return [...set].sort();
  }, [bookings]);

  const rows = useMemo(() => {
    if (!catalog) return [];
    const s = search.trim().toLowerCase();
    return bookings
      .filter((b) => month === "all" || b.activity_date.startsWith(month))
      .filter((b) => showCancelled || b.status !== "Cancelled")
      .filter((b) => !s || [b.guest_names.join(" "), b.agent, b.package, b.hotel].join(" ").toLowerCase().includes(s))
      .map((b) => {
        const cost = costBooking(b, catalog, areaMap, overrideMap[b.id] || {});
        const sale = salePriceFor(b, fin);
        // Compare a price entered by hand (or taken from a quote) with the agent's contract rate.
        const crc = sale.source === "entered" || sale.source === "quote" ? contractCheck(b, sale.price, rates) : null;
        const profit = sale.price === null ? null : sale.price - cost.total;
        const row = { b, cost, sale, crc, profit };
        return { ...row, guide: guideFor(row) };
      });
  }, [bookings, catalog, areaMap, overrideMap, fin, rates, month, search, showCancelled]);

  const summary = useMemo(() => {
    const active = rows.filter((r) => r.b.status !== "Cancelled");
    return {
      count: active.length,
      pax: active.reduce((s, r) => s + (Number(r.b.pax) || 0), 0),
      total: active.reduce((s, r) => s + r.cost.total, 0),
      sales: active.reduce((s, r) => s + (r.sale.price ?? 0), 0),
      profit: active.filter((r) => r.profit !== null).reduce((s, r) => s + r.profit, 0),
      noPrice: active.filter((r) => r.sale.price === null).length,
      missing: active.reduce((s, r) => s + r.cost.missing, 0),
      bookingsWithIssues: active.filter((r) => r.cost.issues > 0).length,
    };
  }, [rows]);

  // Hotels in the bookings on screen, with the area in use (confirmed, guessed or none).
  const hotels = useMemo(() => {
    const seen = new Map();
    for (const { b } of rows) {
      for (const seg of hotelSegments(b.hotel, b.pax)) {
        if (!seen.has(seg.key)) seen.set(seg.key, { key: seg.key, name: seg.name, count: 0 });
        seen.get(seg.key).count += 1;
      }
    }
    return [...seen.values()]
      .map((h) => ({ ...h, saved: areaMap[h.key] || "", guessed: guessArea(h.name) || "" }))
      .sort((a, z) => Number(Boolean(a.saved)) - Number(Boolean(z.saved)) || a.name.localeCompare(z.name));
  }, [rows, areaMap]);

  const saveArea = async (h, area) => {
    const res = area
      ? await supabase.from("booking_hotel_areas").upsert({ hotel_key: h.key, hotel_name: h.name, area, updated_at: new Date().toISOString() })
      : await supabase.from("booking_hotel_areas").delete().eq("hotel_key", h.key);
    if (res.error) setError(`Could not save the area: ${res.error.message}`);
    else setError("");
    const fresh = await supabase.from("booking_hotel_areas").select("*");
    if (!fresh.error) setAreaRows(fresh.data || []);
  };

  const openInvoice = (ids) => {
    const chosen = rows.filter((r) => ids.includes(r.b.id));
    if (!chosen.length) return;
    const agents = [...new Set(chosen.map((r) => r.b.agent).filter(Boolean))];
    const today = baliDate(0);
    setInvoice({
      number: "",
      date: today,
      billTo: agents.join("\n"),
      rows: rowsFromBookings(chosen),
      busy: false,
      msg: "",
    });
  };
  const patchInvoice = (patch) => setInvoice((v) => ({ ...v, ...patch }));
  const patchInvoiceRow = (i, patch) =>
    setInvoice((v) => ({
      ...v,
      rows: v.rows.map((r, k) => {
        if (k !== i) return r;
        const next = { ...r, ...patch };
        // Keep Total = Price x Qty unless the total itself was typed.
        if (!("total" in patch) && ("price" in patch || "qty" in patch)) next.total = (Number(next.price) || 0) * (Number(next.qty) || 0);
        return next;
      }),
    }));
  const invoiceReady = (v) => {
    if (!v.number.trim()) return "Type the invoice number first (it is never filled in automatically).";
    if (!v.billTo.trim()) return "Fill in Bill To.";
    if (v.rows.some((r) => !(Number(r.total) > 0))) return "Every row needs a price. Enter the sale price in the table first.";
    return "";
  };
  // Straight to the print dialog: choose "Save as PDF" there.
  const pdfInvoice = () => {
    const problem = invoiceReady(invoice);
    if (problem) return patchInvoice({ msg: problem });
    if (!printInvoice(invoice)) patchInvoice({ msg: "The browser blocked the new window. Allow pop-ups for this site and try again." });
  };
  const runInvoice = async () => {
    const problem = invoiceReady(invoice);
    if (problem) return patchInvoice({ msg: problem });
    if (!googleConfigured) return patchInvoice({ msg: "Google sign-in is not set up yet (NEXT_PUBLIC_GOOGLE_CLIENT_ID is missing)." });
    patchInvoice({ busy: true, msg: "", url: "" });
    try {
      const url = await createInvoiceSheet(invoice);
      patchInvoice({ busy: false, url });
      window.open(url, "_blank");
    } catch (e) {
      patchInvoice({ busy: false, msg: `Could not create the Google Sheet: ${e.message}` });
    }
  };
  const pickedIds = Object.keys(picked).filter((id) => picked[id]);

  const exportCsv = () => {
    const head = ["Date", "Status", "Agent", "Guests", "Pax", "Package", "Hotel", "Cost total (IDR)", "Sale price (IDR)", "Profit (IDR)", "Price source", "CR total (IDR)", "CR check", "Cost lines", "Needs checking"];
    const body = rows.map(({ b, cost, sale, crc, profit }) => [
      b.activity_date,
      b.status,
      b.agent,
      b.guest_names.join("; "),
      b.pax,
      b.package,
      b.hotel,
      Math.round(cost.total),
      sale.price === null ? "" : Math.round(sale.price),
      profit === null ? "" : Math.round(profit),
      sale.source || "",
      crc ? Math.round(crc.total) : "",
      crc ? crc.state : "",
      cost.lines.map((l) => `${l.label}: ${Math.round(l.cost)}`).join(" | "),
      cost.lines.filter((l) => l.status !== "ok").map((l) => `${l.status}: ${l.label}`).join(" | "),
    ]);
    const csv = "﻿" + [head, ...body].map((r) => r.map(csvCell).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `booking-costs-${month}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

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
          <p className="mb-3 text-slate-700">This page is for accounting and management accounts only.</p>
          <Link href="/bookings" className="rounded-lg bg-teal-700 px-4 py-2 font-semibold text-white">Back to bookings</Link>
        </div>
      </Shell>
    );

  return (
    <Shell>
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white px-4 py-3">
        <div className="flex items-center gap-3">
          <AppMenu profile={auth.profile} />
          <div>
            <h1 className="text-lg font-bold text-slate-900">Accounting · booking costs</h1>
            <p className="text-xs text-slate-500">Alam Bali Santhi · {auth.profile.name} · costs come from the Cost simulator catalog</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <ThemeToggle />
          <button
            onClick={() => openInvoice(pickedIds)}
            disabled={!pickedIds.length}
            className="rounded-lg bg-amber-600 px-3 py-2 text-sm font-semibold text-white disabled:opacity-40"
            title="Tick bookings in the table, then create one invoice for them"
          >
            Invoice ({pickedIds.length})
          </button>
          <button onClick={exportCsv} className="rounded-lg bg-teal-700 px-3 py-2 text-sm font-semibold text-white">Download CSV (Google Sheets)</button>
        </div>
      </header>

      <div className="mx-auto w-full max-w-6xl p-4">
        {error && <div className="mb-3 rounded-lg bg-red-50 p-3 text-sm text-red-800">{error}</div>}

        <div className="mb-3 flex flex-wrap items-center gap-2">
          <select className={inputCls} value={month} onChange={(e) => setMonth(e.target.value)}>
            <option value="all">All months</option>
            {months.map((m) => <option key={m} value={m}>{m}</option>)}
          </select>
          <input className={`${inputCls} max-w-xs`} placeholder="Search guest, agent, hotel…" value={search} onChange={(e) => setSearch(e.target.value)} />
          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input type="checkbox" checked={showCancelled} onChange={(e) => setShowCancelled(e.target.checked)} /> Show cancelled
          </label>
        </div>

        <div className="mb-4 grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <Stat label="Bookings" value={summary.count} />
          <Stat label="Pax" value={summary.pax} />
          <Stat label="Total cost" value={idr(summary.total)} />
          <Stat label="Sales" value={idr(summary.sales)} hint={summary.noPrice ? `${summary.noPrice} without a sale price` : undefined} tone={summary.noPrice ? "warn" : undefined} />
          <Stat label={summary.profit < 0 ? "Loss" : "Profit"} value={idr(summary.profit)} tone={summary.profit < 0 ? "bad" : undefined} hint="Only bookings with a sale price" />
          <Stat
            label="Need checking"
            value={`${summary.bookingsWithIssues} booking${summary.bookingsWithIssues === 1 ? "" : "s"}`}
            tone={summary.bookingsWithIssues ? "warn" : "ok"}
            hint={summary.missing ? `${summary.missing} line(s) have no rate in the catalog` : undefined}
          />
        </div>

        <div className="mb-4 rounded-xl border border-slate-200 bg-white p-4">
          <button onClick={() => setShowAreas(!showAreas)} className="text-sm font-semibold text-teal-800">
            {showAreas ? "Hide" : "Show"} hotel areas ({hotels.filter((h) => !h.saved).length} not confirmed)
          </button>
          {showAreas && (
            <div className="mt-3">
              <p className="mb-2 text-sm text-slate-600">
                The area decides which “&lt;Area&gt; Transfer” rate is used for the hotel pick-up. Amber = guessed from the hotel name, please confirm.
              </p>
              <div className="grid gap-2 sm:grid-cols-2">
                {hotels.map((h) => (
                  <div key={h.key} className="flex items-center gap-2">
                    <span className="min-w-0 flex-1 truncate text-sm text-slate-800" title={h.name}>{h.name}</span>
                    <select
                      className={`${inputCls} w-44 py-1 text-sm ${h.saved ? "" : "border-amber-400 bg-amber-50"}`}
                      value={h.saved}
                      onChange={(e) => saveArea(h, e.target.value)}
                    >
                      <option value="">{h.guessed ? `${h.guessed} (guess)` : "Not set"}</option>
                      {areas.map((a) => <option key={a} value={a}>{a}</option>)}
                    </select>
                  </div>
                ))}
                {hotels.length === 0 && <p className="text-sm text-slate-500">No hotels in these bookings.</p>}
              </div>
            </div>
          )}
        </div>

        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="w-8 px-3 py-2"></th>
                <th className="px-3 py-2">Date</th>
                <th className="px-3 py-2">Guests</th>
                <th className="px-3 py-2">Agent</th>
                <th className="px-3 py-2 text-right">Pax</th>
                <th className="px-3 py-2 text-right">Cost</th>
                <th className="px-3 py-2 text-right">Sale price</th>
                <th className="px-3 py-2 text-right">Profit</th>
                <th className="px-3 py-2"></th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ b, cost, sale, crc, profit, guide }) => (
                <React.Fragment key={b.id}>
                  <tr
                    className={`cursor-pointer border-t border-slate-100 hover:bg-slate-50 ${b.status === "Cancelled" ? "opacity-50" : ""}`}
                    onClick={() => setOpen((o) => ({ ...o, [b.id]: !o[b.id] }))}
                  >
                    <td className="px-3 py-2" onClick={(e) => e.stopPropagation()}>
                      <input
                        type="checkbox"
                        aria-label="Include in invoice"
                        checked={!!picked[b.id]}
                        onChange={(e) => setPicked((p) => ({ ...p, [b.id]: e.target.checked }))}
                      />
                    </td>
                    <td className="whitespace-nowrap px-3 py-2">{longDate(b.activity_date).replace(/^\w+, /, "")}</td>
                    <td className="px-3 py-2">
                      {b.guest_names[0] || "-"}
                      {b.guest_names.length > 1 && <span className="text-slate-500"> +{b.guest_names.length - 1}</span>}
                      <div className="text-xs text-slate-500">{b.package.length > 48 ? `${b.package.slice(0, 48)}…` : b.package}</div>
                    </td>
                    <td className="px-3 py-2">{b.agent}</td>
                    <td className="px-3 py-2 text-right">{b.pax}</td>
                    <td className="whitespace-nowrap px-3 py-2 text-right font-semibold">{idr(cost.total)}</td>
                    <td className="whitespace-nowrap px-3 py-2 text-right" onClick={(e) => e.stopPropagation()}>
                      {(() => {
                        const pp = !!perPax[b.id];
                        const pax = Number(b.pax) || 1;
                        const shown = sale.price === null ? "" : String(Math.round(pp ? sale.price / pax : sale.price));
                        return (
                          <>
                            <div className="flex items-center justify-end gap-1">
                              <select
                                aria-label="Sale price is"
                                className="rounded border border-slate-300 bg-white px-1 py-1 text-xs text-slate-700"
                                value={pp ? "pax" : "total"}
                                onChange={(e) => setPerPax((m) => ({ ...m, [b.id]: e.target.value === "pax" }))}
                              >
                                <option value="total">Total</option>
                                <option value="pax">/ pax</option>
                              </select>
                              <input
                                key={`${b.id}-${sale.price}-${sale.source}-${pp}`}
                                inputMode="numeric"
                                className={`${inputCls} w-28 py-1 text-right text-sm ${sale.source === "quote" ? "border-amber-400 bg-amber-50" : sale.source === "contract" ? "border-sky-400 bg-sky-50" : ""}`}
                                placeholder={pp ? "Rp / pax" : "Rp total"}
                                defaultValue={shown}
                                title={sale.source === "quote" ? "Taken from the quote. Type to replace it." : sale.source === "contract" ? "Contract rate x pax (Contract rates page). Type to replace it." : pp ? `Price per pax. Saved as price x ${pax} pax` : "Whole amount the guest paid"}
                                onBlur={(e) => {
                                  const v = e.target.value.trim();
                                  if (v !== shown) saveSale(b, v);
                                }}
                              />
                            </div>
                            {sale.price !== null && (
                              <div className="mt-0.5 text-[10px] text-slate-500">
                                {pp ? `= ${idr(sale.price)} total` : `= ${idr(Math.round(sale.price / pax))} / pax`}
                              </div>
                            )}
                          </>
                        );
                      })()}
                      {sale.source === "contract" && <div className="mt-0.5 text-[10px] font-semibold text-sky-700">CR price</div>}
                      {crc && crc.state !== "ok" && (
                        <div
                          className={`mt-0.5 text-[10px] font-semibold ${crc.state === "below" ? "text-red-700" : "text-amber-700"}`}
                          title={`Contract: ${idr(crc.perPax)} per pax x ${b.pax} = ${idr(crc.total)} (${crc.row.pax_min}-${crc.row.pax_max} pax rate)`}
                        >
                          {crc.state === "below" ? "Below CR" : "Above CR"} {idr(Math.abs(crc.diff))}
                        </div>
                      )}
                    </td>
                    <td className={`whitespace-nowrap px-3 py-2 text-right font-semibold ${profit !== null && profit < 0 ? "text-red-700" : ""}`}>
                      {profit === null ? <span className="font-normal text-slate-400">-</span> : idr(profit)}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2 text-right" onClick={(e) => e.stopPropagation()}>
                      <button
                        onClick={() => openInvoice([b.id])}
                        disabled={sale.price === null || b.status === "Cancelled"}
                        className="mr-2 rounded border border-amber-600 px-2 py-0.5 text-xs font-semibold text-amber-700 disabled:opacity-30"
                        title={sale.price === null ? "Enter the sale price first" : "Create an invoice for this booking"}
                      >
                        Invoice
                      </button>
                      {guide.some((g) => g.level === "bad") && <span className="rounded bg-red-100 px-2 py-0.5 text-xs font-semibold text-red-800">{guide.filter((g) => g.level === "bad").length} problem</span>}
                      {!guide.some((g) => g.level === "bad") && guide.length > 0 && <span className="rounded bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800">{guide.length} to check</span>}
                    </td>
                  </tr>
                  {open[b.id] && (
                    <tr className="bg-slate-50">
                      <td colSpan={9} className="px-3 py-3">
                        {guide.length > 0 && (
                          <div className="mb-3 space-y-2">
                            <p className="text-xs font-bold uppercase tracking-wide text-slate-500">What to check and fix</p>
                            {guide.map((g, i) => (
                              <div key={i} className={`rounded-lg border p-2 text-sm ${g.level === "bad" ? "border-red-200 bg-red-50" : "border-amber-200 bg-amber-50"}`}>
                                <p className={`font-semibold ${g.level === "bad" ? "text-red-800" : "text-amber-900"}`}>{g.title}</p>
                                <p className="text-slate-700">{g.why}</p>
                                <p className="text-slate-900"><span className="font-semibold">What to do: </span>{g.fix}</p>
                                {g.anchor === "areas" && !showAreas && (
                                  <button onClick={() => setShowAreas(true)} className="mt-1 text-xs font-semibold text-teal-800 underline">Show hotel areas</button>
                                )}
                                {g.href && <Link href={g.href} className="mt-1 inline-block text-xs font-semibold text-teal-800 underline">{g.hrefLabel}</Link>}
                                {g.href2 && <Link href={g.href2} className="ml-3 mt-1 inline-block text-xs font-semibold text-teal-800 underline">{g.hrefLabel2}</Link>}
                              </div>
                            ))}
                          </div>
                        )}
                        {guide.length === 0 && b.status !== "Cancelled" && <p className="mb-3 text-sm font-semibold text-emerald-700">Nothing to fix on this booking.</p>}
                        <table className="w-full text-left text-sm">
                          <tbody>
                            {cost.lines.map((l, i) => (
                              <tr key={i} className="border-b border-slate-200 last:border-0">
                                <td className="w-32 py-1 pr-2 text-xs font-semibold uppercase text-slate-500">{l.category}</td>
                                <td className="py-1 pr-2">
                                  {l.label}
                                  <div className="text-xs text-slate-500">
                                    {l.item ? `${l.item} · ${l.caption}` : l.caption}
                                  </div>
                                </td>
                                <td className="w-24 py-1 pr-2">
                                  {STATUS_BADGE[l.status] && (
                                    <span className={`rounded px-2 py-0.5 text-xs font-semibold ${STATUS_BADGE[l.status]}`}>{l.status === "guess" ? "guess" : "no rate"}</span>
                                  )}
                                </td>
                                <td className="whitespace-nowrap py-1 text-right font-semibold">
                                  {l.category === "Snorkeling" && (
                                    <div className="mb-1 flex items-center justify-end gap-1 text-xs font-normal">
                                      <span className="text-slate-500">{l.overridden ? "Manual price" : "Edit price"}</span>
                                      <input
                                        key={`${b.id}-${l.overridden ? l.cost : "auto"}`}
                                        inputMode="numeric"
                                        className={`${inputCls} w-28 py-0.5 text-right text-sm ${l.overridden ? "border-sky-400 bg-sky-50" : ""}`}
                                        placeholder={l.overridden ? "" : String(Math.round(l.cost)) || "Rp"}
                                        defaultValue={l.overridden ? Math.round(l.cost) : ""}
                                        title="Type the price after the vendor discount (whole snorkeling cost for this booking)"
                                        onBlur={(e) => {
                                          const v = e.target.value.trim();
                                          if (v !== (l.overridden ? String(Math.round(l.cost)) : "")) saveOverride(b, "Snorkeling", v);
                                        }}
                                      />
                                      {l.overridden && <button onClick={() => saveOverride(b, "Snorkeling", "")} className="text-sky-700 underline">Reset</button>}
                                    </div>
                                  )}
                                  {idr(l.cost)}
                                </td>
                              </tr>
                            ))}
                            {cost.lines.length === 0 && <tr><td className="py-1 text-slate-500">Nothing to cost on this booking yet (no package, boat, lunch or inclusions).</td></tr>}
                          </tbody>
                        </table>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              ))}
              {rows.length === 0 && (
                <tr><td colSpan={9} className="px-3 py-8 text-center text-slate-500">{catalog ? "No bookings for this filter." : "Loading the cost catalog…"}</td></tr>
              )}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-xs text-slate-500">
          Sale price in amber = taken from the Cost simulator quote; type a number to set the real amount. Amber “guess” = the booking did not say enough, so a default was used (for example the cheapest menu of a restaurant, or the Bali
          transfer area guessed from the hotel name). Red “no rate” = the catalog has no matching item, so it is not in the total yet.
          Bali transfers are priced per car (4 pax per car) like the cost simulator.
        </p>
      </div>
      {invoice && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/50 p-4" onClick={() => !invoice.busy && setInvoice(null)}>
          <div className="w-full max-w-4xl rounded-xl bg-white p-4 shadow-xl" onClick={(e) => e.stopPropagation()}>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">Create invoice</h2>
              <button onClick={() => setInvoice(null)} className="text-sm font-semibold text-slate-500">Close</button>
            </div>
            <div className="mb-3 grid gap-3 sm:grid-cols-3">
              <label className="text-sm font-semibold text-slate-700">
                Invoice no.
                <input
                  className={`${inputCls} mt-1 w-full`}
                  placeholder={`e.g. 33${numberSuffix(invoice.date)}`}
                  value={invoice.number}
                  onChange={(e) => patchInvoice({ number: e.target.value })}
                />
                <span className="text-xs font-normal text-slate-500">Typed by you. Ends with {numberSuffix(invoice.date)}</span>
              </label>
              <label className="text-sm font-semibold text-slate-700">
                Date
                <input type="date" className={`${inputCls} mt-1 w-full`} value={invoice.date} onChange={(e) => patchInvoice({ date: e.target.value })} />
              </label>
              <label className="text-sm font-semibold text-slate-700">
                Bill to
                <textarea className={`${inputCls} mt-1 w-full`} rows={2} value={invoice.billTo} onChange={(e) => patchInvoice({ billTo: e.target.value })} />
              </label>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                  <tr><th className="px-2 py-1">Ref. no.</th><th className="px-2 py-1">Guests</th><th className="px-2 py-1">Qty</th><th className="px-2 py-1">Description</th><th className="px-2 py-1 text-right">Price</th><th className="px-2 py-1 text-right">Total</th></tr>
                </thead>
                <tbody>
                  {invoice.rows.map((r, i) => (
                    <tr key={r.id} className="border-t border-slate-100 align-top">
                      <td className="px-2 py-1"><input className={`${inputCls} w-24 py-1 text-sm`} value={r.ref} onChange={(e) => patchInvoiceRow(i, { ref: e.target.value })} /></td>
                      <td className="px-2 py-1"><textarea className={`${inputCls} w-44 py-1 text-sm`} rows={Math.min(4, r.guests.split("\n").length)} value={r.guests} onChange={(e) => patchInvoiceRow(i, { guests: e.target.value })} /></td>
                      <td className="px-2 py-1"><input inputMode="numeric" className={`${inputCls} w-14 py-1 text-sm`} value={r.qty} onChange={(e) => patchInvoiceRow(i, { qty: e.target.value.replace(/\D/g, "") })} /></td>
                      <td className="px-2 py-1"><textarea className={`${inputCls} w-56 py-1 text-sm`} rows={2} value={r.description} onChange={(e) => patchInvoiceRow(i, { description: e.target.value })} /></td>
                      <td className="px-2 py-1 text-right"><input inputMode="numeric" className={`${inputCls} w-28 py-1 text-right text-sm`} value={r.price} onChange={(e) => patchInvoiceRow(i, { price: e.target.value.replace(/\D/g, "") })} /></td>
                      <td className="px-2 py-1 text-right"><input inputMode="numeric" className={`${inputCls} w-28 py-1 text-right text-sm`} value={r.total} onChange={(e) => patchInvoiceRow(i, { total: e.target.value.replace(/\D/g, "") })} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-3 text-right text-base font-bold text-slate-900">Total {idr(invoiceTotal(invoice.rows))}</p>
            <p className="text-right text-xs text-slate-500">{amountInWords(invoiceTotal(invoice.rows))}</p>
            {invoice.msg && <p className="mt-2 rounded-lg bg-amber-50 p-2 text-sm text-amber-900">{invoice.msg}</p>}
            <div className="mt-3 flex flex-wrap justify-end gap-2">
              {invoice.url && <a href={invoice.url} target="_blank" rel="noreferrer" className="px-3 py-2 text-sm font-semibold text-teal-800 underline">Open the Google Sheet</a>}
              <button disabled={invoice.busy} onClick={runInvoice} className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 disabled:opacity-50">
                {invoice.busy ? "Creating…" : "Create Google Sheet"}
              </button>
              <button disabled={invoice.busy} onClick={pdfInvoice} className="rounded-lg bg-teal-700 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50">Print / Save as PDF</button>
            </div>
          </div>
        </div>
      )}
    </Shell>
  );
}

function Shell({ children }) {
  return <div className="min-h-screen bg-slate-50 text-slate-900">{children}</div>;
}

function Stat({ label, value, tone, hint }) {
  const color = tone === "warn" ? "text-amber-700" : tone === "bad" ? "text-red-700" : "text-slate-900";
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-3">
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p>
      <p className={`text-xl font-bold ${color}`}>{value}</p>
      {hint && <p className="text-xs text-slate-500">{hint}</p>}
    </div>
  );
}
