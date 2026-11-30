// Invoice helpers for the Accounting tab: number hints, amount in words, XLSX and PDF (print) output.
// Layout follows Alam Bali Santhi's own invoice sheet. The invoice number is always typed by the user.

export const COMPANY = {
  name: "PT. ALAM BALI SANTHI",
  address: "Jl.Bypass Ngurah Rai No.21 Sanur, Bali – Indonesia",
  contact: "Email : info@alambalisanthi.com | Phone 0853 8338 3557",
  bank: "PT BANK NEGARA INDONESIA (PERSERO) TBK",
  account: "1751987094",
  accountName: "PT.ALAM BALI SANTHI",
};

const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// "/XI/ABS/2026" for an ISO date. The user types the number in front of it.
export function numberSuffix(iso) {
  const [y, m] = iso.split("-").map(Number);
  return `/${ROMAN[m - 1]}/ABS/${y}`;
}

// 2026-11-30 -> 30-Nov-26
export function invoiceDate(iso) {
  const [y, m, d] = iso.split("-").map(Number);
  return `${String(d).padStart(2, "0")}-${MON[m - 1]}-${String(y).slice(2)}`;
}

const ONES = ["", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"];
const TENS = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];

function below1000(n) {
  const parts = [];
  if (n >= 100) {
    parts.push(`${ONES[Math.floor(n / 100)]} hundred`);
    n %= 100;
  }
  if (n >= 20) {
    parts.push(TENS[Math.floor(n / 10)] + (n % 10 ? `-${ONES[n % 10]}` : ""));
  } else if (n > 0) parts.push(ONES[n]);
  return parts.join(" ");
}

export function amountInWords(amount) {
  let n = Math.round(Number(amount) || 0);
  if (n === 0) return "# zero rupiah #";
  const units = [[1e9, "billion"], [1e6, "million"], [1e3, "thousand"], [1, ""]];
  const parts = [];
  for (const [size, label] of units) {
    const chunk = Math.floor(n / size);
    if (chunk > 0) {
      parts.push(`${below1000(chunk)}${label ? ` ${label}` : ""}`);
      n -= chunk * size;
    }
  }
  const text = parts.join(" ");
  return `# ${text.charAt(0).toUpperCase()}${text.slice(1)} rupiah #`;
}

// Rows for one invoice from the bookings picked on screen. Description and Ref. No. stay editable in the dialog.
export function rowsFromBookings(picked) {
  return picked.map(({ b, sale }) => {
    const names = (b.guest_names || []).filter(Boolean);
    const total = Math.round(sale.price ?? 0);
    const pax = Number(b.pax) || 1;
    return {
      id: b.id,
      ref: "",
      date: b.activity_date,
      guests: names.map((n, i) => (i === 0 && names.length ? `${n} (TL)` : n)).join("\n"),
      qty: pax,
      description: [b.package, b.agent].filter(Boolean).join(" ").toUpperCase(),
      price: Math.round(total / pax),
      total,
    };
  });
}

export const invoiceTotal = (rows) => rows.reduce((s, r) => s + (Number(r.total) || 0), 0);

const num = (n) => Number(n || 0).toLocaleString("en-US");

async function logoBase64() {
  try {
    const res = await fetch("/abs-logo.png");
    if (!res.ok) return null;
    const buf = await res.arrayBuffer();
    let bin = "";
    new Uint8Array(buf).forEach((b) => (bin += String.fromCharCode(b)));
    return btoa(bin);
  } catch {
    return null;
  }
}

function download(blob, name) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

export const fileName = (inv, ext) => `Invoice ${inv.number.replaceAll("/", "-")} ${inv.billTo.split("\n")[0]}.${ext}`.replace(/[\\:*?"<>|]/g, "");

// inv = { number, date (ISO), billTo, rows }
export async function downloadXlsx(inv) {
  const ExcelJS = (await import("exceljs")).default;
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet("Invoice", { pageSetup: { paperSize: 9, orientation: "portrait", fitToPage: true, fitToWidth: 1, fitToHeight: 0 } });
  ws.columns = [{ width: 12 }, { width: 12 }, { width: 28 }, { width: 6 }, { width: 6 }, { width: 38 }, { width: 16 }, { width: 18 }];
  const thin = { style: "thin", color: { argb: "FF999999" } };
  const box = { top: thin, bottom: thin, left: thin, right: thin };

  const logo = await logoBase64();
  if (logo) {
    const id = wb.addImage({ base64: logo, extension: "png" });
    ws.addImage(id, { tl: { col: 0, row: 0 }, ext: { width: 190, height: 62 } });
  }
  const put = (cell, value, opts = {}) => {
    const c = ws.getCell(cell);
    c.value = value;
    c.font = { name: "Arial", size: opts.size || 10, bold: !!opts.bold };
    c.alignment = { vertical: "middle", horizontal: opts.align || "left", wrapText: !!opts.wrap };
    return c;
  };
  put("F1", COMPANY.name, { bold: true, size: 13 });
  put("F2", COMPANY.address);
  put("F3", COMPANY.contact);
  ws.getRow(1).height = 22;
  ws.getRow(4).height = 10;

  put("A5", "INVOICE", { bold: true, size: 16 });
  put("A7", "Bill To", { bold: true });
  put("A8", inv.billTo, { wrap: true });
  ws.mergeCells("A8:C10");
  put("F7", "Invoice No.", { bold: true });
  put("G7", inv.number);
  put("F8", "From", { bold: true });
  put("G8", COMPANY.name);
  put("F9", "Date", { bold: true });
  put("G9", invoiceDate(inv.date));

  const head = 12;
  ["Ref. No.", "Date", "Guest Name", "Qty", "", "Description", "Price (IDR)", "Total (IDR)"].forEach((t, i) => {
    const c = ws.getCell(head, i + 1);
    c.value = t;
    c.font = { name: "Arial", size: 10, bold: true };
    c.alignment = { horizontal: "center", vertical: "middle" };
    c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFE6F2F1" } };
    c.border = box;
  });
  ws.mergeCells(head, 4, head, 5);

  let r = head + 1;
  for (const row of inv.rows) {
    const lines = String(row.guests || "").split("\n").length;
    ws.getRow(r).height = Math.max(18, lines * 14);
    const set = (col, v, o = {}) => {
      const c = ws.getCell(r, col);
      c.value = v;
      c.font = { name: "Arial", size: 10 };
      c.alignment = { vertical: "top", horizontal: o.align || "left", wrapText: true };
      c.border = box;
      if (o.fmt) c.numFmt = o.fmt;
    };
    set(1, row.ref);
    set(2, invoiceDate(row.date), { align: "center" });
    set(3, row.guests);
    set(4, Number(row.qty) || 0, { align: "center" });
    set(5, "pax", { align: "center" });
    set(6, row.description);
    set(7, Number(row.price) || 0, { align: "right", fmt: "#,##0" });
    set(8, Number(row.total) || 0, { align: "right", fmt: "#,##0" });
    r += 1;
  }
  const total = invoiceTotal(inv.rows);
  put(`G${r}`, "Total", { bold: true, align: "right" });
  const t = put(`H${r}`, total, { bold: true, align: "right" });
  t.numFmt = "#,##0";
  t.border = box;
  r += 2;
  put(`A${r}`, `Amount in words : ${amountInWords(total)}`, { bold: true });
  r += 3;
  put(`A${r}`, "Sincerely,");
  put(`A${r + 1}`, COMPANY.name, { bold: true });
  put(`F${r}`, `Bank Name: ${COMPANY.bank}`);
  put(`F${r + 1}`, `Account No. ${COMPANY.account}`);
  put(`F${r + 2}`, `Account Name ${COMPANY.accountName}`);

  const buf = await wb.xlsx.writeBuffer();
  download(new Blob([buf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }), fileName(inv, "xlsx"));
}

const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

// PDF: opens the invoice as a clean A4 page in a new window and starts the print dialog (choose "Save as PDF").
export function printPdf(inv) {
  const total = invoiceTotal(inv.rows);
  const body = inv.rows
    .map(
      (r) => `<tr><td>${esc(r.ref)}</td><td class="c">${esc(invoiceDate(r.date))}</td><td>${esc(r.guests).replaceAll("\n", "<br>")}</td>
      <td class="c">${esc(r.qty)} pax</td><td>${esc(r.description)}</td><td class="r">${num(r.price)}</td><td class="r">${num(r.total)}</td></tr>`,
    )
    .join("");
  const html = `<!doctype html><html><head><meta charset="utf-8"><title>${esc(fileName(inv, "pdf").replace(/\.pdf$/, ""))}</title>
<style>
 @page{size:A4;margin:14mm}
 body{font-family:Arial,Helvetica,sans-serif;font-size:11px;color:#111}
 .top{display:flex;justify-content:space-between;align-items:flex-start}
 .top img{height:62px}.co{text-align:right}.co b{font-size:14px}
 h1{font-size:20px;margin:18px 0 10px}
 .meta{display:flex;justify-content:space-between;margin-bottom:14px}
 .meta div{line-height:1.6;white-space:pre-line}
 table{width:100%;border-collapse:collapse}
 th,td{border:1px solid #999;padding:5px 6px;vertical-align:top}
 th{background:#e6f2f1}.c{text-align:center}.r{text-align:right;white-space:nowrap}
 .tot td{font-weight:bold;border:none}.tot td.r{border:1px solid #999}
 .words{margin:14px 0;font-weight:bold}
 .foot{display:flex;justify-content:space-between;margin-top:26px;line-height:1.6}
</style></head><body>
<div class="top"><img src="${location.origin}/abs-logo.png" alt=""><div class="co"><b>${esc(COMPANY.name)}</b><br>${esc(COMPANY.address)}<br>${esc(COMPANY.contact)}</div></div>
<h1>INVOICE</h1>
<div class="meta"><div><b>Bill To</b>\n${esc(inv.billTo)}</div><div><b>Invoice No.</b> ${esc(inv.number)}\n<b>From</b> ${esc(COMPANY.name)}\n<b>Date</b> ${esc(invoiceDate(inv.date))}</div></div>
<table><thead><tr><th>Ref. No.</th><th>Date</th><th>Guest Name</th><th>Qty</th><th>Description</th><th>Price (IDR)</th><th>Total (IDR)</th></tr></thead>
<tbody>${body}<tr class="tot"><td colspan="5"></td><td class="r">Total</td><td class="r">${num(total)}</td></tr></tbody></table>
<div class="words">Amount in words : ${esc(amountInWords(total))}</div>
<div class="foot"><div>Sincerely,<br><b>${esc(COMPANY.name)}</b></div>
<div>Bank Name: ${esc(COMPANY.bank)}<br>Account No. ${esc(COMPANY.account)}<br>Account Name ${esc(COMPANY.accountName)}</div></div>
<script>window.onload=function(){setTimeout(function(){window.print()},400)}</script>
</body></html>`;
  const w = window.open("", "_blank");
  if (!w) return false;
  w.document.open();
  w.document.write(html);
  w.document.close();
  return true;
}
