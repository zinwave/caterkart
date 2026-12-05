import React from "react";
import {
  ItemMark,
  comboContentsLabel,
  groupOrderItems,
} from "../../../../utils/orderItems";

// =====================================================
// Sticky order summary — Figma 1:3166.
//
// The frame folds four separate blocks of the old checkout into one dark
// card: EventSummary, MenuItemsSection, ServiceBreakdown and Pricing. They
// are passed in already computed; this component only renders.
//
// The frame's photo collage (1:3168) is not rendered. It was the one piece
// with no data behind it — two shots of the packaging, repeating what the
// packaging step already showed full-size — and it pushed the bill the
// customer is about to agree to below the fold.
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
  packaging,
  mealTypeLabel,
  occasion,
  mealSlotLabel,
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

      {/* ── Event summary ── */}
      <div className="relative flex flex-col gap-2">
        <SectionLabel>Event summary</SectionLabel>
        {/* Built as a list so a missing field closes up instead of leaving a
            stray rule behind it. */}
        <div className="flex flex-col gap-2.5 pt-1">
          {[
            occasion && { k: "Occasion", v: occasion },
            mealSlotLabel && { k: "Meal", v: mealSlotLabel },
            mealTypeLabel && { k: "Service type", v: mealTypeLabel },
            packaging && { k: "Packaging", v: packaging },
            guests != null && { k: "Guests", v: guests },
          ]
            .filter(Boolean)
            .map((r, i) => (
              <React.Fragment key={r.k}>
                {i > 0 && <div className="h-px w-full bg-white/10" />}
                <Row label={r.k} value={r.v} strong />
              </React.Fragment>
            ))}
        </div>
      </div>

      {/* ── Food menu ──
          Grouped, not flat: each box shows what is in it and what was added to
          it, so a water bottle no longer reads as a peer of the box it came
          with. Marks come from the item's own diet track — a non-veg box and
          anything riding on it are red. */}
      {items.length > 0 && (
        <div className="relative flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <SectionLabel>Food menu</SectionLabel>
            <span className="rounded-full bg-ck-dlgTile px-2.5 py-0.5 text-[11px] font-bold tracking-[0.44px] text-ck-coCount">
              {items.length} {items.length === 1 ? "item" : "items"}
            </span>
          </div>
          <div className="flex flex-col gap-3.5 pt-1">
            {groupOrderItems(items).map(({ item, children }) => {
              const contents = comboContentsLabel(item);
              return (
                <div key={item.id} className="flex flex-col gap-1">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 items-start gap-2.5">
                      <span className="mt-0.5">
                        <ItemMark item={item} size={16} onDark />
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate text-base font-semibold tracking-[-0.08px] text-ck-cbPaper">
                          {item.name}
                        </span>
                        {item.quantity > 0 && (
                          <span className="text-[13px] leading-[18px] text-ck-cbMute">
                            × {item.quantity}
                          </span>
                        )}
                      </span>
                    </div>
                    <span className="shrink-0 pl-2 text-base font-semibold tracking-[-0.08px] text-ck-cbPaper">
                      {item.price}
                    </span>
                  </div>

                  {/* What is actually in the box, and what was added to it —
                      secondary by design: it is orientation, not a bill. */}
                  {(contents || children.length > 0) && (
                    <div className="flex flex-col gap-0.5 pl-[26px]">
                      {contents && (
                        <p className="text-[12px] leading-[17px] text-ck-cbMute">{contents}</p>
                      )}
                      {children.map((c) => (
                        <div key={c.id} className="flex items-baseline justify-between gap-2">
                          <span className="min-w-0 truncate text-[12px] leading-[17px] text-ck-cbMute">
                            + {c.name}
                            {c.quantity > 0 && ` × ${c.quantity}`}
                          </span>
                          <span className="shrink-0 text-[12px] leading-[17px] text-ck-cbMute">
                            {c.price}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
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

          <div className="my-1 w-full border-t border-dashed border-white/20" />

          <div className="flex items-end justify-between gap-3 pt-2">
            <div className="min-w-0">
              <div className="text-[18px] font-bold leading-6 tracking-[-0.18px] text-ck-cbPaper">
                Estimated total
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
