import { COMPANY, amountInWords, fileName, invoiceDate, invoiceTotal } from "./invoice";

// Creates the invoice as a real Google Sheet in the signed-in person's own Drive.
// Uses Google sign-in in the browser (scope drive.file: the app only touches files it creates).
// Needs NEXT_PUBLIC_GOOGLE_CLIENT_ID (OAuth "Web application" client with this site as an authorised JavaScript origin).

export const googleConfigured = !!process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;

function loadGis() {
  if (window.google?.accounts?.oauth2) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = "https://accounts.google.com/gsi/client";
    s.onload = resolve;
    s.onerror = () => reject(new Error("Could not load Google sign-in."));
    document.head.appendChild(s);
  });
}

async function accessToken() {
  await loadGis();
  return new Promise((resolve, reject) => {
    const client = window.google.accounts.oauth2.initTokenClient({
      client_id: process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID,
      scope: "https://www.googleapis.com/auth/drive.file",
      callback: (r) => (r.access_token ? resolve(r.access_token) : reject(new Error(r.error_description || r.error || "Google sign-in was cancelled."))),
      error_callback: (e) => reject(new Error(e?.message || "Google sign-in was cancelled.")),
    });
    client.requestAccessToken();
  });
}

async function api(token, url, body, method = "POST") {
  const res = await fetch(url, { method, headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json?.error?.message || `Google error ${res.status}`);
  return json;
}

// inv = { number, date (ISO), billTo, rows }. Returns the spreadsheet URL.
export async function createInvoiceSheet(inv) {
  const token = await accessToken();
  const created = await api(token, "https://sheets.googleapis.com/v4/spreadsheets", {
    properties: { title: fileName(inv) },
    sheets: [{ properties: { title: "Invoice", gridProperties: { hideGridlines: true } } }],
  });
  const id = created.spreadsheetId;
  const sheetId = created.sheets[0].properties.sheetId;

  const first = 13; // first data row
  const last = first + inv.rows.length - 1;
  const totalRow = last + 1;
  const total = invoiceTotal(inv.rows);
  const grid = [];
  const set = (r, c, v) => {
    grid[r - 1] = grid[r - 1] || [];
    grid[r - 1][c - 1] = v;
  };
  set(1, 1, `=IMAGE("${location.origin}/abs-logo.png")`);
  set(1, 6, COMPANY.name);
  set(2, 6, COMPANY.address);
  set(3, 6, COMPANY.contact);
  set(5, 1, "INVOICE");
  set(7, 1, "Bill To");
  set(8, 1, inv.billTo);
  set(7, 6, "Invoice No.");
  set(7, 7, `'${inv.number}`);
  set(8, 6, "From");
  set(8, 7, COMPANY.name);
  set(9, 6, "Date");
  set(9, 7, invoiceDate(inv.date));
  ["Ref. No.", "Date", "Guest Name", "Qty", "", "Description", "Price (IDR)", "Total (IDR)"].forEach((t, i) => set(12, i + 1, t));
  inv.rows.forEach((r, i) => {
    const row = first + i;
    set(row, 1, r.ref);
    set(row, 2, invoiceDate(r.date));
    set(row, 3, r.guests);
    set(row, 4, Number(r.qty) || 0);
    set(row, 5, "pax");
    set(row, 6, r.description);
    set(row, 7, Number(r.price) || 0);
    set(row, 8, Number(r.total) || 0);
  });
  set(totalRow, 7, "Total");
  set(totalRow, 8, `=SUM(H${first}:H${last})`);
  set(totalRow + 2, 1, `Amount in words : ${amountInWords(total)}`);
  set(totalRow + 5, 1, "Sincerely,");
  set(totalRow + 6, 1, COMPANY.name);
  set(totalRow + 5, 6, `Bank Name: ${COMPANY.bank}`);
  set(totalRow + 6, 6, `Account No. ${COMPANY.account}`);
  set(totalRow + 7, 6, `Account Name ${COMPANY.accountName}`);
  const width = 8;
  const values = Array.from({ length: grid.length }, (_, r) => Array.from({ length: width }, (_, c) => grid[r]?.[c] ?? ""));

  await api(token, `https://sheets.googleapis.com/v4/spreadsheets/${id}/values/Invoice!A1?valueInputOption=USER_ENTERED`, { values }, "PUT");

  const rng = (r0, r1, c0, c1) => ({ sheetId, startRowIndex: r0, endRowIndex: r1, startColumnIndex: c0, endColumnIndex: c1 });
  const widths = [90, 90, 210, 40, 40, 280, 110, 120];
  const border = { style: "SOLID", color: { red: 0.6, green: 0.6, blue: 0.6 } };
  await api(token, `https://sheets.googleapis.com/v4/spreadsheets/${id}:batchUpdate`, {
    requests: [
      ...widths.map((w, i) => ({ updateDimensionProperties: { range: { sheetId, dimension: "COLUMNS", startIndex: i, endIndex: i + 1 }, properties: { pixelSize: w }, fields: "pixelSize" } })),
      { updateDimensionProperties: { range: { sheetId, dimension: "ROWS", startIndex: 0, endIndex: 1 }, properties: { pixelSize: 64 }, fields: "pixelSize" } },
      { mergeCells: { range: rng(0, 1, 0, 2), mergeType: "MERGE_ALL" } },
      { mergeCells: { range: rng(7, 10, 0, 3), mergeType: "MERGE_ALL" } },
      { mergeCells: { range: rng(11, 12, 3, 5), mergeType: "MERGE_ALL" } },
      { repeatCell: { range: rng(0, totalRow + 8, 0, 8), cell: { userEnteredFormat: { textFormat: { fontFamily: "Arial", fontSize: 10 }, verticalAlignment: "TOP", wrapStrategy: "WRAP" } }, fields: "userEnteredFormat(textFormat,verticalAlignment,wrapStrategy)" } },
      { repeatCell: { range: rng(4, 5, 0, 1), cell: { userEnteredFormat: { textFormat: { bold: true, fontSize: 16 } } }, fields: "userEnteredFormat.textFormat" } },
      { repeatCell: { range: rng(0, 1, 5, 6), cell: { userEnteredFormat: { textFormat: { bold: true, fontSize: 13 }, wrapStrategy: "OVERFLOW_CELL" } }, fields: "userEnteredFormat(textFormat,wrapStrategy)" } },
      { repeatCell: { range: rng(1, 3, 5, 6), cell: { userEnteredFormat: { wrapStrategy: "OVERFLOW_CELL" } }, fields: "userEnteredFormat.wrapStrategy" } },
      { repeatCell: { range: rng(6, 9, 0, 1), cell: { userEnteredFormat: { textFormat: { bold: true } } }, fields: "userEnteredFormat.textFormat" } },
      { repeatCell: { range: rng(6, 9, 5, 6), cell: { userEnteredFormat: { textFormat: { bold: true } } }, fields: "userEnteredFormat.textFormat" } },
      { repeatCell: { range: rng(11, 12, 0, 8), cell: { userEnteredFormat: { textFormat: { bold: true }, horizontalAlignment: "CENTER", backgroundColor: { red: 0.9, green: 0.95, blue: 0.95 } } }, fields: "userEnteredFormat(textFormat,horizontalAlignment,backgroundColor)" } },
      { repeatCell: { range: rng(12, totalRow, 6, 8), cell: { userEnteredFormat: { numberFormat: { type: "NUMBER", pattern: "#,##0" }, horizontalAlignment: "RIGHT" } }, fields: "userEnteredFormat(numberFormat,horizontalAlignment)" } },
      { repeatCell: { range: rng(12, totalRow, 1, 2), cell: { userEnteredFormat: { horizontalAlignment: "CENTER" } }, fields: "userEnteredFormat.horizontalAlignment" } },
      { repeatCell: { range: rng(12, totalRow, 3, 5), cell: { userEnteredFormat: { horizontalAlignment: "CENTER" } }, fields: "userEnteredFormat.horizontalAlignment" } },
      { repeatCell: { range: rng(totalRow - 1, totalRow, 6, 8), cell: { userEnteredFormat: { textFormat: { bold: true }, numberFormat: { type: "NUMBER", pattern: "#,##0" }, horizontalAlignment: "RIGHT" } }, fields: "userEnteredFormat(textFormat,numberFormat,horizontalAlignment)" } },
      { repeatCell: { range: rng(totalRow + 1, totalRow + 2, 0, 1), cell: { userEnteredFormat: { textFormat: { bold: true }, wrapStrategy: "OVERFLOW_CELL" } }, fields: "userEnteredFormat(textFormat,wrapStrategy)" } },
      { updateBorders: { range: rng(11, totalRow, 0, 8), top: border, bottom: border, left: border, right: border, innerHorizontal: border, innerVertical: border } },
      { autoResizeDimensions: { dimensions: { sheetId, dimension: "ROWS", startIndex: 11, endIndex: totalRow } } },
    ],
  });
  return `https://docs.google.com/spreadsheets/d/${id}/edit`;
}
