import { createClient } from "@supabase/supabase-js";
import { FORMS } from "../../guides/questionnaires";

// Server-only route: after a guide submits a guest questionnaire, builds the data for a PDF and sends it to a
// Google Apps Script web app (see integrations/questionnaire-drive.gs), which saves it in Google Drive as
//   <root folder> / <YYYY-MM> / <guide> / <date - guest - package>.pdf
// Needs QUESTIONNAIRE_DRIVE_URL and QUESTIONNAIRE_DRIVE_TOKEN in the server environment (never in the browser).

const json = (body, status = 200) => Response.json(body, { status });
const clean = (s) => String(s || "").replace(/[\\/:*?"<>|\n\r]+/g, " ").replace(/\s+/g, " ").trim();

export async function POST(request) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const driveUrl = process.env.QUESTIONNAIRE_DRIVE_URL;
  const driveToken = process.env.QUESTIONNAIRE_DRIVE_TOKEN;
  if (!url || !anon) return json({ error: "Supabase is not configured on the server." }, 503);

  const header = request.headers.get("authorization") || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  if (!token) return json({ error: "Not signed in." }, 401);

  let id;
  try { ({ id } = await request.json()); } catch { return json({ error: "Bad request." }, 400); }
  if (!id) return json({ error: "Missing questionnaire id." }, 400);

  // Acts as the signed-in user, so row-level security decides who may read or update the row.
  const db = createClient(url, anon, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: row, error } = await db.from("guide_questionnaires").select("*").eq("id", id).maybeSingle();
  if (error || !row) return json({ error: "Questionnaire not found." }, 404);

  if (!driveUrl || !driveToken) {
    return json({ error: "Google Drive saving is not set up yet (QUESTIONNAIRE_DRIVE_URL / QUESTIONNAIRE_DRIVE_TOKEN missing)." }, 503);
  }

  const form = FORMS[row.form_type];
  const answers = row.answers || {};
  const payload = {
    token: driveToken,
    oldFileId: row.drive_file_id || "",
    month: String(row.tour_date).slice(0, 7),
    guide: clean(row.guide) || "No guide",
    fileName: `${row.tour_date} - ${clean(row.guest_name) || "guest"} - ${clean(form?.label || row.form_type)}.pdf`,
    title: form?.title || "GUEST QUESTIONNAIRE",
    formLabel: form?.label || row.form_type,
    date: row.tour_date,
    package: row.package || "",
    guest: row.guest_name || "",
    nationality: row.nationality || "",
    address: row.address || "",
    email: row.email || "",
    sections: (form?.sections || []).map((s) => ({
      heading: s.heading || "",
      items: s.items.map((item) => ({ item, rating: answers[item] || "" })),
    })),
    recommendQuestion: form?.recommend || "",
    recommend: row.recommend,
    comment: row.comment || "",
    signature: row.signature || "",
  };

  let result;
  try {
    const res = await fetch(driveUrl, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(payload), redirect: "follow" });
    const text = await res.text();
    try { result = JSON.parse(text); } catch { result = { ok: false, error: "Google did not return a valid answer (check the Apps Script deployment: access must be Anyone)." }; }
  } catch (e) {
    result = { ok: false, error: `Could not reach Google: ${e.message}` };
  }

  if (!result.ok) {
    await db.from("guide_questionnaires").update({ drive_status: "failed", drive_error: String(result.error || "unknown").slice(0, 300) }).eq("id", id);
    return json({ error: result.error || "Saving to Google Drive failed." }, 502);
  }

  const patch = { drive_file_id: result.fileId, drive_url: result.url, drive_status: "saved", drive_error: null, drive_uploaded_at: new Date().toISOString() };
  const upd = await db.from("guide_questionnaires").update(patch).eq("id", id);
  if (upd.error) return json({ ok: true, ...patch, warning: "Saved in Drive, but the link could not be stored." });
  return json({ ok: true, ...patch });
}
