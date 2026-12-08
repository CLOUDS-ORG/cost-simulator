"use client";
import React, { useEffect, useRef, useState } from "react";
import { supabase } from "../lib/supabase";
import { longDate } from "../bookings/lib";
import { FORMS, FORM_KEYS, RATINGS, formForPackage } from "./questionnaires";

// Guest questionnaire filled in by the guide when the tour is finished. One form per booking / package.
// `booking` = the booking row; `existing` = a saved questionnaire row to look at or change.

function SignaturePad({ value, onChange }) {
  const ref = useRef(null);
  const drawing = useRef(false);

  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const ctx = c.getContext("2d");
    ctx.clearRect(0, 0, c.width, c.height);
    if (value) {
      const img = new Image();
      img.onload = () => ctx.drawImage(img, 0, 0, c.width, c.height);
      img.src = value;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const pos = (e) => {
    const r = ref.current.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * ref.current.width, y: ((e.clientY - r.top) / r.height) * ref.current.height };
  };
  const down = (e) => {
    e.preventDefault();
    drawing.current = true;
    ref.current.setPointerCapture?.(e.pointerId);
    const ctx = ref.current.getContext("2d");
    const p = pos(e);
    ctx.lineWidth = 2.5;
    ctx.lineCap = "round";
    ctx.strokeStyle = "#0f172a";
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
  };
  const move = (e) => {
    if (!drawing.current) return;
    const ctx = ref.current.getContext("2d");
    const p = pos(e);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
  };
  const up = () => {
    if (!drawing.current) return;
    drawing.current = false;
    onChange(ref.current.toDataURL("image/png"));
  };
  const clear = () => {
    const c = ref.current;
    c.getContext("2d").clearRect(0, 0, c.width, c.height);
    onChange("");
  };

  return (
    <div>
      <canvas
        ref={ref}
        width={480}
        height={160}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerLeave={up}
        style={{ touchAction: "none" }}
        className="h-32 w-full rounded-lg border border-dashed border-slate-400 bg-white"
      />
      <button type="button" onClick={clear} className="mt-1 text-xs font-semibold text-slate-500 underline">Clear signature</button>
    </div>
  );
}

export default function QuestionnaireForm({ booking, existing, guideName, asGuide, onClose, onSaved }) {
  const [formType, setFormType] = useState(existing?.form_type || formForPackage(booking?.package) || "");
  const [guest, setGuest] = useState(existing?.guest_name ?? (booking?.guest_names?.[0] || ""));
  const [nationality, setNationality] = useState(existing?.nationality || "");
  const [address, setAddress] = useState(existing?.address || "");
  const [email, setEmail] = useState(existing?.email || "");
  const [answers, setAnswers] = useState(existing?.answers || {});
  const [recommend, setRecommend] = useState(existing ? existing.recommend : null);
  const [comment, setComment] = useState(existing?.comment || "");
  const [signature, setSignature] = useState(existing?.signature || "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(existing ? { id: existing.id } : null); // row already stored (so a retry does not add a duplicate)

  const form = FORMS[formType];
  const date = existing?.tour_date || booking?.activity_date;

  const items = form ? form.sections.flatMap((s) => s.items) : [];
  const answered = items.filter((i) => answers[i]).length;

  async function save() {
    if (!form) return setError("Choose which questionnaire this is.");
    if (!guest.trim()) return setError("Please fill in the guest name.");
    setBusy(true);
    setError("");
    // Keep only answers that belong to the chosen form (the guide may have switched forms).
    const clean = Object.fromEntries(items.filter((i) => answers[i]).map((i) => [i, answers[i]]));
    const row = {
      tour_date: date,
      // A guide account files under their own name (the Drive folder per guide); the office uses the booking's guide.
      guide: existing?.guide ?? (asGuide ? guideName || booking?.guide : booking?.guide || guideName) ?? null,
      package: existing?.package ?? (booking?.package || null),
      form_type: formType,
      guest_name: guest.trim(),
      nationality: nationality.trim() || null,
      address: address.trim() || null,
      email: email.trim() || null,
      answers: clean,
      recommend,
      comment: comment.trim() || null,
      signature: signature || null,
      updated_at: new Date().toISOString(),
    };
    const cols = "id,booking_id,tour_date,form_type,guest_name,guide,created_at,created_by,drive_status,drive_url";
    const q = saved
      ? supabase.from("guide_questionnaires").update(row).eq("id", saved.id).select(cols).single()
      : supabase.from("guide_questionnaires").insert({ ...row, booking_id: booking?.id || null }).select(cols).single();
    const { data, error: err } = await q;
    if (err) {
      setBusy(false);
      setError(
        /guide_questionnaires/.test(err.message) && /does not exist|schema cache/.test(err.message)
          ? "The questionnaire table is not set up yet. Run supabase/guide-questionnaires.sql in Supabase first."
          : `Could not save: ${err.message}`
      );
      return;
    }
    setSaved(data);
    await toDrive(data);
  }

  // Makes the PDF and files it in Google Drive (folder per month and per guide). The questionnaire itself is already saved.
  async function toDrive(row) {
    setBusy(true);
    setError("");
    try {
      const { data: sess } = await supabase.auth.getSession();
      const res = await fetch("/api/questionnaire-drive", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${sess?.session?.access_token || ""}` },
        body: JSON.stringify({ id: row.id }),
      });
      const out = await res.json().catch(() => ({}));
      if (!res.ok || !out.ok) {
        setBusy(false);
        setSaved({ ...row, drive_status: "failed" });
        setError(`Saved, but not yet in Google Drive: ${out.error || res.statusText}. Tap "Retry Drive upload".`);
        return;
      }
      setBusy(false);
      onSaved?.({ ...row, drive_status: "saved", drive_url: out.drive_url });
    } catch (e) {
      setBusy(false);
      setSaved({ ...row, drive_status: "failed" });
      setError(`Saved, but not yet in Google Drive: ${e.message}. Tap "Retry Drive upload".`);
    }
  }

  const input = "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900";

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/50 p-2 sm:p-6">
      <div className="w-full max-w-2xl rounded-2xl bg-white p-4 shadow-xl sm:p-6">
        <div className="mb-3 flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900">{form ? form.title : "Guest questionnaire"}</h2>
            <p className="text-xs text-slate-500">
              {date ? longDate(date) : ""}
              {booking?.package ? ` · ${booking.package.length > 70 ? booking.package.slice(0, 70) + "…" : booking.package}` : ""}
            </p>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg border border-slate-300 px-3 py-1 text-sm font-semibold text-slate-700">Close</button>
        </div>

        <label className="mb-3 block text-sm">
          <span className="mb-1 block font-semibold text-slate-700">Questionnaire (package)</span>
          <select value={formType} onChange={(e) => setFormType(e.target.value)} className={input}>
            <option value="">— choose —</option>
            {FORM_KEYS.map((k) => <option key={k} value={k}>{FORMS[k].label}</option>)}
          </select>
          {!formForPackage(booking?.package) && !existing && (
            <span className="mt-1 block text-xs text-amber-700">The package text did not match a form, so please choose it here.</span>
          )}
        </label>

        <div className="mb-4 grid gap-3 sm:grid-cols-2">
          <label className="text-sm"><span className="mb-1 block font-semibold text-slate-700">Name of guest</span>
            <input value={guest} onChange={(e) => setGuest(e.target.value)} className={input} /></label>
          <label className="text-sm"><span className="mb-1 block font-semibold text-slate-700">Nationality</span>
            <input value={nationality} onChange={(e) => setNationality(e.target.value)} className={input} /></label>
          <label className="text-sm"><span className="mb-1 block font-semibold text-slate-700">Address</span>
            <input value={address} onChange={(e) => setAddress(e.target.value)} className={input} /></label>
          <label className="text-sm"><span className="mb-1 block font-semibold text-slate-700">E-mail</span>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={input} /></label>
        </div>

        {form && (
          <div className="space-y-4">
            {form.sections.map((sec, si) => (
              <div key={si}>
                {sec.heading && <h3 className="mb-1 text-sm font-bold text-slate-800">{sec.heading}</h3>}
                <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200">
                  {sec.items.map((item) => (
                    <li key={item} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2">
                      <span className="text-sm text-slate-800">{item}</span>
                      <span className="flex gap-1">
                        {RATINGS.map((r) => (
                          <button
                            key={r.value}
                            type="button"
                            onClick={() => setAnswers((a) => ({ ...a, [item]: a[item] === r.value ? "" : r.value }))}
                            className={`rounded-md border px-2 py-1 text-xs font-semibold ${answers[item] === r.value ? r.cls : "border-slate-300 bg-white text-slate-600"}`}
                          >
                            {r.label}
                          </button>
                        ))}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}

            <div className="flex flex-wrap items-center gap-3">
              <span className="text-sm font-semibold text-slate-800">{form.recommend}</span>
              {[[true, "YES"], [false, "NO"]].map(([v, l]) => (
                <button
                  key={l}
                  type="button"
                  onClick={() => setRecommend(recommend === v ? null : v)}
                  className={`rounded-md border px-3 py-1 text-xs font-bold ${recommend === v ? (v ? "border-emerald-600 bg-emerald-600 text-white" : "border-rose-600 bg-rose-600 text-white") : "border-slate-300 bg-white text-slate-600"}`}
                >
                  {l}
                </button>
              ))}
            </div>

            <label className="block text-sm"><span className="mb-1 block font-semibold text-slate-700">Guest comment</span>
              <textarea value={comment} onChange={(e) => setComment(e.target.value)} rows={3} className={input} /></label>

            <div className="text-sm">
              <span className="mb-1 block font-semibold text-slate-700">Guest signature</span>
              <SignaturePad value={signature} onChange={setSignature} />
            </div>
          </div>
        )}

        {error && <p className="mt-3 rounded-lg bg-rose-50 p-2 text-sm text-rose-800">{error}</p>}

        <div className="mt-4 flex items-center justify-between gap-3">
          <span className="text-xs text-slate-500">{form ? `${answered} of ${items.length} items rated` : ""}</span>
          <span className="flex gap-2">
            {saved && saved.drive_status === "failed" && (
              <button type="button" disabled={busy} onClick={() => toDrive(saved)} className="rounded-lg border border-teal-700 px-4 py-2 text-sm font-semibold text-teal-800 disabled:opacity-50">Retry Drive upload</button>
            )}
            <button type="button" disabled={busy || !form} onClick={save} className="rounded-lg bg-teal-700 px-5 py-2 text-sm font-semibold text-white disabled:opacity-50">
              {busy ? "Saving…" : saved ? "Save changes" : "Submit questionnaire"}
            </button>
          </span>
        </div>
        <p className="mt-2 text-center text-xs italic text-slate-400">~Peace of Nature from Bali~</p>
      </div>
    </div>
  );
}
