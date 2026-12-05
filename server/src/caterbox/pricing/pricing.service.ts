import { Injectable } from '@nestjs/common';

/**
 * Server-authoritative pricing. Mirrors the frontend single source of truth
 * (src/caterkart/services/pricing.js) so the amount quoted on an order is
 * recomputed on the server from the order's own line-item components — never
 * trusted from a client-supplied grand total.
 *
 * Tax model: NONE. CaterKart is a pure facilitator — the partner kitchen is the
 * supplier of the food, confirms the final price, raises its own invoice
 * (charging whatever GST it is required to) and collects from the customer
 * directly. Zinwave Innovations Pvt Ltd is not GST-registered, and s.32(1) CGST
 * Act bars an unregistered person from collecting any amount by way of tax, so
 * no tax is added to or named on any amount computed here. The total this
 * returns is an estimate CaterKart quotes, not a tax-inclusive amount payable.
 *
 * Platform & delivery fees are ₹0. The admin's negotiated discount comes off
 * the total.
 */
export const PLATFORM_FEE = 0;
export const DELIVERY_FEE = 0;

/**
 * Payment-collection kill-switch — mirrors COLLECT_CUSTOMER_PAYMENTS in
 * src/caterkart/services/pricing.js.
 *
 * FALSE while CaterKart is a pure facilitator. Collecting the customer's money
 * is what would make CaterKart an e-commerce operator collecting consideration
 * on a supplier's behalf, which triggers TCS under s.52 CGST and, through
 * s.24(x), mandatory GST registration with no turnover threshold. The browser
 * hides and guards every entry point; this is the authoritative refusal, so a
 * stale bundle or a hand-rolled request cannot open a payment either.
 *
 * Flip to true only once the GSTIN is live and the invoicing model is signed off
 * — and flip the frontend constant in the same change.
 */
export const COLLECT_CUSTOMER_PAYMENTS = false;

export interface OrderPricing {
  foodNet: number;
  serviceNet: number;
  subtotal: number;
  platformFee: number;
  deliveryFee: number;
  adminDiscount: number;
  total: number; // the estimate quoted to the customer
  computedAt: string;
}

const r = (n: any): number => Math.round(Number(n) || 0);

@Injectable()
export class PricingService {
  /**
   * Recompute the authoritative quote for an order from its `price._numeric`
   * component breakdown + adminDiscount. The total is derived here (not read
   * from the client's `finalPrice`), so tampering with the aggregate total has
   * no effect.
   *
   * `trustFinal` is set ONLY on staff-authenticated updates: a logged-in admin
   * may edit line items (which can leave the component fields stale while the
   * recomputed `finalPrice` stays correct), so we honour their confirmed total.
   * It is never set on the customer create path, where the components are the
   * tamper-proof source of truth.
   */
  computeOrderPricing(order: any, opts: { trustFinal?: boolean } = {}): OrderPricing {
    const num = order?.price?._numeric || {};

    const foodTotal = r(num.totalFoodPrice);
    const foodDiscount = r(num.foodDiscount); // already includes carrier saving
    const serviceCharge = r(num.serviceCharge);
    const serviceDiscount = r(num.serviceDiscount);

    const foodNet = Math.max(0, foodTotal - foodDiscount);
    const serviceNet = Math.max(0, serviceCharge - serviceDiscount);
    const subtotal = foodNet + serviceNet;
    const liveTotal = subtotal + PLATFORM_FEE + DELIVERY_FEE;

    const adminDiscount = Math.max(0, r(order?.adminDiscount));
    let total = Math.max(0, liveTotal - adminDiscount);

    // On a trusted staff edit, the admin's recomputed finalPrice wins (it already
    // nets out the negotiated discount and reflects any item edits).
    if (opts.trustFinal) {
      const finalPrice = r(num.finalPrice);
      if (finalPrice > 0) total = finalPrice;
    }

    return {
      foodNet,
      serviceNet,
      subtotal,
      platformFee: PLATFORM_FEE,
      deliveryFee: DELIVERY_FEE,
      adminDiscount,
      total,
      computedAt: new Date().toISOString(),
    };
  }
}
