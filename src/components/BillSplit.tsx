import { useMemo } from 'react';
import { useCelebration } from '../state/CelebrationContext';
import type { Bill } from '../lib/mcp/types';
import { IconWallet, IconTag } from './icons/Icons';

/**
 * The dark pay panel on Review & place (Figma 192:11579).
 *
 * `bills` are the REAL Swiggy bills — one per restaurant, priced by Swiggy
 * itself (item total, delivery, taxes, coupon, to-pay). We never invent
 * delivery/platform/tax numbers, and no CaterKart tax line exists here: the
 * restaurant is the supplier and charges its own.
 *
 * Splitting the bill happens LATER, on the Settle up page — not here — so this
 * only shows what's owed and how it's paid.
 *
 * Two totals, deliberately. "Total" is the whole celebration including the
 * Instamart add-ons; the figure above the button is only what THIS button
 * places — the Swiggy food orders. They differ whenever add-ons are in the
 * basket, and showing one number for both would misstate what the tap costs.
 */
export default function BillSplit({
  bills = [],
  action,
}: {
  bills?: Bill[];
  action?: React.ReactNode;
}) {
  const { foodTotal, addonTotal, groupSize } = useCelebration();

  const priced = bills.length > 0;

  const totals = useMemo(() => {
    if (!priced) {
      return {
        itemTotal: foodTotal,
        delivery: 0,
        taxes: 0,
        discount: 0,
        food: foodTotal,
        grand: foodTotal + addonTotal,
      };
    }
    const sum = (f: (b: Bill) => number) => bills.reduce((s, b) => s + f(b), 0);
    const food = sum((b) => b.toPay);
    return {
      itemTotal: sum((b) => b.itemTotal),
      delivery: sum((b) => b.deliveryCharge),
      taxes: sum((b) => b.taxesAndCharges),
      discount: sum((b) => b.couponDiscount),
      // Swiggy's own "to pay" across the food orders — what the CTA places.
      food,
      grand: food + addonTotal,
    };
  }, [priced, bills, foodTotal, addonTotal]);

  const inr = (n: number) => `₹${Math.round(n).toLocaleString('en-IN')}`;

  return (
    <div className="flex flex-col gap-4 rounded-[24px] bg-[#2e231d] p-5 drop-shadow-[0px_12px_16px_#241c182e] sm:gap-5 sm:rounded-3xl sm:bg-ck-gcInk sm:p-7 sm:shadow-[0_20px_48px_-8px_rgba(58,47,42,0.28)] sm:drop-shadow-none">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-[18px] font-bold leading-6 tracking-[-0.2px] text-white sm:text-lg sm:leading-7 sm:tracking-normal sm:text-ck-cream">Bill summary</h2>
        <span className="shrink-0 rounded-full bg-ck-cnPeople px-2.5 py-0.5 text-[11px] font-bold leading-4 text-[#166534] sm:text-[12px] sm:font-semibold sm:text-ck-cnSaveBg">
          {groupSize} {groupSize === 1 ? 'person' : 'people'}
        </span>
      </div>

      <dl className="flex flex-col gap-2.5 text-[14px] leading-5">
        <Row k="Food (across restaurants)" v={inr(totals.itemTotal)} />
        <Row k="Instamart add-ons" v={inr(addonTotal)} faded={addonTotal === 0} />
        {priced ? (
          <>
            <Row
              k="Delivery"
              v={totals.delivery === 0 ? 'FREE' : inr(totals.delivery)}
              faded={totals.delivery === 0}
            />
            <Row k="Taxes & charges" v={inr(totals.taxes)} />
            {totals.discount > 0 && (
              <Row k="Coupon discount" v={`−${inr(totals.discount)}`} accent />
            )}
          </>
        ) : (
          <p className="pt-0.5 text-[12px] italic leading-4 text-ck-ocOnDarkMu/70">
            Delivery and taxes are set by Swiggy — priced when you review the order.
          </p>
        )}
      </dl>

      <div className="h-px w-full bg-white/15" />

      <div>
        <div className="flex items-end justify-between gap-3">
          <span className="text-[14px] leading-5 text-[#ffffffcc] sm:text-lg sm:font-bold sm:leading-7 sm:text-ck-cream">
            {priced ? 'Total' : 'Subtotal'}
          </span>
          <span className="text-[36px] font-extrabold leading-[42px] tabular-nums text-white sm:text-2xl sm:leading-8 sm:text-ck-cream">
            {inr(totals.grand)}
          </span>
        </div>

        <div className="mt-2 flex items-center gap-2 text-[13px] leading-5 text-ck-ocOnDarkMu">
          <IconWallet size={14} className="shrink-0" />
          Payment: <span className="font-bold text-ck-cream">Cash on delivery</span>
        </div>
      </div>

      {/* Splitting happens on the Settle up page */}
      <div className="flex items-start gap-2 rounded-[48px] bg-ck-gcRaised p-3 text-[12px] leading-4 text-ck-ocOnDarkMu">
        <IconTag size={14} className="mt-px shrink-0 text-ck-gcOrange" />
        <span>
          Split with everyone on the <b className="font-bold text-ck-cream">Settle up</b> page after
          the order is placed.
        </span>
      </div>

      {action && (
        <div className="flex flex-col gap-3">
          <div className="h-px w-full bg-white/15" />
          {/*
            Only worth a second figure when it differs from the total above —
            i.e. when Instamart add-ons are in the basket and the button is
            placing less than the celebration costs. With no add-ons the two
            are the same number and repeating it just reads as a mistake.
          */}
          {Math.round(totals.food) !== Math.round(totals.grand) && (
            <div className="flex items-center justify-between gap-3">
              <span className="text-[11px] font-bold uppercase leading-4 tracking-[0.055em] text-ck-ocOnDarkMu">
                Placing now
              </span>
              <span className="text-xl font-extrabold leading-7 tabular-nums text-ck-gcOrange">
                {inr(totals.food)}
              </span>
            </div>
          )}
          {action}
        </div>
      )}
    </div>
  );
}

function Row({ k, v, faded, accent }: { k: string; v: string; faded?: boolean; accent?: boolean }) {
  return (
    <div className={`flex justify-between gap-3 ${faded ? 'opacity-50' : ''}`}>
      <dt className="text-ck-ocOnDarkMu">{k}</dt>
      <dd className={`tabular-nums ${accent ? 'font-bold text-ck-coFree' : 'text-ck-cream'}`}>
        {v}
      </dd>
    </div>
  );
}
