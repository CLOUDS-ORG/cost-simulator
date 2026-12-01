"use client";
import React, { useEffect, useState } from "react";
import Link from "next/link";
import { supabase, supabaseConfigured } from "../../lib/supabase";
import { baliDate } from "../../bookings/lib";
import { idDate } from "../leaveLib";

// Printable "Formulir Cuti / Izin Karyawan" in the Alam Bali Santhi format.
// Open with /leave/form?id=<leave request id>. Everything can still be edited here before printing (Print > Save as PDF).

const F = "Times New Roman, Liberation Serif, Times, serif";

function Field({ label, children, wide }) {
  return (
    <label style={{ display: "flex", flexDirection: "column", fontSize: 12, fontWeight: 600, gap: 2, flex: wide ? "1 1 100%" : "1 1 180px" }}>
      {label}
      {children}
    </label>
  );
}

export default function LeaveFormPage() {
  const [state, setState] = useState({ status: "loading" });
  const [f, setF] = useState(null);

  useEffect(() => {
    if (!supabaseConfigured) return setState({ status: "error", message: "Supabase is not configured." });
    (async () => {
      const { data } = await supabase.auth.getSession();
      if (!data?.session?.user?.id) return setState({ status: "loggedout" });
      const id = new URLSearchParams(window.location.search).get("id");
      if (!id) return setState({ status: "error", message: "No leave request chosen. Open the form from the Izin / Cuti page." });
      const { data: r, error } = await supabase.from("leave_requests").select("*").eq("id", id).maybeSingle();
      if (error) return setState({ status: "error", message: error.message });
      if (!r) return setState({ status: "error", message: "This leave request was not found, or it is not yours." });
      const [{ data: e }, { data: s }] = await Promise.all([
        supabase.from("leave_employees").select("*").eq("name", r.employee).maybeSingle(),
        supabase.from("leave_settings").select("*"),
      ]);
      const st = Object.fromEntries((s || []).map((x) => [x.key, x.value]));
      setF({
        kind: r.kind,
        date: r.created_at ? new Date(new Date(r.created_at).getTime()).toLocaleDateString("en-CA", { timeZone: "Asia/Makassar" }) : baliDate(0),
        perihal: r.perihal || `${r.kind} ${r.reason || ""}`.trim(),
        name: e?.full_name || r.employee,
        division: e?.division || "",
        days: r.days,
        start: r.start_date,
        end: r.end_date,
        reason: r.reason || "",
        supervisor: e?.supervisor_name || "",
        manager: st.manager_name || "",
        company: st.company_name || "PT. ALAM BALI SANTHI",
        address: st.company_address || "",
        contact: st.company_contact || "",
      });
      setState({ status: "ok" });
    })();
  }, []);

  if (state.status === "loading") return <p style={{ padding: 24 }}>Loading…</p>;
  if (state.status === "loggedout")
    return (
      <p style={{ padding: 24 }}>
        Please <Link href="/login" style={{ color: "#0f766e", fontWeight: 700 }}>log in</Link> first, then open the leave form again.
      </p>
    );
  if (state.status === "error") return <p style={{ padding: 24, color: "#b91c1c" }}>{state.message}</p>;

  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const kind = f.kind.toLowerCase(); // cuti / izin
  const range = f.start === f.end ? idDate(f.start) : `${idDate(f.start)} sampai tanggal ${idDate(f.end)}`;
  const ins = { border: "1px solid #cbd5e1", borderRadius: 6, padding: "6px 8px", fontSize: 13, fontWeight: 400 };

  return (
    <div className="lf-root">
      <style>{css}</style>
      <div className="lf-toolbar">
        <div style={{ display: "flex", gap: 12, alignItems: "center", marginBottom: 8 }}>
          <Link href="/leave" style={{ color: "#0f766e", fontWeight: 700 }}>← Izin / Cuti</Link>
          <button onClick={() => window.print()}>Print / Save as PDF</button>
          <span style={{ fontSize: 13 }}>In the print window choose “Save as PDF”. You can still change the texts below before printing.</span>
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          <Field label="Tanggal"><input type="date" style={ins} value={f.date} onChange={set("date")} /></Field>
          <Field label="Perihal"><input style={ins} value={f.perihal} onChange={set("perihal")} /></Field>
          <Field label="Nama"><input style={ins} value={f.name} onChange={set("name")} /></Field>
          <Field label="Divisi"><input style={ins} value={f.division} onChange={set("division")} /></Field>
          <Field label="Jenis (cuti / izin)">
            <select style={ins} value={f.kind} onChange={set("kind")}><option>Cuti</option><option>Izin</option></select>
          </Field>
          <Field label="Jumlah hari"><input type="number" min="1" style={ins} value={f.days} onChange={set("days")} /></Field>
          <Field label="Dari"><input type="date" style={ins} value={f.start} onChange={set("start")} /></Field>
          <Field label="Sampai"><input type="date" style={ins} value={f.end} onChange={set("end")} /></Field>
          <Field label="Alasan" wide><input style={ins} value={f.reason} onChange={set("reason")} /></Field>
          <Field label="Supervisor (kiri)"><input style={ins} value={f.supervisor} onChange={set("supervisor")} /></Field>
          <Field label="Mengetahui (manager)"><input style={ins} value={f.manager} onChange={set("manager")} /></Field>
        </div>
      </div>

      <section className="lf-page">
        <header className="lf-head">
          <img src="/abs-logo-flower.png" alt="Alam Bali Santhi" className="lf-logo" />
          <div className="lf-co">
            <div className="lf-name">{f.company}</div>
            <div className="lf-addr">{f.address}</div>
            <div className="lf-addr">{f.contact}</div>
          </div>
        </header>
        <div className="lf-bar" />
        <h1 className="lf-title">FORMULIR CUTI / IZIN KARYAWAN</h1>

        <table className="lf-meta">
          <tbody>
            <tr><td>Tanggal</td><td>: {idDate(f.date)}</td></tr>
            <tr><td>Perihal</td><td>: {f.perihal}</td></tr>
          </tbody>
        </table>

        <div className="lf-to">
          <div>Kepada Yth.</div>
          <div>Management Alam Bali Santhi</div>
          <div style={{ paddingLeft: 40 }}>-Di Tempat</div>
        </div>

        <p style={{ margin: 0 }}>Dengan Hormat,</p>
        <p style={{ margin: 0 }}>Saya yang bertanda tangan di bawah ini :</p>
        <table className="lf-who">
          <tbody>
            <tr><td>Nama</td><td>: {f.name}</td></tr>
            <tr><td>Divisi</td><td>: {f.division}</td></tr>
          </tbody>
        </table>
        <p style={{ margin: 0 }}>
          Bersama ini saya mengajukan {kind} selama {f.days} hari, terhitung sejak tanggal {range}.{f.reason ? ` ( ${f.reason} )` : ""}
        </p>
        <p style={{ margin: "26px 0 0" }}>
          Demikian surat permohonan {kind} ini saya ajukan. Atas perhatiannya saya ucapkan terima kasih.
        </p>

        <div className="lf-sign">
          <div>
            <div style={{ paddingLeft: 30 }}>Hormat saya,</div>
            <div className="lf-gap" />
            <div>({f.supervisor || " ".repeat(24)})</div>
          </div>
          <div>
            <div style={{ paddingLeft: 30 }}>Mengetahui,</div>
            <div className="lf-gap" />
            <div>({f.manager || " ".repeat(24)})</div>
          </div>
        </div>
        <div className="lf-sign" style={{ marginTop: 22 }}>
          <div>
            <div style={{ paddingLeft: 30 }}>Hormat saya,</div>
            <div className="lf-gap" />
            <div>({f.name} )</div>
          </div>
        </div>
        <div className="lf-bar lf-bar-bottom" />
      </section>
    </div>
  );
}

const css = `
  .lf-root { background: #e5e7eb; min-height: 100vh; padding: 16px 0; color: #111; }
  .lf-toolbar { max-width: 794px; margin: 0 auto 12px; padding: 12px; background: #fff; border-radius: 10px; font-family: Arial, sans-serif; font-size: 14px; }
  .lf-toolbar button { background: #0f766e; color: #fff; border: 0; border-radius: 8px; padding: 10px 16px; font-weight: 700; font-size: 15px; cursor: pointer; }
  .lf-page { position: relative; width: 794px; min-height: 1123px; margin: 0 auto 16px; background: #fff; box-sizing: border-box; padding: 40px 76px 60px; font-family: ${F}; font-size: 16px; line-height: 1.45; }
  .lf-head { display: flex; align-items: center; gap: 24px; font-family: Arial, Helvetica, sans-serif; }
  .lf-logo { display: block; height: 104px; width: auto; flex: none; margin-left: 6px; }
  .lf-co { flex: 1; text-align: center; }
  .lf-name { font-size: 26px; font-weight: 700; text-align: left; margin-bottom: 10px; }
  .lf-addr { font-size: 11.5px; line-height: 1.5; }
  .lf-bar { height: 7px; background: #ffc000; margin: 14px -76px 16px; }
  .lf-bar-bottom { position: absolute; left: 0; right: 0; bottom: 26px; margin: 0; }
  .lf-title { text-align: center; font-size: 21px; font-weight: 700; text-decoration: underline; margin: 6px 0 24px; }
  .lf-meta, .lf-who { border-collapse: collapse; }
  .lf-meta td:first-child { width: 120px; }
  .lf-who { margin: 8px 0 0 50px; }
  .lf-who td:first-child { width: 70px; }
  .lf-meta td, .lf-who td { padding: 0; }
  .lf-to { margin: 28px 0 22px 40px; }
  .lf-sign { display: flex; margin-top: 44px; }
  .lf-sign > div { width: 50%; }
  .lf-gap { height: 56px; }
  @page { size: A4; margin: 0; }
  @media print {
    .lf-root { background: #fff; padding: 0; }
    .lf-toolbar { display: none; }
    .lf-page { margin: 0; width: 210mm; height: 296mm; min-height: 0; overflow: hidden; padding: 11mm 20mm 16mm; }
    .lf-bar { margin-left: -20mm; margin-right: -20mm; }
    .lf-bar-bottom { margin: 0; }
    * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  }
`;
