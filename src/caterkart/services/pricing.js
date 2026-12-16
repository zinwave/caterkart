// Single source of truth for all CaterKart pricing rules.
// Every screen (checkout, create-menu, subscriptions, order/track) must import
// from here so discounts, fees and commission stay uniform.

// --- Operating model: PURE FACILITATOR --------------------------------------
// CaterKart lists partner kitchens, collects the customer's requirement and
// routes it to a kitchen. From there:
//   - the KITCHEN confirms the order and finalises the price,
//   - the KITCHEN bills and collects payment from the customer directly,
//   - the KITCHEN pays CaterKart a commission on that finalised amount.
//
// CaterKart never collects the customer's money and is not the supplier of the
// food. Two consequences are load-bearing for the whole app:
//
//   1. No tax line is CaterKart's to show. Zinwave Innovations Pvt Ltd is not
//      GST-registered, and s.32(1) CGST Act bars an unregistered person from
//      collecting any amount "by way of tax" — s.76 then makes anything so
//      collected payable to the government regardless. So nothing in this app
//      displays, adds or names GST on a customer amount. The kitchen is
//      GST-registered and handles tax on its own invoice to the customer.
//
//   2. Every price here is an ESTIMATE. The kitchen sets the real number, so
//      customer-facing totals must be labelled as indicative, never as a
//      binding amount payable.
//
// Flipping this (becoming the e-commerce operator that collects and remits) is
// a registration decision, not a code decision. See docs/decisions.

// --- Payment collection kill-switch -----------------------------------------
// FALSE while CaterKart is a pure facilitator: the kitchen collects from the
// customer directly, so nothing in this app may create a Razorpay order or
// payment link. Taking the customer's money is what would make CaterKart an
// e-commerce operator collecting consideration on a supplier's behalf — which
// triggers TCS under s.52 CGST and, through s.24(x), mandatory GST registration
// with no turnover threshold. The whole payment stack is left intact behind this
// flag; flip it back to true only once the GSTIN is live and the invoicing model
// has been signed off.
export const COLLECT_CUSTOMER_PAYMENTS = false;

// --- Order lead time --------------------------------------------------------
// How far ahead a CaterBox event must be booked. The kitchen needs it to source,
// prep and pack to the customer's spec; it is an operational commitment, not a
// UI nicety, so the date picker and the validator both derive from here.
//
// It lives in this file because the number was previously hardcoded in two
// components AND in eight pieces of copy that each said "7 days" in prose.
// Changing the rule meant finding all ten, and missing one left the picker and
// the sentence beside it disagreeing.
export const ORDER_LEAD_DAYS = 5;

/** Earliest bookable event date: start of day, ORDER_LEAD_DAYS from now. */
export const getMinEventDate = () => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + ORDER_LEAD_DAYS);
  return d;
};

// --- Fees -------------------------------------------------------------------
export const PLATFORM_FEE = 0;      // ₹ platform fee charged to the customer
export const DELIVERY_FEE = 0;      // ₹ delivery charge — set by the kitchen

// --- Reusable-carrier saving (per box, by box size) -------------------------
// Returnable carriers replace disposable box/plates/cutlery, so we pass the
// saving on. Uniform across one-time orders and subscriptions.
export const CARRIER_SAVING_PER_BOX = { 3: 7, 5: 12, 8: 15 };
export const carrierSavingPerBox = (boxType) => CARRIER_SAVING_PER_BOX[Number(boxType)] || 0;

// --- Customized (co-branded) packaging surcharge (per box) ------------------
// Flat add-on for printing the host's brand / event details on every box's
// sleeve. Mutually exclusive with reusable carriers (a carrier has no sleeve).
export const CO_BRAND_PRICE = 10;

// --- Biodegradable packaging surcharge (per box) ----------------------------
// Compostable, plant-based boxes & cutlery (sugarcane bagasse + wooden cutlery)
// instead of standard disposables. Flat eco add-on, mutually exclusive with the
// other packaging choices. See the CaterKart sustainability proposal.
export const BIODEGRADABLE_PRICE = 10;

// --- Bulk discount ----------------------------------------------------------
// Auto bulk discounts are OFF for now. Discounts are negotiated by the admin
// during quote generation (a flat % or amount entered per order/subscription).
export const AUTO_BULK_DISCOUNT = false;
export const bulkDiscountPctFor = () => 0;

// --- CaterKart commission (per vendor, by product line) ---------------------
// Stored on each vendor at onboarding. This is CaterKart's only revenue: the
// kitchen owes it on the amount the kitchen finally settles with the customer.
// It is NOT charged on top to the customer and never appears on a customer
// screen.
export const commissionPctFor = (vendor, mealType) =>
  String(mealType) === 'buffet'
    ? (Number(vendor?.buffetCommissionPct) || 0)
    : (Number(vendor?.caterboxCommissionPct) || 0);

export const commissionAmount = (base, pct) =>
  Math.round((Number(base) || 0) * (Number(pct) || 0) / 100);

// --- TDS on commission (Income Tax Act s.194H) ------------------------------
// The kitchen, paying commission to CaterKart, is generally required to deduct
// TDS on it and remit that to the Income Tax Department — so the cash CaterKart
// receives is the commission NET of this. Showing it keeps a commission invoice
// reconciling against what actually lands in the bank; the credit shows up in
// CaterKart's Form 26AS. Unlike GST, TDS is deducted BY the payer, so an
// unregistered payee is unaffected — this is not a tax CaterKart collects.
// Rate and threshold to be confirmed with the CA each financial year.
export const TDS_194H_PCT = 2;
export const tdsOnCommission = (commission) =>
  Math.round((Number(commission) || 0) * TDS_194H_PCT / 100);

// --- Order economics: facilitator model -------------------------------------
// The kitchen bills and collects from the customer, and owes CaterKart a
// commission on the value CaterKart QUOTED for the order. There is no payout
// leg: money never flows through CaterKart, so nothing is "settled" to a vendor.
//
// The base is the QUOTED amount, deliberately — not whatever the kitchen ends up
// settling for. If the kitchen discounts to win or keep the customer, that is
// its own concession to absorb, and it is expected to price the commission in
// before offering one. Charging on the settled figure instead would quietly make
// CaterKart a co-funder of every negotiation it never saw.
//
// For a ₹10,000 quoted order at 10% commission:
//   quotedAmount  = ₹10,000   (what CaterKart quoted)
//   commission    = ₹1,000    (kitchen owes CaterKart, discount or no discount)
//   tds           = ₹20       (kitchen deducts under s.194H and remits)
//   netReceivable = ₹980      (cash CaterKart actually receives)
export const splitOrderEconomics = (quotedAmount, commissionPct) => {
  const Q = Math.round(Number(quotedAmount) || 0);
  const pct = Number(commissionPct) || 0;
  const commission = Math.round((Q * pct) / 100);
  const tds = tdsOnCommission(commission);
  return {
    quotedAmount: Q,
    commission,                       // CaterKart's gross revenue on this order
    tds,                              // deducted by the kitchen under s.194H
    netReceivable: commission - tds,  // cash CaterKart receives
  };
};
