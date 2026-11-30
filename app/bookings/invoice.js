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
