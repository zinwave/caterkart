// Customer- and vendor-facing document builders for CaterKart.
//
// Model: PURE FACILITATOR (see services/pricing.js for the full note).
//   - The partner kitchen is the supplier of the food. It confirms the order,
//     finalises the price, raises its OWN invoice to the customer and collects
//     payment directly. Any GST on the food is the kitchen's to charge, remit
//     and show on that invoice.
//   - CaterKart's only document to a customer is a non-tax ORDER SUMMARY: a
//     record of what was ordered, carrying no tax line and no GSTIN.
//   - CaterKart's only revenue document is a COMMISSION INVOICE to the kitchen.
//     Zinwave Innovations Pvt Ltd is not GST-registered, so that invoice
//     charges no GST — s.32(1) CGST Act bars an unregistered person from
//     collecting any amount by way of tax. It is a plain invoice, not a tax
//     invoice, and the kitchen cannot claim input credit on it.
//
// There is deliberately no payout statement here. Money never flows through
// CaterKart, so there is nothing to settle to a vendor; the only cash leg is
// the kitchen paying CaterKart its commission.

import { COMPANY, CONTACT, formattedAddress } from "../../lib/company";
import { splitOrderEconomics, TDS_194H_PCT } from "./pricing";

const round = (n) => Math.round(Number(n) || 0);
const num = (v) => {
  const n = Number(String(v ?? "").replace(/[^0-9.-]/g, ""));
  return Number.isFinite(n) ? n : 0;
};

// --- CaterKart's own identity ----------------------------------------------
// Sourced from lib/company.ts so the registered name and address cannot drift
// between the footer, the contact page and a document someone keeps. No GSTIN
// field: there is no registration to print, and a placeholder on a document is
// worse than its absence.
export const ISSUER = {
  brand: COMPANY.brand,
  legalName: COMPANY.legalName,
  address: formattedAddress(),
  state: COMPANY.address.state,
  phone: CONTACT.phoneDisplay,
  email: CONTACT.supportEmail,
  website: "caterkart.in",
};

// Indian-format amount in words (expected on an invoice).
const ones = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten",
  "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"];
const tens = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];
const twoDigit = (x) => (x < 20 ? ones[x] : tens[Math.floor(x / 10)] + (x % 10 ? " " + ones[x % 10] : ""));
const threeDigit = (x) =>
  x >= 100 ? ones[Math.floor(x / 100)] + " Hundred" + (x % 100 ? " " + twoDigit(x % 100) : "") : twoDigit(x);
export function amountInWords(value) {
  let n = round(value);
  if (n <= 0) return "Rupees Zero Only";
  let out = "";
  const crore = Math.floor(n / 10000000); n %= 10000000;
  const lakh = Math.floor(n / 100000); n %= 100000;
  const thousand = Math.floor(n / 1000); n %= 1000;
  if (crore) out += threeDigit(crore) + " Crore ";
  if (lakh) out += twoDigit(lakh) + " Lakh ";
  if (thousand) out += twoDigit(thousand) + " Thousand ";
  if (n) out += threeDigit(n);
  return `Rupees ${out.trim()} Only`;
}

// Financial year string (Apr–Mar) for document numbering.
const fyOf = (d) => {
  const dt = d ? new Date(d) : new Date();
  const y = dt.getFullYear();
  const start = dt.getMonth() >= 3 ? y : y - 1; // Apr = month 3
  return `${String(start).slice(-2)}-${String(start + 1).slice(-2)}`;
};

// Display document number. NOTE: the canonical, gap-free sequential number is
// assigned server-side per FY — prefer the backend's value when present; this
// is a deterministic fallback for display/preview.
const deriveDocNo = (kind, o) => {
  const tail = String(o.orderNumber || o._id || "").replace(/[^A-Za-z0-9]/g, "").slice(-6).toUpperCase();
  return `CK/${fyOf(o.date || o.createdDate)}/${kind}-${tail || "000000"}`;
};

const lineOf = (m) => {
  const qty = Number(m.quantity || 0);
  const unit = m.unitPrice != null ? Number(m.unitPrice) : (m.price && qty ? Number(m.price) / qty : 0);
  return m.discountedPrice != null ? Number(m.discountedPrice) : unit * qty;
};

/**
 * The standing disclosure on every customer-facing document.
 *
 * It has to say three things, because all three are true and the customer's
 * rights depend on them: who they are actually buying from, that the amount is
 * the kitchen's to finalise, and that this paper is not a tax invoice. The
 * Consumer Protection (E-Commerce) Rules also require a marketplace to identify
 * the seller, which is why the kitchen is named rather than implied.
 */
const customerNote = (kitchenName) => {
  const who = kitchenName || "Your partner kitchen";
  return `This is an order summary from ${COMPANY.brand}, not a tax invoice and not a demand for payment. `
    + `${who} prepares and supplies this order, confirms the final price, raises its own invoice `
    + `(including any GST it is required to charge) and collects payment from you directly. `
    + `${COMPANY.brand} is a facilitator and does not collect payment for this order.`;
};

// --- Customer order summary (NOT a tax invoice) ----------------------------
// `opts`: { vendorProfile, docNo, issuedAt }
export function buildOrderSummary(rawOrder, opts = {}) {
  const o = (rawOrder && rawOrder.order) || rawOrder || {};
  const price = o.price || {};
  const total = (price._numeric && typeof price._numeric.finalPrice === "number")
    ? price._numeric.finalPrice
    : num(price.finalPrice);

  const menu = Array.isArray(o.menu_sections) ? o.menu_sections : [];
  const services = Array.isArray(o.services) ? o.services : [];
  const lines = [
    ...menu.map((m) => ({ name: m.name || "Item", qty: Number(m.quantity || 0) || null, amount: round(lineOf(m)) })),
    ...services.map((s) => ({
      name: s.title || "Service",
      qty: s.extraInfo?.plates || null,
      amount: s.price != null ? round(num(s.price)) : null,
    })),
  ].filter((l) => l.name);

  const cust = o.customerData || o.customer || {};
  const vp = opts.vendorProfile || {};
  const kitchenName = o.vendor || vp.name || "";

  const diet = o.dietConfig || {};
  const guestsText = diet.dietMode === "veg+nonveg"
    ? `${Number(diet.vegGuests || 0)} veg · ${Number(diet.nonVegGuests || 0)} non-veg`
    : (o.people != null ? `${o.people} guests` : "");

  return {
    kind: "order-summary",
    docTitle: "Order Summary",
    docNo: o.summaryNo || opts.docNo || deriveDocNo("ORD", o),
    docDate: opts.issuedAt || o.date || o.createdDate || null,
    refNo: o.orderNumber || o._id || "",

    // Named so the customer knows who they are contracting with and paying.
    supplier: {
      label: "Prepared & billed by",
      name: kitchenName || "Partner kitchen",
      gstin: vp.gstin || "",
      fssai: vp.fssaiNumber || "",
      address: vp.address || "",
      state: vp.state || COMPANY.address.state,
    },
    issuer: ISSUER,

    recipient: {
      label: "Ordered by",
      name: cust.name || "Customer",
      phone: cust.phone || "",
      address: [cust.address, cust.area].filter(Boolean).join(", "),
      pincode: cust.pincode || o.pincode || "",
    },

    meta: { eventType: o.eventType || "Order", eventDate: o.date || "", guestsText },
    lines,

    totalLabel: "Estimated order total",
    total: round(total),
    amountWords: amountInWords(total),
    note: customerNote(kitchenName),
  };
}

// --- Customer weekly subscription summary (NOT a tax invoice) --------------
// `week`: { number, from, to, amountTotal, lines: [{name, qty, amount}] }
export function buildSubscriptionWeekSummary(sub = {}, week = {}, opts = {}) {
  const total = round(week.amountTotal || 0);
  const vp = opts.vendorProfile || {};
  const kitchenName = opts.vendorName || vp.name || "";

  return {
    kind: "subscription-week-summary",
    docTitle: "Weekly Order Summary",
    docNo: opts.docNo
      || `CK/${fyOf(week.to || week.from)}/SUB-${String(sub._id || "").slice(-6).toUpperCase()}`
         + `-W${String(week.number || "").replace(/\D/g, "")}`,
    docDate: opts.issuedAt || week.to || null,
    refNo: sub._id || "",

    supplier: {
      label: "Prepared & billed by",
      name: kitchenName || "Partner kitchen",
      gstin: vp.gstin || "",
      fssai: vp.fssaiNumber || "",
      address: vp.address || "",
      state: vp.state || COMPANY.address.state,
    },
    issuer: ISSUER,

    recipient: {
      label: "Ordered by",
      name: sub.contactName || "Customer",
      phone: sub.phone || "",
      address: [sub.organisation, sub.area].filter(Boolean).join(", "),
      pincode: sub.pincode || "",
    },

    meta: {
      eventType: "CaterBox subscription",
      period: week.from && week.to ? `${week.from} – ${week.to}` : (week.number ? `Week ${week.number}` : ""),
      guestsText: sub.totalMeals ? `${sub.totalMeals} meals / delivery` : "",
    },
    lines: Array.isArray(week.lines) ? week.lines : [],

    totalLabel: "Week total",
    total,
    amountWords: amountInWords(total),
    note: customerNote(kitchenName),
  };
}

// --- Commission invoice (CaterKart -> kitchen, NO GST) ---------------------
// CaterKart's revenue document: commission on the value CaterKart QUOTED for the
// order, before any discount the kitchen negotiated with the customer. A
// discount is the kitchen's own concession and the kitchen absorbs it, so the
// commission does not move with it. No tax is charged — CaterKart is not
// registered — so the invoice shows the commission, the TDS the kitchen is
// expected to deduct under s.194H, and the net it should transfer.
// `opts`: { base (quoted order value), pct, vendor:{name,gstin,address,state},
//           refNo, docNo, issuedAt }
export function buildCommissionInvoice(opts = {}) {
  const base = round(opts.base || 0);
  const pct = Number(opts.pct) || 0;
  const ec = splitOrderEconomics(base, pct);
  const v = opts.vendor || {};

  return {
    kind: "commission",
    docTitle: "Commission Invoice",
    docNo: opts.docNo
      || `CK/${fyOf(opts.issuedAt)}/COM-${String(opts.refNo || "").replace(/[^A-Za-z0-9]/g, "").slice(-6).toUpperCase()}`,
    docDate: opts.issuedAt || null,
    refNo: opts.refNo || "",

    // CaterKart supplies the facilitation service and raises this invoice.
    supplier: { label: "From", name: ISSUER.legalName, address: ISSUER.address, state: ISSUER.state },
    issuer: ISSUER,

    // The kitchen owes the commission.
    recipient: {
      label: "Billed to (partner kitchen)",
      name: v.name || "Partner kitchen",
      gstin: v.gstin || "",
      address: v.address || "",
      state: v.state || COMPANY.address.state,
    },

    meta: { eventType: "Platform commission", period: opts.refNo ? `Order ${opts.refNo}` : "" },
    lines: [{
      name: `Facilitation commission @ ${pct}% on quoted order value `
        + `(₹${ec.quotedAmount.toLocaleString("en-IN")})`,
      qty: null,
      amount: ec.commission,
    }],

    subtotalLabel: "Commission",
    subtotal: ec.commission,
    deductions: ec.tds > 0
      ? [{ name: `Less: TDS u/s 194H @ ${TDS_194H_PCT}% (deducted & remitted by you)`, amount: ec.tds }]
      : [],
    totalLabel: "Net amount payable",
    total: ec.netReceivable,
    amountWords: amountInWords(ec.netReceivable),
    note: `No GST has been charged on this invoice: ${COMPANY.legalName} is not registered under GST, `
      + `so this is an invoice and not a tax invoice, and no input tax credit arises on it. `
      + `Please deduct TDS under s.194H where applicable and remit the net amount. `
      + `Commission is charged on the order value quoted through ${COMPANY.brand}, before any `
      + `discount you negotiated with the customer; ${COMPANY.brand} collects nothing from the `
      + `customer directly.`,
  };
}
