import React from "react";

// =====================================================
// Sticky order summary — Figma 1:3166.
//
// The frame folds four separate blocks of the old checkout into one dark
// card: EventSummary, MenuItemsSection, ServiceBreakdown and Pricing. They
// are passed in already computed; this component only renders.
//
// The photo collage (1:3168) is the one piece with no data behind it — the
// frame shows two stock shots of the catering. It renders whatever `photos`
// it is given and collapses entirely when there are none, rather than
// shipping decorative stock images as if they were the customer's order.
// =====================================================

/** One label/value line. `strong` is the 16px semibold treatment. */
const Row = ({ label, value, strong, valueClass = "" }) => (
  <div className="flex items-center justify-between gap-3">
    <span className="min-w-0 text-sm leading-[20px] text-ck-cbMute">{label}</span>
    <span
      className={`shrink-0 ${
        strong
          ? "text-base font-semibold tracking-[-0.08px] leading-[22px]"
          : "text-sm leading-[20px]"
      } text-ck-cbPaper ${valueClass}`}
    >
      {value}
    </span>
  </div>
);

const SectionLabel = ({ children }) => (
  <span className="text-xs font-semibold uppercase tracking-[0.6px] text-ck-cbMute">
    {children}
  </span>
);

export default function OrderRail({
  photos = [],
  packaging,
  mealTypeLabel,
  guests,
  items = [],
  bill,
}) {
  return (
    <div className="relative flex flex-col gap-6 overflow-hidden rounded-[28px] bg-ck-planInk p-7 shadow-[0_20px_25px_-5px_rgba(58,47,42,0.15),0_8px_10px_-6px_rgba(58,47,42,0.15)]">
      <div
        aria-hidden
        className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-ck-planOrange/10 blur-[64px]"
      />

      {/* Photo collage — 8/4 split, only when we actually have images */}
      {photos.length > 0 && (
        <div className="relative grid h-44 grid-cols-12 gap-2">
          <div className="col-span-8 overflow-hidden rounded-2xl bg-white/10">
            <img src={photos[0]} alt="" className="h-full w-full object-cover" loading="lazy" />
          </div>
          {photos[1] && (
            <div className="col-span-4 overflow-hidden rounded-2xl bg-white/10">
              <img src={photos[1]} alt="" className="h-full w-full object-cover" loading="lazy" />
            </div>
          )}
        </div>
      )}

      {/* ── Event summary ── */}
      <div className="relative flex flex-col gap-2">
        <SectionLabel>Event summary</SectionLabel>
        <div className="flex flex-col gap-2.5 pt-1">
          {packaging && <Row label="Packaging" value={packaging} strong />}
          {packaging && mealTypeLabel && <div className="h-px w-full bg-white/10" />}
          {mealTypeLabel && <Row label="Meal type" value={mealTypeLabel} strong />}
          {mealTypeLabel && guests != null && <div className="h-px w-full bg-white/10" />}
          {guests != null && <Row label="Guests" value={guests} strong />}
        </div>
      </div>

      {/* ── Food menu ── */}
      {items.length > 0 && (
        <div className="relative flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <SectionLabel>Food menu</SectionLabel>
            <span className="rounded-full bg-ck-dlgTile px-2.5 py-0.5 text-[11px] font-bold tracking-[0.44px] text-ck-coCount">
              {items.length} {items.length === 1 ? "item" : "items"}
            </span>
          </div>
          <div className="flex flex-col gap-3 pt-1">
            {items.map((it) => (
              <div key={it.id} className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2.5">
                  {it.isAddOn ? (
                    <span
                      aria-hidden
                      className="grid h-4 w-4 shrink-0 place-items-center rounded-[2px] bg-ck-planOrange text-[11px] font-bold leading-none text-white"
                    >
                      +
                    </span>
                  ) : (
                    <span
                      aria-hidden
                      className="grid h-4 w-4 shrink-0 place-items-center rounded-[2px] border border-ck-cbGreen bg-white/5 p-[3px]"
                    >
                      <span className="block h-2 w-2 rounded-full bg-ck-cbGreen" />
                    </span>
                  )}
                  <span className="truncate text-base font-semibold tracking-[-0.08px] text-ck-cbPaper">
                    {it.name}
                  </span>
                  {it.isAddOn && (
                    <span className="shrink-0 rounded-2xl bg-ck-planOrange/20 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.5px] text-ck-signTint">
                      Add-on
                    </span>
                  )}
                  {it.quantity > 0 && (
                    <span className="shrink-0 text-[13px] leading-[18px] text-ck-cbMute">
                      × {it.quantity}
                    </span>
                  )}
                </div>
                <span className="shrink-0 pl-2 text-base font-semibold tracking-[-0.08px] text-ck-cbPaper">
                  {it.price}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── Bill summary ── */}
      <div className="relative flex flex-col gap-2 pt-1">
        <SectionLabel>Bill summary</SectionLabel>
        <div className="flex flex-col gap-2 pt-1">
          <div className="flex items-center justify-between gap-3">
            <span className="flex items-end text-ck-cbMute">
              <span className="text-sm leading-[20px]">Food&nbsp;</span>
              {bill.perGuest && (
                <span className="text-[13px] leading-[18px] opacity-80">({bill.perGuest} / guest)</span>
              )}
            </span>
            <span className="shrink-0 text-sm leading-[20px] text-ck-cbPaper">{bill.food}</span>
          </div>

          {bill.services && <Row label="Services" value={bill.services} />}
          <Row label="Platform fee" value={bill.platformFee} />
          <div className="flex items-center justify-between gap-3">
            <span className="text-sm leading-[20px] text-ck-cbMute">Delivery</span>
            <span
              className={`shrink-0 ${
                bill.deliveryFree
                  ? "text-base font-semibold tracking-[-0.08px] leading-[22px] text-ck-coFree"
                  : "text-sm leading-[20px] text-ck-cbPaper"
              }`}
            >
              {bill.deliveryFree ? "Free" : bill.delivery}
            </span>
          </div>

          {bill.discount && <Row label="Discount" value={`− ${bill.discount}`} valueClass="!text-ck-coFree" />}

          <div className="my-1 h-px w-full bg-white/15" />

          <Row label="Subtotal" value={bill.subtotal} strong />
          <Row label="GST (5%)" value={bill.gst} />

          <div className="my-1 w-full border-t border-dashed border-white/20" />

          <div className="flex items-end justify-between gap-3 pt-2">
            <div className="min-w-0">
              <div className="text-[18px] font-bold leading-6 tracking-[-0.18px] text-ck-cbPaper">
                Total payable
              </div>
              {bill.perGuestTotal && (
                <div className="text-[13px] leading-[18px] text-ck-cbMute">
                  ≈ {bill.perGuestTotal} / guest
                </div>
              )}
            </div>
            <div className="shrink-0 text-[26px] font-extrabold leading-9 tracking-[-0.8px] text-ck-planOrange sm:text-[28px] lg:text-[32px] lg:leading-10">
              {bill.total}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
