import { Link } from 'react-router-dom';
import type { CartLine } from '../state/CelebrationContext';
import type { Member } from '../data/mock';
import { IconCart } from './icons/Icons';

// =====================================================
// The group cart rail — Figma 261:22627.
//
// Header and footer are pinned and the middle scrolls, because the middle is
// the only part that grows: four guests with two dishes each already runs
// past a laptop viewport, and the two things you need while scrolling it are
// the running total and the way forward.
//
// Lines are grouped by GUEST, not by restaurant. The cart is answering "has
// everyone got what they wanted", and a guest whose name is missing from the
// list is the thing the host is looking for — a restaurant-first grouping
// buries that.
//
// It renders what it is given; the page owns every piece of state.
// =====================================================

export type RailRestaurant = { id: string; name: string; etaMins?: number };

type Props = {
  members: Member[];
  carts: CartLine[];
  /** Restaurant names/ETAs, keyed by id — the lines only carry the id. */
  restaurantsById: Record<string, RailRestaurant | undefined>;
  onInc: (line: CartLine) => void;
  onDec: (line: CartLine) => void;
  /**
   * Bill. Delivery and taxes belong to Swiggy and are only known once the
   * review step prices each cart against them, so they arrive as null until
   * then rather than as a zero that would read as "free".
   */
  foodTotal: number;
  deliveryTotal: number | null;
  taxesTotal: number | null;
  /** The forward step — label and destination differ with the Instamart flag. */
  ctaTo: string;
  ctaLabel: string;
  ctaDisabled: boolean;
  /** Shown under the CTA when the Instamart step is available. */
  instamartTo?: string;
};

const inr = (n: number) => `₹${Math.round(n).toLocaleString('en-IN')}`;

/** Host keeps the brand orange; guests cycle so two names never share a hue. */
const AVATAR_TINTS = ['bg-ck-gcAv1', 'bg-ck-gcAv2', 'bg-ck-gcAv3'];
const tintFor = (m: Member, i: number) =>
  m.isHost ? 'bg-ck-gcAccent' : AVATAR_TINTS[i % AVATAR_TINTS.length];

function Stepper({ qty, onDec, onInc, label }: {
  qty: number; onDec: () => void; onInc: () => void; label: string;
}) {
  return (
    <span className="inline-flex shrink-0 items-center gap-2 rounded-full bg-ck-gcRailIn px-2 py-0.5">
      <button
        type="button"
        onClick={onDec}
        aria-label={`One fewer ${label}`}
        className="grid size-5 place-items-center rounded-full text-ck-gcAccent transition hover:bg-white/10 active:scale-90"
      >
        <svg width="10" height="10" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><path d="M2 6h8" /></svg>
      </button>
      <span className="min-w-[10px] text-center text-[13px] font-bold tabular-nums text-ck-gcInkHi">{qty}</span>
      <button
        type="button"
        onClick={onInc}
        aria-label={`One more ${label}`}
        className="grid size-5 place-items-center rounded-full text-ck-gcAccent transition hover:bg-white/10 active:scale-90"
      >
        <svg width="10" height="10" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><path d="M6 2v8M2 6h8" /></svg>
      </button>
    </span>
  );
}

export default function GroupRail({
  members, carts, restaurantsById, onInc, onDec,
  foodTotal, deliveryTotal, taxesTotal,
  ctaTo, ctaLabel, ctaDisabled, instamartTo,
}: Props) {
  // One group per member who has actually picked something. Members with an
  // empty tab are counted in the header but not given a heading here — an
  // empty block under someone's name reads as a failed load.
  const groups = members
    .map((m, i) => ({
      member: m,
      tint: tintFor(m, i),
      lines: carts.filter((l) => l.pickedBy.id === m.id),
    }))
    .filter((g) => g.lines.length > 0);

  const itemCount = carts.reduce((n, l) => n + l.qty, 0);
  const restaurantCount = new Set(carts.map((l) => l.restaurantId)).size;
  const orderingCount = groups.length;
  const quoted = deliveryTotal !== null && taxesTotal !== null;
  const total = foodTotal + (deliveryTotal ?? 0) + (taxesTotal ?? 0);

  return (
    <div className="flex max-h-[calc(100vh-7rem)] flex-col gap-3 overflow-hidden rounded-[24px] bg-ck-gcRail p-6 shadow-[0_20px_25px_-5px_rgba(0,0,0,0.1),0_8px_10px_-6px_rgba(0,0,0,0.1)]">
      {/* ── Pinned header ── */}
      <div className="flex shrink-0 items-start justify-between gap-3 border-b border-ck-gcRailLn pb-[13px]">
        <div className="min-w-0">
          <h2 className="text-[20px] font-bold leading-[26px] tracking-[-0.2px] text-ck-gcInkHi">
            Group cart
          </h2>
          <p className="text-[13px] leading-[18px] text-ck-gcInkLo">
            {members.length} in this celebration · {orderingCount} ordering
          </p>
        </div>
        <span className="shrink-0 pt-1 text-right text-[12px] leading-[15px] text-ck-gcInkLo">
          {itemCount} item{itemCount === 1 ? '' : 's'} · {restaurantCount} restaurant
          {restaurantCount === 1 ? '' : 's'}
        </span>
      </div>

      {/* ── Scrolling middle ── */}
      {groups.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-2 py-10 text-center">
          <span className="grid size-11 place-items-center rounded-2xl bg-ck-gcRailIn text-ck-gcInkLo">
            <IconCart size={20} />
          </span>
          <div className="text-[14px] font-bold text-ck-gcInkHi">Nothing picked yet</div>
          <p className="max-w-[24ch] text-[12.5px] leading-[18px] text-ck-gcInkLo">
            Choose who you&rsquo;re ordering for, then tap a restaurant to add their dishes.
          </p>
        </div>
      ) : (
        <div className="-mr-2 min-h-0 flex-1 overflow-y-auto pr-2">
          <div className="flex flex-col gap-3">
            {groups.map(({ member, tint, lines }) => {
              const spend = lines.reduce((n, l) => n + l.dish.price * l.qty, 0);
              const r = restaurantsById[lines[0].restaurantId];
              return (
                <div key={member.id} className="flex flex-col gap-1.5 border-b border-ck-gcRailLn pb-3 last:border-0 last:pb-0">
                  <div className="flex items-center gap-2">
                    <span className={`grid size-6 shrink-0 place-items-center rounded-full text-[11px] font-extrabold text-white ${tint}`}>
                      {member.name.slice(0, 1).toUpperCase()}
                    </span>
                    <span className="truncate text-[15px] font-bold text-ck-gcInkHi">{member.name}</span>
                    {member.isHost && (
                      <span className="shrink-0 rounded-full bg-ck-gcRailIn px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-[0.5px] text-ck-gcInkLo">
                        Host
                      </span>
                    )}
                    <span className="ml-auto shrink-0 text-[15px] font-bold tabular-nums text-ck-gcInkHi">
                      {inr(spend)}
                    </span>
                  </div>

                  {r && (
                    <p className="pl-8 text-[12px] leading-[15px] text-ck-gcInkLo">
                      {r.name}
                      {r.etaMins ? ` · ${r.etaMins} mins` : ''}
                    </p>
                  )}

                  {lines.map((l) => (
                    <div key={`${l.restaurantId}-${l.dish.id}`} className="flex items-center gap-2 pl-8">
                      <span className="min-w-0 flex-1 truncate text-[13.5px] leading-[18px] text-ck-gcInkHi">
                        {l.dish.name}
                      </span>
                      <Stepper
                        qty={l.qty}
                        label={l.dish.name}
                        onDec={() => onDec(l)}
                        onInc={() => onInc(l)}
                      />
                      <span className="w-14 shrink-0 text-right text-[13.5px] tabular-nums text-ck-gcInkHi">
                        {inr(l.dish.price * l.qty)}
                      </span>
                    </div>
                  ))}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ── Pinned footer ── */}
      <div className="flex shrink-0 flex-col gap-3 border-t border-ck-gcRailLn pt-3">
        <dl className="flex flex-col gap-1.5 text-[13.5px]">
          <Row k={`Item total (${itemCount} item${itemCount === 1 ? '' : 's'})`} v={inr(foodTotal)} />
          <Row
            k={`Delivery (${restaurantCount} restaurant${restaurantCount === 1 ? '' : 's'})`}
            v={deliveryTotal === null ? 'At checkout' : deliveryTotal > 0 ? inr(deliveryTotal) : 'Free'}
          />
          <Row k="Taxes & charges" v={taxesTotal === null ? 'At checkout' : inr(taxesTotal)} />
        </dl>

        <div className="flex items-end justify-between gap-3">
          <div className="min-w-0">
            <div className="text-[11px] font-semibold uppercase leading-[15px] tracking-[0.5px] text-ck-gcInkLo">
              Total for {orderingCount} guest{orderingCount === 1 ? '' : 's'}
            </div>
            <div className="text-[12px] leading-[15px] text-ck-gcInkLo">
              {quoted ? 'Orders arrive together' : 'Before delivery & taxes'}
            </div>
          </div>
          <div className="shrink-0 text-[34px] font-extrabold leading-[42px] tracking-[-0.9px] tabular-nums text-ck-gcAccent">
            {inr(total)}
          </div>
        </div>

        {ctaDisabled ? (
          <span
            aria-disabled="true"
            className="grid h-[52px] w-full cursor-not-allowed place-items-center rounded-full bg-ck-gcRailIn text-[16px] font-bold text-ck-gcInkLo"
          >
            {ctaLabel}
          </span>
        ) : (
          <Link
            to={ctaTo}
            className="grid h-[52px] w-full place-items-center rounded-full bg-ck-gcAccent text-[16px] font-bold text-white shadow-[0_8px_24px_-6px_rgba(242,112,36,0.5)] transition hover:brightness-105 active:scale-[0.99]"
          >
            {ctaLabel} →
          </Link>
        )}

        {instamartTo && (
          <Link
            to={instamartTo}
            className="text-center text-[13px] font-bold text-ck-gcAccent transition hover:brightness-110"
          >
            + Add Instamart sides
          </Link>
        )}
      </div>
    </div>
  );
}

const Row = ({ k, v }: { k: string; v: string }) => (
  <div className="flex items-center justify-between gap-3">
    <dt className="text-ck-gcInkLo">{k}</dt>
    <dd className="font-semibold tabular-nums text-ck-gcInkHi">{v}</dd>
  </div>
);
