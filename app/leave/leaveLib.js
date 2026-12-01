// Helpers for the Izin / Cuti pages.
const MONTHS_ID = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];

// 2026-12-01 -> "01 Desember 2026"
export function idDate(iso) {
  if (!iso) return "";
  const [y, m, d] = iso.split("-").map(Number);
  return `${String(d).padStart(2, "0")} ${MONTHS_ID[m - 1]} ${y}`;
}

// Calendar days from start to end, both counted (12 Dec - 13 Dec = 2).
export function countDays(start, end) {
  if (!start || !end || end < start) return 0;
  return Math.round((Date.parse(end) - Date.parse(start)) / 86400000) + 1;
}

// Quota, what is already used and what is left for one person in one year.
// The days taken before this app existed (Jan-Nov 2026, from the CT Summary sheet) are the opening balance of 2026;
// from December 2026 on, every Cuti request that is not rejected counts. Izin does not use the quota.
export function usage(emp, requests, year) {
  const quota = emp?.annual_quota ?? 12;
  const opening = Number(year) === 2026 ? emp?.opening_2026 ?? 0 : 0;
  const inApp = (requests || [])
    .filter((r) => r.employee === emp?.name && r.kind === "Cuti" && r.status !== "Rejected" && String(r.start_date).startsWith(String(year)))
    .reduce((n, r) => n + r.days, 0);
  const used = opening + inApp;
  return { quota, opening, inApp, used, left: quota - used };
}

export const STATUS_CLS = {
  Pending: "bg-amber-100 text-amber-800",
  Approved: "bg-emerald-100 text-emerald-800",
  Rejected: "bg-rose-100 text-rose-800",
};
