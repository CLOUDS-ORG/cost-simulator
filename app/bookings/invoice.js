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

export const fileName = (inv) => `Invoice ${inv.number.replaceAll("/", "-")} ${inv.billTo.split("\n")[0]}`.replace(/[\\:*?"<>|]/g, "");

const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const money = (n) => (Number(n) || 0).toLocaleString("en-US");

// Opens the invoice as a clean A4 page in a new window and goes straight to the print dialog ("Save as PDF").
// Same layout as the Google Sheet. The window title becomes the suggested PDF file name.
// Call it from a click handler, otherwise the browser blocks the new window. Returns false when it was blocked.
export function printInvoice(inv) {
  const total = invoiceTotal(inv.rows);
  const rows = inv.rows
    .map(
      (r) => `<tr>
        <td class="c">${esc(r.ref)}</td>
        <td class="c">${esc(invoiceDate(r.date))}</td>
        <td>${esc(r.guests).replace(/\n/g, "<br>")}</td>
        <td class="c">${esc(Number(r.qty) || 0)} pax</td>
        <td>${esc(r.description)}</td>
        <td class="r">${money(r.price)}</td>
        <td class="r">${money(r.total)}</td>
      </tr>`
    )
    .join("");
  const html = `<!doctype html><html><head><meta charset="utf-8"><title>${esc(fileName(inv))}</title>
<style>
  @page { size: A4; margin: 14mm 14mm 16mm; }
  * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  body { margin: 0; font-family: Arial, Helvetica, sans-serif; font-size: 11px; color: #111; }
  .head { display: flex; justify-content: space-between; align-items: center; gap: 16px; }
  .head img { height: 70px; width: auto; }
  .co { text-align: right; line-height: 1.5; }
  .co b { font-size: 14px; }
  h1 { font-size: 20px; margin: 22px 0 14px; letter-spacing: 1px; }
  .meta { display: flex; justify-content: space-between; gap: 24px; margin-bottom: 18px; line-height: 1.6; }
  .meta .l { white-space: pre-line; }
  .meta table td { padding: 1px 0; }
  .meta table td:first-child { font-weight: 700; padding-right: 18px; }
  table.items { width: 100%; border-collapse: collapse; }
  table.items th, table.items td { border: 1px solid #999; padding: 5px 6px; vertical-align: top; }
  table.items th { background: #e6f2f2; text-align: center; }
  table.items tr { break-inside: avoid; }
  .c { text-align: center; } .r { text-align: right; white-space: nowrap; }
  .tot td { font-weight: 700; }
  .words { margin-top: 12px; font-weight: 700; }
  .foot { display: flex; justify-content: space-between; gap: 24px; margin-top: 26px; line-height: 1.6; break-inside: avoid; }
  .sig { min-height: 90px; }
</style></head><body>
  <div class="head">
    <img src="${location.origin}/abs-logo-new.png" alt="Alam Bali Santhi">
    <div class="co"><b>${esc(COMPANY.name)}</b><br>${esc(COMPANY.address)}<br>${esc(COMPANY.contact)}</div>
  </div>
  <h1>INVOICE</h1>
  <div class="meta">
    <div><b>Bill To</b><div class="l">${esc(inv.billTo)}</div></div>
    <table>
      <tr><td>Invoice No.</td><td>${esc(inv.number)}</td></tr>
      <tr><td>From</td><td>${esc(COMPANY.name)}</td></tr>
      <tr><td>Date</td><td>${esc(invoiceDate(inv.date))}</td></tr>
    </table>
  </div>
  <table class="items">
    <thead><tr><th>Ref. No.</th><th>Date</th><th>Guest Name</th><th>Qty</th><th>Description</th><th>Price (IDR)</th><th>Total (IDR)</th></tr></thead>
    <tbody>${rows}
      <tr class="tot"><td colspan="5" style="border:0"></td><td class="r">Total</td><td class="r">${money(total)}</td></tr>
    </tbody>
  </table>
  <div class="words">Amount in words : ${esc(amountInWords(total))}</div>
  <div class="foot">
    <div class="sig">Sincerely,<br><br><br><br>${esc(COMPANY.name)}</div>
    <div>Bank Name: ${esc(COMPANY.bank)}<br>Account No. ${esc(COMPANY.account)}<br>Account Name ${esc(COMPANY.accountName)}</div>
  </div>
</body></html>`;
  const w = window.open("", "_blank");
  if (!w) return false;
  w.document.open();
  w.document.write(html);
  w.document.close();
  // Print once the logo has loaded (or failed), so it is not missing from the PDF.
  const img = w.document.images[0];
  const go = () => setTimeout(() => w.print(), 150);
  if (!img || img.complete) go();
  else {
    img.onload = go;
    img.onerror = go;
  }
  return true;
}
