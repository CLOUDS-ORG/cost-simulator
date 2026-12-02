import { createClient } from "@supabase/supabase-js";
import { timingSafeEqual } from "node:crypto";

// Read-only data feed for the scheduled AI jobs (booking checks, accounting checks, roster checks, daily report).
// GET /api/ai-feed?table=bookings&from=2026-12-01&to=2026-12-31
// Header: Authorization: Bearer <AI_FEED_KEY>
//
// It only ever SELECTs, only from the tables listed below, and never returns e-mail addresses or settings
// other than the cost catalog. Turned off unless AI_FEED_KEY (at least 32 characters) is set on the server.

const MAX_ROWS = 5000;

// table -> columns returned, and the date column that ?from= / ?to= filter on (null = no date filter).
const TABLES = {
  bookings: { columns: "*", date: "activity_date" },
  booking_finance: { columns: "booking_id,sale_price,updated_at", date: null },
  booking_cost_overrides: { columns: "booking_id,category,amount,updated_at", date: null },
  booking_hotel_areas: { columns: "hotel_key,hotel_name,area", date: null },
  contract_rates: { columns: "*", date: null },
  quotes: { columns: "id,data,updated_at", date: "updated_at" },
  guide_staff: { columns: "*", date: null },
  guide_roster: { columns: "guide,day,code", date: "day" },
  public_holidays: { columns: "*", date: "day" },
  leave_employees: { columns: "name,full_name,department,division,annual_quota,opening_2026,active", date: null },
  leave_requests: { columns: "id,employee,kind,start_date,end_date,days,reason,status,created_at,decided_at", date: "start_date" },
  ph_requests: { columns: "id,employee,day,note,status,created_at", date: "day" },
  tasks: { columns: "id,title,notes,assignee_name,due_date,status,created_by_name,created_at,updated_at", date: null },
  team: { from: "profiles", columns: "id,name,role,status", date: null },
  catalog: { from: "app_state", columns: "key,value", date: null, only: { key: "catalog" } },
};

const DAY = /^\d{4}-\d{2}-\d{2}$/;

function keyMatches(given, expected) {
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function GET(request) {
  const expected = process.env.AI_FEED_KEY || "";
  if (expected.length < 32) return Response.json({ error: "AI feed is turned off." }, { status: 503 });

  const given = (request.headers.get("authorization") || "").replace(/^Bearer /, "");
  if (!given || !keyMatches(given, expected)) return Response.json({ error: "Wrong key." }, { status: 401 });

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const service = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !service) return Response.json({ error: "Server is not configured." }, { status: 500 });

  const params = new URL(request.url).searchParams;
  const name = params.get("table") || "";
  if (!Object.hasOwn(TABLES, name)) {
    return Response.json({ error: "Unknown table.", tables: Object.keys(TABLES) }, { status: 400 });
  }
  const spec = TABLES[name];
  const from = params.get("from");
  const to = params.get("to");
  if ((from && !DAY.test(from)) || (to && !DAY.test(to))) {
    return Response.json({ error: "Dates must look like 2026-12-31." }, { status: 400 });
  }

  const db = createClient(url, service, { auth: { persistSession: false, autoRefreshToken: false } });
  let query = db.from(spec.from || name).select(spec.columns).limit(MAX_ROWS);
  if (spec.only) for (const [k, v] of Object.entries(spec.only)) query = query.eq(k, v);
  if (spec.date && from) query = query.gte(spec.date, from);
  if (spec.date && to) query = query.lte(spec.date, spec.date === "updated_at" ? `${to}T23:59:59.999Z` : to);

  const { data, error } = await query;
  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json(
    { table: name, rows: data, truncated: data.length === MAX_ROWS },
    { headers: { "Cache-Control": "no-store" } },
  );
}
