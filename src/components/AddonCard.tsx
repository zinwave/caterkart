import type { SVGProps } from 'react';
import type { Product } from '../lib/mcp/types';
import { FoodImage } from './RestaurantCard';
import { IconPlus } from './icons/Icons';

/** Local minus glyph — the shared Icons set has IconPlus but no IconMinus. */
const IconMinus = ({ size = 20, ...rest }: SVGProps<SVGSVGElement> & { size?: number }) => (
  <svg
    viewBox="0 0 24 24"
    width={size}
    height={size}
    fill="none"
    stroke="currentColor"
    strokeWidth={2}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    {...rest}
  >
    <path d="M5 12h14" />
  </svg>
);

/**
 * Instamart add-on card — Figma 7:4354.
 *
 * A tall card with the product photo on top, not the old horizontal strip:
 * the photo is the thing people scan a grocery shelf by, and at 56px it was
 * decoration. Image, name, pack size, price, then a full-width Add button
 * that becomes a stepper once the item is in the basket — same footprint
 * either way, so the grid never reflows on add.
 *
 * Everything here is real Swiggy data: the photo, the pack size, the live
 * price and MRP. There is no "why we picked this" line because Instamart
 * doesn't give us one, and we don't invent copy.
 */
export default function AddonCard({
  p,
  qty,
  onAdd,
  onSetQty,
}: {
  p: Product;
  qty: number;
  onAdd: () => void;
  onSetQty: (qty: number) => void;
}) {
  const soldOut = !p.inStock;
  const inBasket = qty > 0;
  const discounted = p.mrp > p.price;
  const off = discounted ? Math.round(((p.mrp - p.price) / p.mrp) * 100) : 0;

  return (
    <div
      aria-disabled={soldOut}
      className={`flex flex-col justify-between gap-2.5 rounded-[24px] border border-ck-ocHair bg-white p-3 transition sm:gap-0 sm:border-0 sm:p-4 sm:drop-shadow-[0px_1px_1px_rgba(0,0,0,0.05)] ${
        soldOut
          ? 'opacity-60'
          : inBasket
            ? 'shadow-[0_0_0_2px_#5b2e9e]'
            : 'hover:drop-shadow-[0px_4px_10px_rgba(91,46,158,0.10)]'
      }`}
    >
      <div className="flex flex-col gap-0.5 sm:gap-3">
        <div className="aspect-square w-full overflow-hidden rounded-[24px] bg-[#efece8] sm:rounded-2xl sm:bg-ck-planWell">
          <FoodImage
            src={p.imageUrl}
            alt={p.name}
            className={`size-full object-cover ${soldOut ? 'grayscale' : ''}`}
          />
        </div>

        <div className="flex flex-col gap-0 pt-2 sm:gap-1 sm:pt-0">
          <h3 className="line-clamp-2 text-[14px] font-bold leading-[21px] text-ck-coInkStrong sm:text-[16px] sm:leading-[22px] sm:tracking-[-0.08px] sm:text-ck-signInk">
            {p.name}
          </h3>
          <p className="truncate text-[13px] leading-[18px] text-ck-coMuted sm:text-ck-signBody">
            {p.brand ? `${p.brand} · ${p.unit}` : p.unit}
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-2 pt-1 sm:gap-3.5 sm:pt-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[18px] font-bold leading-6 tracking-[-0.18px] tabular-nums text-ck-signInk">
            ₹{p.price}
          </span>
          {discounted && (
            <>
              <span className="text-[14px] leading-5 tabular-nums text-ck-signBody line-through">
                ₹{p.mrp}
              </span>
              <span className="rounded-full bg-ck-imTint px-2 py-0.5 text-[11px] font-bold leading-[14px] tracking-[0.44px] text-ck-imInk">
                {off}% off
              </span>
            </>
          )}
        </div>

        {soldOut ? (
          <span className="grid h-[52px] w-full place-items-center rounded-full bg-surface-tertiary text-[13px] font-bold text-ink-tertiary sm:h-12 sm:text-[12px] sm:tracking-[0.24px]">
            Sold out
          </span>
        ) : inBasket ? (
          <div className="flex h-[52px] w-full items-center justify-between rounded-full bg-[#6d28d9] px-1.5 text-white drop-shadow-[0px_1px_1px_rgba(0,0,0,0.05)] sm:h-12 sm:bg-ck-imInk">
            <button
              type="button"
              onClick={() => onSetQty(qty - 1)}
              aria-label={qty === 1 ? `Remove ${p.name}` : `Decrease ${p.name} quantity`}
              className="grid size-9 place-items-center rounded-full transition hover:bg-white/20 active:scale-90"
            >
              <IconMinus size={16} />
            </button>
            <span aria-live="polite" className="min-w-6 text-center text-[14px] font-bold tabular-nums">
              {qty}
            </span>
            <button
              type="button"
              onClick={() => onSetQty(qty + 1)}
              aria-label={`Increase ${p.name} quantity`}
              className="grid size-9 place-items-center rounded-full transition hover:bg-white/20 active:scale-90"
            >
              <IconPlus size={16} />
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={onAdd}
            aria-label={`Add ${p.name}`}
            className="h-[52px] w-full rounded-full border border-ck-ocHair bg-white text-[13px] font-bold text-[#6d28d9] transition hover:bg-ck-imTint active:scale-[0.98] sm:h-12 sm:border-0 sm:text-[12px] sm:tracking-[0.24px] sm:text-ck-imInk sm:shadow-[0_0_0_1px_#e5ddf5] sm:drop-shadow-[0px_1px_1px_rgba(0,0,0,0.05)]"
          >
            Add +
          </button>
        )}
      </div>
    </div>
  );
}
