import { Link } from 'react-router-dom';
import type { AddonLine } from '../state/CelebrationContext';
import { IconBolt, IconCart } from './icons/Icons';

// =====================================================
// The Instamart cart rail — Figma 261:25080.
//
// Shares the group cart rail's palette and its pinned-header / scrolling-
// middle / pinned-footer shape: the two sit at the same step of the same
// flow, and the thing that changes between them is the contents, not the
// furniture.
//
// Every line carries its own thumbnail, pack size and strike-through, which
// the previous rail did not: Instamart prices move, and a basket that shows
// only a grand total gives the host no way to see which item just changed.
// =====================================================

type Props = {
  lines: AddonLine[];
  onInc: (l: AddonLine) => void;
  onDec: (l: AddonLine) => void;
  onRemove: (l: AddonLine) => void;
  /** Swiggy's, so only known once it has quoted. */
  deliveryTotal: number | null;
  taxesTotal: number | null;
  reviewTo: string;
  backTo: string;
};

const inr = (n: number) => `₹${Math.round(n).toLocaleString('en-IN')}`;

/** "Brand · 750 ml × 12" — whichever parts the product actually carries. */
const subtitleFor = (l: AddonLine) =>
  [l.product.brand, [l.product.unit, l.qty > 1 ? `× ${l.qty}` : null].filter(Boolean).join(' ')]
    .filter(Boolean)
    .join(' · ');

function Stepper({ qty, onDec, onInc, label }: {
  qty: number; onDec: () => void; onInc: () => void; label: string;
}) {
  return (
    <span className="inline-flex items-center gap-2 rounded-full border border-ck-gcRailLn px-2.5 py-0.5 text-[11px] tracking-[0.3px]">
      <button
        type="button" onClick={onDec} aria-label={`One fewer ${label}`}
        className="font-semibold text-ck-gcInkLo transition hover:text-ck-gcInkHi"
      >
        −
      </button>
      <span className="min-w-[8px] text-center font-bold tabular-nums text-ck-gcInkHi">{qty}</span>
      <button
        type="button" onClick={onInc} aria-label={`One more ${label}`}
        className="font-semibold text-ck-gcInkHi transition hover:text-ck-gcAccent"
      >
        +
      </button>
    </span>
  );
}

export default function InstamartRail({
  lines, onInc, onDec, onRemove, deliveryTotal, taxesTotal, reviewTo, backTo,
}: Props) {
  const itemCount = lines.reduce((n, l) => n + l.qty, 0);
  const itemsTotal = lines.reduce((n, l) => n + l.product.price * l.qty, 0);
  const quoted = deliveryTotal !== null && taxesTotal !== null;
  const grandTotal = itemsTotal + (deliveryTotal ?? 0) + (taxesTotal ?? 0);

  return (
    <div className="flex max-h-[calc(100vh-7rem)] flex-col gap-3 overflow-hidden rounded-[24px] bg-ck-gcRail p-6 shadow-[0_20px_25px_-5px_rgba(0,0,0,0.1),0_8px_10px_-6px_rgba(0,0,0,0.1)]">
      {/* ── Pinned header ── */}
      <div className="flex shrink-0 items-start justify-between gap-3 border-b border-ck-gcRailLn pb-[13px]">
        <div className="min-w-0">
          <h2 className="text-[20px] font-bold leading-[26px] tracking-[-0.2px] text-ck-gcInkHi">
            Instamart Cart
          </h2>
          <p className="text-[13px] leading-[18px] text-ck-gcInkLo">
            {lines.length} product{lines.length === 1 ? '' : 's'} · arrives ~15 min before food
          </p>
        </div>
        <span className="shrink-0 pt-1 text-[11px] font-semibold leading-[15px] tracking-[0.3px] text-ck-gcInkLo">
          {itemCount} item{itemCount === 1 ? '' : 's'}
        </span>
      </div>

      {/* ── Scrolling middle ── */}
      {lines.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-2 py-10 text-center">
          <span className="grid size-11 place-items-center rounded-2xl bg-ck-gcRailIn text-ck-gcInkLo">
            <IconCart size={20} />
          </span>
          <div className="text-[14px] font-bold text-ck-gcInkHi">No sides yet</div>
          <p className="max-w-[26ch] text-[12.5px] leading-[18px] text-ck-gcInkLo">
            Plates, ice, drinks and desserts — add what the table needs, or skip straight to review.
          </p>
        </div>
      ) : (
        <div className="-mr-1 min-h-0 flex-1 overflow-y-auto pr-1">
          {lines.map((l) => {
            const was = l.product.mrp && l.product.mrp > l.product.price
              ? l.product.mrp * l.qty
              : null;
            return (
              <div
                key={l.product.id}
                className="flex items-start justify-between gap-2 border-t border-ck-gcRailLn py-2 first:border-0 first:pt-0"
              >
                <div className="flex min-w-0 gap-2">
                  <span className="grid size-11 shrink-0 place-items-center overflow-hidden rounded-xl bg-white">
                    {l.product.imageUrl ? (
                      <img
                        src={l.product.imageUrl}
                        alt=""
                        loading="lazy"
                        className="size-full object-contain p-1"
                      />
                    ) : (
                      <IconCart size={16} className="text-ck-gcRail/40" />
                    )}
                  </span>
                  <div className="min-w-0">
                    <div className="truncate text-[14px] font-bold leading-[19px] text-ck-gcInkHi">
                      {l.product.name}
                    </div>
                    <div className="truncate text-[11px] font-semibold leading-[15px] tracking-[0.3px] text-ck-gcInkLo">
                      {subtitleFor(l)}
                    </div>
                    <div className="pt-[7px]">
                      <Stepper
                        qty={l.qty}
                        label={l.product.name}
                        onDec={() => onDec(l)}
                        onInc={() => onInc(l)}
                      />
                    </div>
                  </div>
                </div>

                <div className="flex shrink-0 items-start gap-2">
                  <div className="text-right">
                    <div className="text-[14px] font-bold leading-[19px] tabular-nums text-ck-gcInkHi">
                      {inr(l.product.price * l.qty)}
                    </div>
                    {was && (
                      <div className="text-[11px] font-semibold leading-[15px] tracking-[0.3px] text-ck-gcInkLo line-through">
                        {inr(was)}
                      </div>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => onRemove(l)}
                    aria-label={`Remove ${l.product.name}`}
                    className="mt-0.5 shrink-0 text-ck-gcInkLo transition hover:text-ck-gcAccent"
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14" />
                    </svg>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ── Pinned footer ── */}
      <div className="flex shrink-0 flex-col gap-2 border-t border-ck-gcRailLn pt-[13px]">
        <Row k={`Items total (${itemCount} item${itemCount === 1 ? '' : 's'})`} v={inr(itemsTotal)} />
        <Row
          k="Delivery charges"
          v={deliveryTotal === null ? 'At checkout' : deliveryTotal > 0 ? inr(deliveryTotal) : 'Free'}
        />
        <div className="border-b border-ck-gcRailLn pb-[9px]">
          <Row k="Taxes & charges" v={taxesTotal === null ? 'At checkout' : inr(taxesTotal)} />
        </div>

        <div className="flex items-end justify-between gap-3 pt-1">
          <span className="text-[11px] font-semibold uppercase leading-[15px] tracking-[0.275px] text-ck-gcInkLo">
            Grand total
          </span>
          <span className="text-[30px] font-extrabold leading-[38px] tracking-[-0.6px] tabular-nums text-ck-gcAccent sm:text-[34px] sm:leading-[42px]">
            {inr(grandTotal)}
          </span>
        </div>

        {/* Says what it is, not a number we have not been given. */}
        <p className="flex items-center gap-1 text-[11px] font-semibold leading-[15px] tracking-[0.3px] text-ck-gcInkLo">
          <IconBolt size={13} className="shrink-0" />
          {quoted
            ? 'Synced delivery automatically applied'
            : 'Synced delivery applied · delivery & taxes quoted at review'}
        </p>

        <Link
          to={reviewTo}
          className="grid w-full place-items-center rounded-full bg-ck-gcAccentLo px-5 py-3 text-[14px] font-bold leading-5 text-white transition hover:brightness-110 active:scale-[0.99]"
        >
          Review &amp; Place →
        </Link>
        <Link
          to={backTo}
          className="text-center text-[11px] font-semibold leading-[15px] tracking-[0.3px] text-ck-gcInkLo transition hover:text-ck-gcInkHi"
        >
          ← Menu
        </Link>
      </div>
    </div>
  );
}

const Row = ({ k, v }: { k: string; v: string }) => (
  <div className="flex items-center justify-between gap-3 text-[13px] leading-[18px]">
    <span className="text-ck-gcInkLo">{k}</span>
    <span className="tabular-nums text-ck-gcInkHi">{v}</span>
  </div>
);
