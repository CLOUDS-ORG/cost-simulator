import { idr } from "./costing";

// Plain-language guide for an Accounting person: what is wrong with a booking and what to edit.
// Each item: { level: "bad" | "warn", title, why, fix, href?, hrefLabel? }

const CATALOG = { href: "/cost-simulator", hrefLabel: "Open Cost simulator > Catalog" };

function lineGuide(l, b) {
  const edit = { href: `/bookings?edit=${b.id}`, hrefLabel: "Open this booking" };
  const both = { ...CATALOG, href2: edit.href, hrefLabel2: "Open this booking" }; // fix may be in the catalog or in a misspelled booking field
  const lbl = l.label;
  if (l.status === "missing") {
    switch (l.category) {
      case "Fast boat":
        return {
          level: "bad",
          title: `Fast boat has no price: ${lbl}`,
          why: l.caption,
          fix: "Open the booking and check the boat names (Sanur / Panida boat). They must contain a known vendor (e.g. Maruti, Sanjaya, Eka Jaya). If the vendor is right, add its ticket to the Fast boat list in the Catalog (e.g. “Maruti Return Ticket”).",
          ...both,
        };
      case "Snorkeling":
        return { level: "bad", title: `Snorkeling has no price: ${lbl}`, why: l.caption, fix: "Add the missing private snorkeling item to the Dive/Snorkeling list in the Catalog. Name it exactly like “Ocean 4 Place” (vendor + number + Place).", ...CATALOG };
      case "Lunch":
        return { level: "bad", title: `Lunch has no price: ${lbl}`, why: l.caption, fix: "Add this restaurant’s lunch rate to the Restaurant list in the Catalog, or fix the restaurant name in the booking if it is misspelled.", ...both };
      case "Guide":
      case "Extras":
        return { level: "bad", title: `${l.category} has no price: ${lbl}`, why: l.caption, fix: "Add the missing item to the Inclusion list in the Catalog (name it the same as in the message).", ...CATALOG };
      case "Bali transfer":
        return /Hotel not entered/.test(l.caption)
          ? { level: "bad", title: "Hotel transfer cannot be priced", why: "The booking says a hotel transfer is included but no hotel is entered.", fix: "Open the booking and fill in the Hotel (and pick-up time). Cost updates by itself.", ...edit }
          : /area not set/i.test(l.caption)
            ? { level: "bad", title: `Hotel area unknown: ${lbl}`, why: l.caption, fix: "Open “Show hotel areas” on this page and choose the area for this hotel.", anchor: "areas" }
            : { level: "bad", title: `Transfer rate missing: ${lbl}`, why: l.caption, fix: "Add the “<Area> Transfer” price to the Transport list in the Catalog.", ...CATALOG };
      case "Car Nusa Penida":
        return { level: "bad", title: `Island car has no price`, why: l.caption, fix: "Add the car item (West / East / Combination car transport) to the Car list in the Catalog.", ...CATALOG };
      default:
        return { level: "bad", title: `No price for ${lbl}`, why: l.caption, fix: "Add a matching item to the Catalog.", ...CATALOG };
    }
  }
  // guess
  switch (l.category) {
    case "Bali transfer":
      return { level: "warn", title: `Hotel area only guessed: ${lbl}`, why: "The area was guessed from the hotel name, so the transfer price may be wrong.", fix: "Open “Show hotel areas” on this page and confirm the area for this hotel (amber = not confirmed).", anchor: "areas" };
    case "Guide":
      return { level: "warn", title: "Guide not assigned yet", why: "No guide name on the booking, so 1 guide day was assumed.", fix: "Assign the guide in the booking (Guide field). If the agent brings their own guide, type “Guide Agent” so no cost is added.", ...edit };
    case "Lunch":
      return { level: "warn", title: `Lunch price guessed: ${lbl}`, why: "The restaurant has several menus (for example 50k / 100k) and the booking does not say which one, so the first one was used.", fix: "Open the booking and choose the Lunch menu (price) in the dropdown under Lunch vendor.", ...edit };
    case "Fast boat":
      return { level: "warn", title: `Fast boat ticket type guessed: ${lbl}`, why: "The catalog has no ticket of the exact type (return / one way), so the other type was used.", fix: "Add the exact ticket type to the Fast boat list in the Catalog, or check that the boat times in the booking are right.", ...CATALOG };
    case "Snorkeling":
      return { level: "warn", title: `Snorkeling vendor/places guessed: ${lbl}`, why: "The booking does not say which vendor or how many places, so Ocean / 4 places was assumed.", fix: "Write the vendor (Wonderland, Elite, Ocean) and the number of places in the package or inclusions.", ...edit };
    default:
      return { level: "warn", title: `Please check: ${lbl}`, why: "A default price was used because the booking did not say enough.", fix: "Check the booking details and the catalog item used.", ...edit };
  }
}

export function guideFor({ b, cost, sale, crc, profit }) {
  const out = [];
  if (b.status === "Cancelled") return out;
  for (const l of cost.lines) if (l.status !== "ok") out.push(lineGuide(l, b));
  if (cost.lines.length === 0) {
    out.push({ level: "warn", title: "Nothing to cost", why: "No package, boat, lunch or inclusions on this booking.", fix: "Open the booking and fill in the package and inclusions.", href: `/bookings?edit=${b.id}`, hrefLabel: "Open this booking" });
  }
  if (sale.price === null) {
    out.push({ level: "warn", title: "No sale price yet", why: "There is no price from a quote or from contract rates (CR) for this booking.", fix: "Type the amount the guest/agent pays in the Sale price column. You need this before making an invoice." });
  } else if (sale.source === "quote") {
    out.push({ level: "warn", title: "Sale price comes from the quote", why: "It is the quote’s calculated price, not an amount you entered.", fix: "If the real agreed price is different, type it in the Sale price column." });
  }
  if (crc && crc.state !== "ok") {
    const below = crc.state === "below";
    out.push({
      level: below ? "bad" : "warn",
      title: `${below ? "Below" : "Above"} contract rate by ${idr(Math.abs(crc.diff))}`,
      why: `Contract rate: ${idr(crc.perPax)} per pax × ${b.pax} = ${idr(crc.total)}. Sale price is ${idr(sale.price)}.`,
      fix: below ? "Check if the agent got a discount that was not agreed, or if the sale price was typed wrongly." : "Check the sale price typed, or whether extras were charged on top of the contract rate. If the contract rate is outdated, update it in Contract rates.",
      href: "/bookings/rates",
      hrefLabel: "Open Contract rates",
    });
  }
  if (profit !== null && cost.missing === 0) {
    if (profit < 0) out.push({ level: "bad", title: `Loss of ${idr(Math.abs(profit))}`, why: `Cost ${idr(cost.total)} is higher than the sale price ${idr(sale.price)}.`, fix: "Check the sale price first, then the cost lines above (a wrong boat, car or lunch). If both are right, tell the owner: this booking loses money." });
    else if (sale.price > 0 && profit / sale.price < 0.1) out.push({ level: "warn", title: `Very low margin (${Math.round((profit / sale.price) * 100)}%)`, why: `Profit is only ${idr(profit)} on a sale of ${idr(sale.price)}.`, fix: "Check the sale price and the cost lines. Normal margin is around 20%." });
  } else if (profit !== null && cost.missing > 0) {
    out.push({ level: "warn", title: "Profit is not reliable yet", why: `${cost.missing} cost line(s) have no price, so the cost is too low and the profit looks better than it is.`, fix: "Fix the red items above first." });
  }
  return out.sort((a, z) => Number(z.level === "bad") - Number(a.level === "bad"));
}
