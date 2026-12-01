import { supabase } from "../lib/supabase";

// Guide schedule helpers shared by the guide schedule page and the bookings pages.
// Codes that mean "not working": day off, day off requested, doctor certificate, leave.
export const OFF = ["DO", "DO REQ", "DC", "CT"];
export const OFF_LABEL = { DO: "Day off", "DO REQ": "Day off requested", DC: "Doctor certificate", CT: "Leave" };

// A booking can have several guides in one field ("Wayan, Komang").
export const splitGuideNames = (text) =>
  String(text || "").split(/[,;&\n]+|\band\b|\//i).map((x) => x.trim()).filter(Boolean);

// Match a guide name typed in a booking to a roster name ("Beby" -> "Mang Beby").
export function matchGuideName(guides, token) {
  const t = String(token || "").toLowerCase().trim();
  if (!t) return null;
  const lower = guides.map((g) => [g, g.toLowerCase()]);
  const exact = lower.find(([, l]) => l === t);
  if (exact) return exact[0];
  const near = lower.filter(([, l]) => l.split(/\s+/).includes(t) || t.split(/\s+/).includes(l));
  return near.length === 1 ? near[0][0] : null;
}

// Guides and their codes from one date to another. Returns null when this account cannot read the schedule.
export async function loadRoster(from, to) {
  const g = await supabase.from("guide_staff").select("name,department").order("sort_order").order("name");
  if (g.error) return null;
  const r = await supabase.from("guide_roster").select("guide,day,code").gte("day", from).lte("day", to);
  if (r.error) return null;
  return {
    // Reservation and sales staff are in the schedule too, but only real guides go on a booking.
    guides: (g.data || []).filter((x) => (x.department || "Guide") === "Guide").map((x) => x.name),
    codes: Object.fromEntries((r.data || []).map((x) => [`${x.guide}|${x.day}`, x.code])),
  };
}

// The guides named on a booking who are off on its date: [{ g, code }].
export function guidesOff(roster, booking) {
  if (!roster || booking.status === "Cancelled") return [];
  const out = [];
  for (const tok of splitGuideNames(booking.guide)) {
    const g = matchGuideName(roster.guides, tok);
    const code = g && roster.codes[`${g}|${booking.activity_date}`];
    if (code && OFF.includes(code) && !out.some((x) => x.g === g)) out.push({ g, code });
  }
  return out;
}
