// src/components/pricing/index.jsx
import React from "react";
import { FaGift } from "react-icons/fa";
import { toINR } from "../../utils/util";
import { PLATFORM_FEE, DELIVERY_FEE } from "../../services/pricing";
import "./styles.scss";

const safeNumber = (v) => {
  if (v === null || v === undefined || v === "") return 0;
  if (typeof v === "number") return v;
  if (typeof v === "string") {
    const cleaned = v.replace(/[^\d.-]/g, "");
    const n = Number(cleaned);
    return Number.isFinite(n) ? n : 0;
  }
  return 0;
};

const looksFormatted = (v) => (typeof v === "string" && /[^0-9,.\s-]/.test(v));

const Pricing = ({
  pricing = {},
  guests = 0,
  productPricing = {},
  foodTotalNumeric = null,
}) => {
  const formatted = {
    totalFoodPrice: pricing.totalFoodPrice ?? pricing.total_food_price ?? toINR(0),
    serviceCharge: pricing.serviceCharge ?? pricing.service_charge ?? toINR(0),
    finalPrice: pricing.finalPrice ?? pricing.final_price ?? toINR(0),
  };

  // Numeric values — the source of truth for reconciliation.
  const foodTotal = safeNumber(foodTotalNumeric || formatted.totalFoodPrice);
  // food-side discount (reusable-carrier / negotiated) comes from checkout; no
  // automatic baseline discount.
  const foodDiscount = safeNumber(pricing.discountPax ?? pricing.discount_pax ?? 0);
  const serviceTotal = safeNumber(productPricing?.total ?? productPricing?.totalPrice ?? 0);
  const serviceDiscount = safeNumber(productPricing?.discount ?? 0);
  const serviceFinal = safeNumber(productPricing?.finalPrice ?? productPricing?.final_price ?? 0);

  const subtotal = foodTotal + serviceTotal;
  const totalSavings = foodDiscount + serviceDiscount;
  // One number, no tax line. The partner kitchen is the supplier and bills the
  // customer itself, so any GST on this food is the kitchen's to charge and
  // show — see the model note in services/pricing.js.
  const payable = Math.max(0, foodTotal - foodDiscount) + serviceFinal + PLATFORM_FEE + DELIVERY_FEE;

  const display = {
    totalFoodPrice: looksFormatted(formatted.totalFoodPrice) ? formatted.totalFoodPrice : toINR(foodTotal),
    serviceCharge: looksFormatted(formatted.serviceCharge) ? formatted.serviceCharge : toINR(serviceTotal),
    finalPrice: toINR(payable),
  };

  const hasFood = foodTotal > 0;
  const hasServices = serviceTotal > 0;
  const perGuest = guests > 0 ? payable / guests : 0;

  return (
    <section className="ckBill" aria-label="Bill summary">
      <h3 className="ckBill__title">Bill Summary</h3>

      <div className="ckBill__rows">
        {hasFood && (
          <div className="ckRow">
            <span className="ckRow__label">
              Food
              {guests > 0 && <span className="ckRow__sub">{toINR(foodTotal / guests, 0)} / guest</span>}
            </span>
            <span className="ckRow__value">{display.totalFoodPrice}</span>
          </div>
        )}

        {hasServices && (
          <div className="ckRow">
            <span className="ckRow__label">Services &amp; add-ons</span>
            <span className="ckRow__value">{display.serviceCharge}</span>
          </div>
        )}

        <div className="ckRow">
          <span className="ckRow__label">Platform fee</span>
          <span className="ckRow__value">{toINR(PLATFORM_FEE)}</span>
        </div>

        <div className="ckRow">
          <span className="ckRow__label">Delivery</span>
          <span className="ckRow__value ckRow__value--free">{DELIVERY_FEE > 0 ? toINR(DELIVERY_FEE) : "Free"}</span>
        </div>
      </div>

      <div className="ckBill__divider" />

      <div className="ckBill__rows">
        <div className="ckRow">
          <span className="ckRow__label">Subtotal</span>
          <span className="ckRow__value">{toINR(subtotal)}</span>
        </div>

        {totalSavings > 0 && (
          <div className="ckRow ckRow--save">
            <span className="ckRow__label">Total savings</span>
            <span className="ckRow__value">− {toINR(totalSavings)}</span>
          </div>
        )}
      </div>

      <div className="ckBill__total">
        <div className="ckBill__totalLeft">
          <span className="ckBill__totalLabel">Estimated total</span>
          {guests > 0 && <span className="ckBill__perGuest">≈ {toINR(perGuest, 0)} / guest</span>}
        </div>
        <span className="ckBill__totalValue">{display.finalPrice}</span>
      </div>

      {totalSavings > 0 && (
        <div className="ckBill__savedTag"><FaGift /> You saved {toINR(totalSavings)} on this order</div>
      )}

      {/* The kitchen confirms the order and sets the final price, then bills and
          collects directly — so this figure is indicative, not an amount due.
          Saying so is the honest version of the facilitator model and keeps us
          clear of quoting a binding price we do not control. */}
      <p className="ckBill__estimateNote">
        Estimate only. Your partner kitchen confirms the final price, raises its own
        bill and collects payment directly from you.
      </p>
    </section>
  );
};

export default Pricing;
