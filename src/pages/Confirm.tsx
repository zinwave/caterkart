import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Timeline from '../components/Timeline';
import BillSplit from '../components/BillSplit';
import { OccasionIcon } from '../components/OccasionIcon';
import RealOrderWarning from '../components/RealOrderWarning';
import CouponSheet from '../components/CouponSheet';
import { FoodImage } from '../components/RestaurantCard';
import { useCelebration } from '../state/CelebrationContext';
import type { LedgerOrder } from '../state/CelebrationContext';
import { useSwiggy } from '../state/SwiggyContext';
import { api, friendlyError } from '../lib/api';
import { isMockOrders, setMockOrders } from '../lib/demo';
import type { Bill, Cart, CartItemInput, Restaurant } from '../lib/mcp/types';
import {
  IconStore, IconCart, IconSparkles, IconCheck, IconClock, IconMapPin, IconCalendar,
  IconTruck, IconBolt, IconTag, IconGift, IconArrowRight, IconWallet,
} from '../components/icons/Icons';
import { BEFORE_CONFIRM, SHOW_INSTAMART_STEP } from '../config/features';
import Spinner from '../components/Spinner';

/**
 * Swiggy's OWN restriction, quoted from the place_food_order tool description:
 *   "RESTRICTION: Order placement is NOT allowed for cart values of ₹1000 or more."
 * It is per ORDER, not per restaurant — so instead of making the user delete food,
 * we split an over-cap restaurant into several orders.
 */
const SWIGGY_CAP = 1000;

/**
 * The event date, for people rather than for machines.
 *
 * `date` is stored ISO (`2026-12-05`) because that is what the API wants; it
 * should never reach a screen in that form. The year is shown only when the
 * event is not in the current one, which is the ordinary convention and keeps
 * the hero's metadata row short in the common case.
 */
function eventDateLabel(iso: string): string {
  const d = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    ...(d.getFullYear() === new Date().getFullYear() ? {} : { year: 'numeric' }),
  });
}

/**
 * Target ITEM total per split part. The cap applies to the final to-pay, which
 * adds ~15% taxes on top of items, so we pack to a lower item figure to leave
 * headroom. (Observed live: items ₹587 → to-pay ₹663.)
 */
const SPLIT_TARGET = 800;

/** One real Swiggy order: a restaurant, plus the slice of its items that fits under the cap. */
type Part = {
  /** stable id: restaurantId#index */
  key: string;
  restaurant: Restaurant;
  items: CartItemInput[];
  /** 1-based; `of` > 1 means this restaurant had to be split */
  index: number;
  of: number;
};

type Priced = {
  part: Part;
  bill: Bill;
  itemCount: number;
  /** still over the cap even after splitting (a single dish above ₹1000) */
  overCap: boolean;
};

type PlacedOrder = { part: Part; orderId?: string; error?: string };

/**
 * Pack a restaurant's dishes into as few orders as possible, each under the cap.
 * First-fit-decreasing over individual units: big items are placed first, then
 * smaller ones fill the gaps. A single dish costing more than the target still
 * gets its own order (and is flagged if even that breaks the cap).
 */
function splitByCap(
  lines: Array<{ id: string; price: number; qty: number }>,
  target: number,
): CartItemInput[][] {
  const units: Array<{ id: string; price: number }> = [];
  for (const l of lines) {
    for (let i = 0; i < l.qty; i++) units.push({ id: l.id, price: l.price });
  }
  units.sort((a, b) => b.price - a.price);

  const bins: Array<{ units: typeof units; total: number }> = [];
  for (const u of units) {
    const fit = bins.find((b) => b.total + u.price <= target);
    if (fit) {
      fit.units.push(u);
      fit.total += u.price;
    } else {
      bins.push({ units: [u], total: u.price });
    }
  }

  return bins.map((b) => {
    const qty = new Map<string, number>();
    for (const u of b.units) qty.set(u.id, (qty.get(u.id) ?? 0) + 1);
    return [...qty.entries()].map(([menu_item_id, quantity]) => ({ menu_item_id, quantity }));
  });
}

/**
 * Review & place.
 *
 * Three facts about real Swiggy drive this page:
 *
 *  1. A Swiggy cart is SINGLE-RESTAURANT. A celebration across N restaurants is
 *     N separate real orders. To price (or coupon) each one we load it into the
 *     user's real cart in turn — which is why pricing is a visible step, not
 *     client-side arithmetic.
 *  2. The bill is Swiggy's, not ours. Delivery, taxes and coupon discounts all
 *     come back from the cart; we never invent them.
 *  3. There is NO sandbox. Placing spends real money, so it goes through
 *     RealOrderWarning.
 */
export default function Confirm() {
  const nav = useNavigate();
  const {
    occasion, eventTitle, time, date,
    restaurantsInCart, addonSelections, allAddons, addonTotal, addonCount,
    carts, allLines, members, groupSize,
    syncedDelivery, setSyncedDelivery,
    round, recordRound, commitPlaced,
  } = useCelebration();
  const { addressId, address } = useSwiggy();

  const [priced, setPriced] = useState<Priced[]>([]);
  const [pricing, setPricing] = useState(false);
  const [priceError, setPriceError] = useState<string | null>(null);

  /** coupon code chosen per restaurant — re-applied on every re-price and before placing */
  const [couponBy, setCouponBy] = useState<Record<string, string>>({});
  const [couponFor, setCouponFor] = useState<string | null>(null);

  const [confirming, setConfirming] = useState(false);
  const [placing, setPlacing] = useState(false);
  const [placedOrders, setPlacedOrders] = useState<PlacedOrder[] | null>(null);
  /** Result of the single Instamart supplies order (placed after the food). */
  const [instamartResult, setInstamartResult] = useState<{ orderId?: string; error?: string } | null>(null);

  /** Test mode: mock placement (no real Swiggy order, no charge). Persisted. */
  const [testMode, setTestMode] = useState(isMockOrders());
  const toggleTestMode = (on: boolean) => {
    setMockOrders(on);
    setTestMode(on);
  };

  // Read inside priceOrder without making it a dependency: applying a coupon
  // already updates that restaurant's bill locally, so it must NOT trigger a
  // full re-price (which would re-run a setCart per restaurant).
  const couponRef = useRef(couponBy);
  couponRef.current = couponBy;

  /** set while a staggered order is being held back, so we can show a countdown */
  const [holding, setHolding] = useState<{ name: string; until: number } | null>(null);
  const skipWaitRef = useRef(false);

  // allLines = the host's picks PLUS every guest's picks (from their phones).
  const totalItems = allLines.reduce((s, l) => s + l.qty, 0);

  /**
   * Every real Swiggy order this celebration becomes: one per restaurant, and
   * MORE than one when a restaurant's basket exceeds Swiggy's ₹1000 cap.
   */
  const parts = useMemo<Part[]>(() => {
    return restaurantsInCart.flatMap((r) => {
      const lines = allLines
        .filter((l) => l.restaurantId === r.id)
        .reduce<Record<string, { id: string; price: number; qty: number }>>((acc, l) => {
          const cur = acc[l.dish.id] ?? { id: l.dish.id, price: l.dish.price, qty: 0 };
          cur.qty += l.qty;
          acc[l.dish.id] = cur;
          return acc;
        }, {});
      const bins = splitByCap(Object.values(lines), SPLIT_TARGET);
      return bins.map((items, i) => ({
        key: `${r.id}#${i}`,
        restaurant: r,
        items,
        index: i + 1,
        of: bins.length,
      }));
    });
  }, [restaurantsInCart, allLines]);

  /**
   * Load each restaurant into the real Swiggy cart in turn, re-apply its chosen
   * coupon, and keep the bill Swiggy quotes back. Sequential on purpose: the
   * account has exactly ONE cart, so these cannot run in parallel.
   */
  const priceOrder = useCallback(async () => {
    if (!addressId || parts.length === 0) return;
    setPricing(true);
    setPriceError(null);
    const out: Priced[] = [];
    try {
      for (const part of parts) {
        if (part.items.length === 0) continue;

        let cart = await api.swiggy.setCart(addressId, part.restaurant.id, part.items);
        const chosen = couponRef.current[part.key];
        if (chosen) {
          // A rebuilt cart loses its coupon — re-apply, but never fail the whole
          // page just because a coupon stopped qualifying.
          cart = await api.swiggy.applyCoupon(addressId, chosen).catch(() => cart);
        }
        out.push({
          part,
          bill: cart.bill,
          itemCount: cart.itemCount,
          overCap: cart.bill.toPay >= SWIGGY_CAP,
        });
      }
      setPriced(out);
    } catch (err) {
      setPriceError(friendlyError(err));
    } finally {
      setPricing(false);
    }
  }, [addressId, parts]);

  useEffect(() => {
    void priceOrder();
  }, [priceOrder]);

  /**
   * The placement plan.
   *
   * Swiggy has NO scheduled delivery, so "synced arrival" can only mean
   * STAGGERED PLACEMENT: order the slowest kitchen first and hold the quicker
   * ones back by their ETA difference, so everything lands together. With sync
   * off, every hold is 0 and all orders go out immediately.
   */
  const plan = useMemo(() => {
    const slowest = Math.max(0, ...priced.map((p) => p.part.restaurant.etaMin));
    return priced
      .map((p) => ({
        p,
        holdMin: syncedDelivery ? Math.max(0, slowest - p.part.restaurant.etaMin) : 0,
      }))
      .sort((a, b) => a.holdMin - b.holdMin);
  }, [priced, syncedDelivery]);

  /** How long the last order is held back — i.e. how long the tab must stay open. */
  const maxHoldMin = plan.length ? plan[plan.length - 1].holdMin : 0;

  /**
   * Place for real. Each restaurant's cart (and coupon) is rebuilt immediately
   * before its own placement, because the single shared cart still holds whichever
   * restaurant we touched last. Nothing is retried automatically —
   * place_food_order is not idempotent, so a blind retry risks double-charging.
   */
  async function placeForReal() {
    if (!addressId) return;
    setConfirming(false);
    setPlacing(true);
    skipWaitRef.current = false;
    setInstamartResult(null);
    const results: PlacedOrder[] = [];
    const startedAt = Date.now();

    for (const { p, holdMin } of plan) {
      // Hold this one back until its slot (relative to when we started).
      const dueAt = startedAt + holdMin * 60_000;
      if (dueAt > Date.now()) {
        setHolding({ name: p.part.restaurant.name, until: dueAt });
        await waitUntil(dueAt, skipWaitRef);
        setHolding(null);
      }

      try {
        await api.swiggy.setCart(addressId, p.part.restaurant.id, p.part.items);
        const chosen = couponRef.current[p.part.key];
        if (chosen) await api.swiggy.applyCoupon(addressId, chosen).catch(() => undefined);
        // Swiggy is always COD here. A "UPI" checkout doesn't pay Swiggy — the
        // host collects the bill back from the group once, after placement.
        const res = await api.swiggy.placeOrder(addressId, { paymentMethod: 'COD' });
        if (res.status === 'placed') results.push({ part: p.part, orderId: res.orderId });
        else results.push({ part: p.part, error: 'Placement failed' });
      } catch (err) {
        // eslint-disable-next-line no-console
        console.warn('[caterkart] placement failed:', err);
        results.push({ part: p.part, error: "Couldn't place this one — you can retry." });
      }
      // Show progress as we go — a staggered run can take a while.
      setPlacedOrders([...results]);
    }

    // Instamart supplies go out as ONE order for the whole basket, after the
    // food (mocked in test mode; a real Instamart order otherwise).
    let instamart: { orderId?: string; error?: string } | null = null;
    if (allAddons.length > 0) {
      try {
        const items = allAddons.map((l) => ({ spinId: l.product.id, quantity: l.qty }));
        const { orderId } = await api.swiggy.checkoutInstamart(addressId, items, 'COD');
        instamart = { orderId };
      } catch (err) {
        // eslint-disable-next-line no-console
        console.warn('[caterkart] instamart checkout failed:', err);
        instamart = { error: "Couldn't place the Instamart order." };
      }
      setInstamartResult(instamart);
    }

    setPlacing(false);

    // Record this round onto the event's running tab (the open "bill"), then
    // land on the event page where the host can add another order or settle up.
    const ledgerOrders: LedgerOrder[] = results.map((r) => ({
      key: `${r.part.key}#r${round}`,
      round,
      kind: 'food' as const,
      restaurantName:
        r.part.of > 1
          ? `${r.part.restaurant.name} (${r.part.index}/${r.part.of})`
          : r.part.restaurant.name,
      orderId: r.orderId,
      error: r.error,
      toPay: priced.find((p) => p.part.key === r.part.key)?.bill.toPay ?? 0,
    }));
    if (instamart) {
      ledgerOrders.push({
        key: `instamart#r${round}`,
        round,
        kind: 'instamart' as const,
        restaurantName: 'Instamart supplies',
        orderId: instamart.orderId,
        error: instamart.error,
        toPay: addonTotal,
      });
    }
    const roundSpend: Record<string, number> = {};
    for (const l of allLines) {
      roundSpend[l.pickedBy.id] = (roundSpend[l.pickedBy.id] ?? 0) + l.dish.price * l.qty;
    }
    recordRound(ledgerOrders, roundSpend);
    // Consume the guests' pending picks so a new round doesn't re-place them.
    commitPlaced();

    const anyPlaced = results.some((r) => r.orderId) || !!instamart?.orderId;
    if (anyPlaced) setTimeout(() => nav('/event'), 2600);
  }

  const onCouponApplied = (partKey: string) => (code: string, cart: Cart) => {
    setCouponBy((m) => ({ ...m, [partKey]: code }));
    setPriced((list) =>
      list.map((p) =>
        p.part.key === partKey
          ? { ...p, bill: cart.bill, itemCount: cart.itemCount, overCap: cart.bill.toPay >= SWIGGY_CAP }
          : p,
      ),
    );
  };

  const grandTotal = priced.reduce((s, p) => s + p.bill.toPay, 0);

  /*
   * When the food lands, as a wall-clock time.
   *
   * Swiggy gives ETAs in minutes from placement, so this is "now + the
   * slowest ETA" — with sync on every kitchen converges there; with it off
   * that is simply the last arrival. Instamart is ~15 min ahead either way.
   * Null until Swiggy has given us at least one ETA: a clock invented from
   * no data is worse than no clock.
   */
  /*
   * One baseline for every clock on this page.
   *
   * Swiggy has no scheduled delivery: pressing the button places the orders
   * NOW, so every arrival is now + ETA — not party-time + ETA. The hero clock
   * and the timeline used to disagree about this (the hero counted from now,
   * the timeline from the event's start time), so the same screen showed two
   * different "ready by" times for the same food. They now share this instant.
   *
   * Captured once per cart rather than ticking: a headline that counts down
   * while you read it is noise, and the number only has to be right at the
   * moment you decide to place.
   */
  const baselineMs = useMemo(
    () => Date.now(),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [restaurantsInCart.length],
  );

  const arrivalClock = useMemo(() => {
    const etas = restaurantsInCart.map((r) => r.etaMin).filter((n) => Number.isFinite(n) && n > 0);
    if (etas.length === 0) return null;
    const at = (mins: number) =>
      new Date(baselineMs + mins * 60_000).toLocaleTimeString('en-IN', {
        hour: '2-digit', minute: '2-digit', hour12: false,
      });
    const slowest = Math.max(...etas);
    return {
      food: at(slowest),
      instamart: allAddons.length > 0 ? at(Math.max(slowest - 15, 8)) : null,
    };
  }, [restaurantsInCart, allAddons.length, baselineMs]);

  const totalSaved = priced.reduce(
    (s, p) => s + p.bill.couponDiscount + (p.bill.deliveryCharge === 0 ? p.bill.deliveryChargeStrikeoff : 0),
    0,
  );
  const anyOverCap = priced.some((p) => p.overCap);

  // The fixed place-order bar is this page's; the shared footer reserves its
  // measured height so the bill card never sits under it.

  const canPlace =
    !!addressId && priced.length > 0 && !pricing && !anyOverCap && !placing && !placedOrders;

  /** Shared by the rail button and the mobile bar — one source, one wording. */
  const placeLabel = pricing
    ? 'Pricing with Swiggy…'
    : anyOverCap
      ? "Over Swiggy's ₹1000 cap"
      : `Place ${priced.length || ''} ${testMode ? 'test' : 'real'} order${priced.length === 1 ? '' : 's'}`;

  const couponTarget = useMemo(
    () => priced.find((p) => p.part.key === couponFor),
    [priced, couponFor],
  );

  return (
    <div className="min-h-screen bg-ck-cream lg:pb-32">
      {/* ══ Hero — the dark arrival board (Figma 192:11263) ══ */}
      <div className="mx-auto w-full max-w-[1200px] px-4 pb-0 pt-4 sm:px-5 sm:py-6 md:px-8">
        <section className="relative overflow-hidden rounded-[24px] bg-[#2e231d] p-4 drop-shadow-[0px_12px_16px_#241c182e] sm:rounded-3xl sm:bg-ck-gcInk sm:p-10 sm:shadow-[0_20px_48px_-8px_rgba(58,47,42,0.24)] sm:drop-shadow-none">
          {/* Warm ambient glow behind the clock. Decorative, and kept inside
              the clip so it never widens the page. */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -right-24 -top-24 size-96 rounded-full bg-ck-gcOrange/10 blur-2xl"
          />

          <div className="relative">
            {/* ── Top row: where you came from, and what this order is ── */}
            <div className="flex flex-wrap items-center justify-between gap-2 pb-4 sm:gap-4 sm:pb-6">
              <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                <Link
                  to={BEFORE_CONFIRM}
                  className="inline-flex items-center gap-1.5 text-[14px] font-semibold leading-5 text-[#f5721e] transition hover:brightness-110 sm:text-sm sm:font-normal sm:text-ck-gcOrange"
                >
                  <span aria-hidden="true">←</span>
                  {SHOW_INSTAMART_STEP ? 'Back to add-ons' : 'Back to cart'}
                </Link>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-ck-gcRaised px-3 py-1 text-[12px] font-medium leading-4 text-[#ffffffd9] sm:font-normal sm:text-ck-cream">
                  <span className="size-2 rounded-full bg-[#f5721e] animate-pulse-soft sm:bg-ck-gcOrange" />
                  Final step
                </span>
              </div>

              <div className="flex items-center gap-2 rounded-2xl bg-ck-gcRaised/60 px-3 py-1.5 sm:gap-3 sm:px-4 sm:py-2">
                <span className="text-[12px] font-semibold leading-4 text-white sm:text-sm sm:font-bold sm:leading-5 sm:tracking-[-0.025em] sm:text-ck-cream">
                  {eventTitle}
                </span>
                <span className="size-1 rounded-full bg-ck-ocOnDarkMu/40" aria-hidden="true" />
                <span className="inline-flex items-center gap-1 text-[12px] leading-4 text-ck-ocOnDarkMu">
                  <IconCalendar size={12} /> {eventDateLabel(date)}
                </span>
                <span className="size-1 rounded-full bg-ck-ocOnDarkMu/40" aria-hidden="true" />
                <span className="inline-flex items-center gap-1 text-[12px] leading-4 text-ck-ocOnDarkMu">
                  <IconClock size={12} /> {time}
                </span>
              </div>
            </div>

            {/* ── The split: what is happening, and when it lands ── */}
            <div className="flex flex-wrap items-start justify-between gap-x-10 gap-y-4 pb-6 pt-2 sm:gap-y-8 sm:pb-10 sm:pt-4">
              <div className="flex min-w-0 max-w-xl flex-col gap-2 sm:gap-4">
                <h1 className="text-[28px] font-bold leading-[34px] tracking-[-0.7px] text-white sm:text-[48px] sm:font-extrabold sm:leading-[1.08] sm:tracking-[-0.025em] sm:text-ck-cream">
                  Review &amp; place
                </h1>
                <p className="text-[13px] leading-[18px] text-[#ffffffcc] sm:text-base sm:leading-6 sm:text-ck-ocOnDarkMu">
                  A Swiggy cart holds one restaurant and caps at ₹1000, so this becomes{' '}
                  <strong className="font-bold text-white sm:text-ck-cream">
                    {parts.length} real order{parts.length === 1 ? '' : 's'}
                  </strong>{' '}
                  — each priced by Swiggy itself.
                </p>
                <div>
                  <span className="inline-flex items-center gap-2 rounded-full bg-ck-gcRaised px-3.5 py-1.5 text-sm leading-5 text-ck-cream">
                    <IconWallet size={14} /> Paying with Cash on delivery
                  </span>
                </div>
              </div>

              {/* The arrival clock — the single number the host is deciding on.
                  Its label flips with sync: together, or merely last. */}
              {arrivalClock && (
                <div className="flex shrink-0 flex-col items-start gap-1 sm:items-end">
                  <div className="text-[10.5px] font-bold uppercase leading-4 tracking-[0.525px] text-[#ffffffb3] sm:text-[12px] sm:tracking-[0.08em] sm:text-ck-ocOnDarkMu">
                    {syncedDelivery ? 'Everything ready by' : 'Last order arrives by'}
                  </div>
                  <div className="text-[54px] font-extrabold leading-none tracking-[-1.35px] text-[#f5721e] sm:text-[96px] sm:tracking-[-0.05em] sm:text-ck-gcOrange lg:text-[120px]">
                    {arrivalClock.food}
                  </div>
                  {arrivalClock.instamart && (
                    <span className="mt-1 inline-flex items-center gap-2 rounded-md bg-black/25 px-2.5 py-1 text-[12px] leading-4 text-ck-cnMartInk">
                      <span className="size-2 rounded-full bg-ck-cnMartDot" />
                      Instamart {arrivalClock.instamart}
                    </span>
                  )}
                </div>
              )}
            </div>

            {/* ── Bottom strip: the counts, then where it all goes ── */}
            <div className="flex flex-col gap-3 border-t border-white/10 pt-6">
              <div className="flex flex-wrap items-baseline gap-x-4 gap-y-2">
                <HeroStat label="Restaurants" value={restaurantsInCart.length} />
                <HeroStat label="Items" value={totalItems} />
                <HeroStat label="Instamart add-ons" value={allAddons.length} />
                <HeroStat label="Guests" value={groupSize} last />
              </div>

              <div className="flex items-start gap-2">
                <IconMapPin size={13} className="mt-0.5 shrink-0 text-ck-gcOrange" />
                <span className="text-[10.5px] font-bold uppercase leading-4 tracking-[0.525px] text-[#ffffffa6] sm:text-[10px] sm:tracking-[0.05em] sm:text-ck-cream">
                  Delivering to
                </span>
                <span className="min-w-0 flex-1 truncate font-mono text-[11px] leading-4 text-[#ffffffd9] sm:text-[12px] sm:text-ck-ocOnDarkMu">
                  {address ? `${address.label} · ${address.display}` : 'No address selected'}
                </span>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* ══ Body ══ */}
      <div className="mx-auto w-full max-w-[1200px] px-4 pb-6 pt-5 sm:px-5 sm:pb-0 sm:pt-0 md:px-8">
        <div className="grid items-start gap-5 sm:gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
          {/* ── Left column ── */}
          <div className="flex min-w-0 flex-col gap-5 sm:gap-6">
            <section className="flex flex-col gap-3 sm:gap-4">
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="text-[18px] font-bold leading-6 tracking-[-0.2px] text-[#241c18] sm:text-2xl sm:leading-8 sm:tracking-[-0.01em] sm:text-ck-gbInk">
                    Your Swiggy orders
                  </h2>
                  <p className="text-[12px] leading-[17px] text-[#6f655e] sm:text-sm sm:leading-5 sm:text-ck-body">
                    Priced live by Swiggy — tap a coupon to save more
                  </p>
                </div>
                <span className="inline-flex shrink-0 items-center gap-2 rounded-full bg-ck-gbPopLn px-3 py-1.5 text-[12px] leading-4 text-ck-body">
                  {pricing ? (
                    <>
                      <Spinner size={10} /> Pricing…
                    </>
                  ) : (
                    <>
                      <span className="relative inline-flex size-2.5" aria-hidden="true">
                        <span className="absolute inline-flex size-full rounded-full bg-ck-cnSaveInk/50 animate-pulse-ring" />
                        <span className="relative inline-flex size-2.5 rounded-full bg-ck-cnSaveInk" />
                      </span>
                      Priced live
                    </>
                  )}
                </span>
              </div>

              {priceError && (
                <div className="card p-4 border-swiggy-red/40 mb-3">
                  <div className="text-sm font-semibold text-swiggy-red">{priceError}</div>
                  <button onClick={() => void priceOrder()} className="btn-ghost text-sm mt-2">
                    Try again
                  </button>
                </div>
              )}

              {pricing && priced.length === 0 && <PricingSkeleton n={restaurantsInCart.length || 2} />}

              {!pricing && !priceError && priced.length === 0 && (
                <div className="card p-10 text-center">
                  <div className="w-12 h-12 rounded-2xl bg-ck-planWell text-ck-dlgHint grid place-items-center mx-auto">
                    <IconCart size={22} />
                  </div>
                  <p className="mt-3 font-bold text-ck-gbInk">Nothing in the cart yet</p>
                  <Link
                    to="/group"
                    className="inline-flex items-center gap-1 text-sm font-bold text-swiggy-orange mt-1 hover:underline"
                  >
                    Pick some food <IconArrowRight size={14} />
                  </Link>
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                {priced.map((p) => (
                  <OrderCard
                    key={p.part.key}
                    p={p}
                    couponCode={couponBy[p.part.key] ?? p.bill.couponApplied}
                    onCoupon={() => setCouponFor(p.part.key)}
                  />
                ))}
              </div>
            </section>

            {/* Synced delivery — optional (Figma 192:11433) */}
            {restaurantsInCart.length > 0 && (
              <section className="flex flex-col gap-6 rounded-3xl bg-white px-5 pb-8 pt-4 shadow-[0_4px_20px_-2px_rgba(58,47,42,0.06)] sm:px-8">
                {/* The switch and what it does, in one well */}
                <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-ck-planWell p-4">
                  <div className="flex min-w-0 flex-1 items-start gap-3">
                    <span
                      className={`grid size-11 shrink-0 place-items-center rounded-2xl transition ${
                        syncedDelivery
                          ? 'bg-ck-signBadge text-ck-cnRust'
                          : 'bg-ck-cnTrack text-ck-dlgHint'
                      }`}
                    >
                      <IconTruck size={19} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-base font-bold leading-6 text-ck-gbInk">
                          Synced delivery
                        </h2>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[11px] font-bold uppercase leading-4 tracking-[0.04em] ${
                            syncedDelivery
                              ? 'bg-ck-cnRust/10 text-ck-cnRust'
                              : 'bg-ck-cnTrack text-ck-dlgHint'
                          }`}
                        >
                          {syncedDelivery ? 'Active' : 'Off'}
                        </span>
                      </div>
                      <p className="mt-0.5 text-sm leading-5 text-ck-body">
                        {syncedDelivery ? (
                          maxHoldMin > 0 ? (
                            <>
                              Slowest kitchen is ordered first; quicker ones are held back up to{' '}
                              <strong className="font-bold">{maxHoldMin} min</strong> so everything
                              arrives together.{' '}
                              <span className="font-semibold text-ck-cnRust">
                                Keep this tab open while they wait.
                              </span>
                            </>
                          ) : (
                            'All your restaurants have the same ETA — nothing needs holding back.'
                          )
                        ) : (
                          'All orders are placed immediately. Food arrives whenever each kitchen is done.'
                        )}
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="text-sm font-semibold leading-5 text-ck-body">
                      {syncedDelivery ? 'On' : 'Off'}
                    </span>
                    <Toggle
                      on={syncedDelivery}
                      onChange={setSyncedDelivery}
                      label="Toggle synced delivery"
                    />
                  </div>
                </div>

                {/*
                  Shown with sync off too. Turning sync off does not remove
                  the plan, it changes it — the food now arrives in waves,
                  and that is exactly when seeing the order of arrival
                  matters most.
                */}
                <Timeline
                  restaurants={restaurantsInCart}
                  hasInstamart={allAddons.length > 0}
                  baselineMs={baselineMs}
                  synced={syncedDelivery}
                />
              </section>
            )}

            {/* Savings, across the full width of the column */}
            {totalSaved > 0 && (
              <div className="flex items-center justify-between gap-3 rounded-2xl bg-ck-cnSaveBg px-5 py-3.5">
                <span className="inline-flex items-center gap-2.5">
                  <span className="grid size-7 shrink-0 place-items-center rounded-full bg-ck-cnSaveInk text-white">
                    <IconTag size={14} />
                  </span>
                  <span className="text-sm font-bold leading-5 text-ck-cnSaveInk">
                    You saved ₹{Math.round(totalSaved).toLocaleString('en-IN')}
                  </span>
                </span>
                <span className="text-[12px] leading-4 text-ck-cnSaveInk/70">
                  Coupons + free delivery
                </span>
              </div>
            )}

            {/* Group readiness (Figma 192:11528) */}
            <section className="flex flex-col gap-4 rounded-3xl bg-white p-6 shadow-[0_4px_20px_-2px_rgba(58,47,42,0.06)]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-bold leading-7 text-ck-gbInk">Group readiness</h2>
                <span className="text-[12px] leading-4 text-ck-dlgHint">
                  {members.length} total participant{members.length === 1 ? '' : 's'}
                </span>
              </div>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {members.map((m) => {
                  const status = m.isHost ? 'ready' : (m.status ?? 'invited');
                  const meta: Record<string, { label: string; dot: string }> = {
                    invited: { label: 'Invite sent', dot: 'bg-ck-dlgHint' },
                    joined: { label: 'Opened', dot: 'bg-ck-chipSplit' },
                    picking: { label: 'Picking…', dot: 'bg-ck-planOrange' },
                    ready: { label: 'Ready', dot: 'bg-ck-cnSaveInk' },
                  };
                  const sm = meta[status];
                  return (
                    <div
                      key={m.id}
                      className="flex items-center gap-3 rounded-2xl bg-ck-planWell p-3.5"
                    >
                      <div
                        className={`${m.color} grid size-10 shrink-0 place-items-center rounded-full text-sm font-bold text-white shadow-sm`}
                      >
                        {m.initials}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="truncate text-sm font-bold leading-5 text-ck-gbInk">
                            {m.name}
                          </span>
                          {m.isHost && (
                            <span className="shrink-0 rounded-2xl bg-ck-cnTint px-1.5 text-[10px] font-bold uppercase leading-4 tracking-[0.04em] text-ck-gbTintInk">
                              Host
                            </span>
                          )}
                        </div>
                        <span className="mt-0.5 inline-flex items-center gap-1.5 text-[12px] leading-4 text-ck-body">
                          <span className={`size-1.5 rounded-full ${sm.dot}`} /> {sm.label}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>

          {/* ── Bill rail (Figma 192:11570) ── */}
          <aside className="flex min-w-0 flex-col gap-5 sm:gap-4 lg:sticky lg:top-24">
            {totalSaved > 0 && (
              <div className="flex items-center justify-between gap-3 rounded-2xl bg-ck-cnSaveBg px-4 py-3">
                <span className="text-[14px] font-semibold leading-5 text-[#166534] sm:font-bold sm:text-ck-cnSaveInk">
                  You saved ₹{Math.round(totalSaved).toLocaleString('en-IN')}
                </span>
                <span className="text-[12px] leading-4 text-[#166534] sm:text-ck-cnSaveInk/70">
                  Coupons + free delivery
                </span>
              </div>
            )}

            <BillSplit
              bills={priced.map((p) => p.bill)}
              action={
                <button
                  onClick={() => setConfirming(true)}
                  disabled={!canPlace}
                  className="hidden h-14 w-full items-center justify-center gap-2 rounded-full bg-ck-planOrange text-base font-bold text-white shadow-[0_8px_24px_-6px_rgba(249,127,26,0.5)] transition hover:brightness-105 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50 disabled:saturate-50 lg:inline-flex"
                >
                  <IconSparkles size={16} />
                  {placeLabel}
                </button>
              }
            />

            {/* Test mode — mock placement so the flow can be rehearsed safely */}
            <div
              className={`flex items-start gap-3 rounded-[24px] border border-[#e8e2dccc] bg-white p-4 drop-shadow-[0px_2px_6px_#241c180a] sm:rounded-2xl sm:border-0 sm:shadow-[0_4px_20px_-2px_rgba(58,47,42,0.06)] sm:drop-shadow-none ${
                testMode ? 'ring-1 ring-ck-chipSplit/30' : ''
              }`}
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 text-[14px] font-semibold leading-5 text-[#241c18] sm:text-sm sm:font-bold sm:text-ck-gbInk">
                  Test mode
                  {testMode && (
                    <span className="rounded-full bg-ck-chipSplitBg px-1.5 text-[10px] font-bold uppercase leading-4 tracking-[0.04em] text-ck-chipSplit">
                      On
                    </span>
                  )}
                </div>
                <p className="mt-0.5 text-[12px] leading-[17px] text-[#6f655e] sm:leading-4 sm:text-ck-body">
                  {testMode
                    ? 'No real order is placed and nothing is charged — everything else runs for real.'
                    : 'Rehearse the whole flow without placing a real, paid Swiggy order.'}
                </p>
              </div>
              <Toggle on={testMode} onChange={toggleTestMode} label="Toggle test mode" />
            </div>
          </aside>
        </div>
      </div>

      {/* ══ Sticky CTA ══ */}
      {/* Sticky, not fixed: a fixed bar needs the page AND the footer to
          each reserve its height, and the page's reservation then shows as a
          dead band above the footer. */}
      <div className="sticky bottom-0 z-20 border-t border-ck-ocHair sticky-blur lg:hidden">
        <div className="mx-auto flex max-w-5xl items-center gap-3 px-4 pb-[calc(12px+env(safe-area-inset-bottom,0px))] pt-3 sm:px-5 sm:py-3">
          <div className="shrink-0">
            <div className="text-[10px] font-bold uppercase leading-4 tracking-[0.5px] text-ck-dlgHint">
              Total
            </div>
            <div className="text-[18px] font-bold leading-6 tracking-[-0.2px] tabular-nums text-[#241c18] sm:text-xl sm:font-black sm:leading-tight sm:text-ck-gbInk">
              ₹{grandTotal}
            </div>
          </div>
          <button
            onClick={() => setConfirming(true)}
            disabled={!canPlace}
            className="btn-primary min-h-[52px] flex-1 rounded-full text-[15px] font-semibold disabled:opacity-50 disabled:saturate-50 sm:min-h-0 sm:text-base sm:font-bold"
          >
            <IconSparkles size={18} />
            <span className="truncate">{placeLabel}</span>
          </button>
        </div>
      </div>

      {/* Coupon sheet — one restaurant at a time (Swiggy's cart is single-restaurant) */}
      {couponTarget && addressId && (
        <CouponSheet
          open
          addressId={addressId}
          restaurantId={couponTarget.part.restaurant.id}
          restaurantName={
            couponTarget.part.of > 1
              ? `${couponTarget.part.restaurant.name} · order ${couponTarget.part.index} of ${couponTarget.part.of}`
              : couponTarget.part.restaurant.name
          }
          items={couponTarget.part.items}
          appliedCode={couponBy[couponTarget.part.key] ?? couponTarget.bill.couponApplied}
          onApplied={onCouponApplied(couponTarget.part.key)}
          onClose={() => setCouponFor(null)}
        />
      )}

      {/* The gate before real money moves */}
      <RealOrderWarning
        open={confirming}
        lines={[
          ...priced.map((p) => ({
            id: p.part.key,
            label:
              p.part.of > 1
                ? `${p.part.restaurant.name} (${p.part.index}/${p.part.of})`
                : p.part.restaurant.name,
            sublabel: `${p.itemCount} item${p.itemCount === 1 ? '' : 's'}`,
            amount: p.bill.toPay,
          })),
          ...(allAddons.length > 0
            ? [
                {
                  id: 'instamart',
                  label: 'Instamart supplies',
                  sublabel: `${addonCount} item${addonCount === 1 ? '' : 's'} · one order`,
                  amount: addonTotal,
                },
              ]
            : []),
        ]}
        total={grandTotal + (allAddons.length > 0 ? addonTotal : 0)}
        addressLabel={address?.label}
        busy={placing}
        testMode={testMode}
        onToggleTestMode={() => toggleTestMode(!testMode)}
        confirmLabel={testMode ? 'Yes, place test orders' : undefined}
        note={
          syncedDelivery && maxHoldMin > 0
            ? `Synced delivery: the quicker kitchens are held back up to ${maxHoldMin} min so everything arrives together. Keep this tab open — or turn sync off to place all ${priced.length} now.`
            : undefined
        }
        onConfirm={() => void placeForReal()}
        onCancel={() => setConfirming(false)}
      />

      {(placing || placedOrders) && (
        <PlacingOverlay
          placing={placing}
          results={placedOrders}
          count={priced.length}
          hasAddons={allAddons.length > 0}
          instamart={instamartResult}
          holding={holding}
          onSkipWait={() => {
            skipWaitRef.current = true;
          }}
        />
      )}

    </div>
  );
}

/* ────────────────────────── pieces ────────────────────────── */

/**
 * One figure in the hero's bottom strip (Figma 192:11316).
 *
 * Inline rather than tiled: four cards gave equal visual weight to a count and
 * a delivery address, when the counts are a glance and the address is the thing
 * worth checking. The hairline separator is drawn after each but the last, so
 * the row reads as one sentence of numbers.
 */
function HeroStat({ label, value, last }: { label: string; value: number; last?: boolean }) {
  return (
    <span className="inline-flex items-baseline gap-2">
      <span className="text-2xl font-extrabold leading-8 tabular-nums text-ck-cream">{value}</span>
      <span className="text-[11px] font-medium uppercase leading-4 tracking-[0.05em] text-ck-ocOnDarkMu">
        {label}
      </span>
      {!last && (
        <span className="pl-2 text-[12px] leading-4 text-white/20" aria-hidden="true">
          |
        </span>
      )}
    </span>
  );
}

/**
 * One real Swiggy order (Figma 192:11357).
 *
 * The three bill figures sit on a single pill rather than three tiles: they are
 * components of the one number above them, not three facts of equal standing,
 * and the frame reads them as a sentence — items · delivery · taxes.
 */
function OrderCard({
  p,
  couponCode,
  onCoupon,
}: {
  p: Priced;
  couponCode?: string;
  onCoupon: () => void;
}) {
  const r = p.part.restaurant;
  const bill = p.bill;
  const split = p.part.of > 1;

  return (
    <div className="flex flex-col justify-between rounded-3xl bg-white p-5 shadow-[0_4px_20px_-2px_rgba(58,47,42,0.06)]">
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 gap-3">
            <FoodImage
              src={r.imageUrl}
              alt={r.name}
              className="size-14 shrink-0 rounded-2xl shadow-sm"
            />
            <div className="flex min-w-0 flex-col gap-0.5">
              <div className="flex min-w-0 items-center gap-1.5">
                <h3 className="truncate text-base font-bold leading-6 text-ck-gbInk">{r.name}</h3>
                {split && (
                  <span className="shrink-0 rounded-full bg-ck-cnTint px-1.5 text-[10px] font-bold uppercase leading-4 tracking-[0.04em] text-ck-cnRust">
                    {p.part.index}/{p.part.of}
                  </span>
                )}
              </div>
              <p className="truncate text-[13px] leading-5 text-ck-body">
                {p.itemCount} item{p.itemCount === 1 ? '' : 's'}
                {r.etaMin > 0 && ` · ${r.etaMin} min`}
                {r.areaName && ` · ${r.areaName}`}
              </p>
            </div>
          </div>
          <div className="shrink-0 text-right">
            <div className="text-xl font-extrabold leading-7 tabular-nums text-ck-gbInk">
              ₹{bill.toPay}
            </div>
            <div className="text-[10px] font-bold uppercase leading-4 tracking-[0.05em] text-ck-dlgHint">
              To pay
            </div>
          </div>
        </div>

        {/* Real Swiggy bill breakdown */}
        <div className="mt-4 flex items-center justify-between gap-2 rounded-[48px] bg-ck-ocTile px-3.5 py-2 text-[12px] leading-4">
          <BillBit value={`₹${bill.itemTotal}`} label="Items" />
          <span className="text-ck-dlgHint/50" aria-hidden="true">
            ·
          </span>
          <BillBit
            value={bill.deliveryCharge === 0 ? 'Free' : `₹${bill.deliveryCharge}`}
            label="Delivery"
            tone={bill.deliveryCharge === 0 ? 'green' : undefined}
          />
          <span className="text-ck-dlgHint/50" aria-hidden="true">
            ·
          </span>
          <BillBit value={`₹${Math.round(bill.taxesAndCharges)}`} label="Taxes" />
        </div>
      </div>

      {/* Coupon row */}
      <button
        type="button"
        onClick={onCoupon}
        className={`mt-4 flex w-full items-center gap-2.5 rounded-2xl p-3 text-left transition ${
          couponCode ? 'bg-ck-cnSaveBg hover:brightness-[0.98]' : 'bg-ck-planWell hover:brightness-[0.98]'
        }`}
      >
        <span
          className={`grid size-8 shrink-0 place-items-center rounded-lg ${
            couponCode ? 'bg-ck-cnSaveInk text-white' : 'bg-ck-signBadge text-ck-cnRust'
          }`}
        >
          {couponCode ? <IconCheck size={15} /> : <IconTag size={15} />}
        </span>
        <span className="min-w-0 flex-1">
          {couponCode ? (
            <>
              <span className="block truncate text-sm font-bold leading-5 text-ck-cnSaveInk">
                {couponCode} applied
                {bill.couponDiscount > 0 && ` · saved ₹${bill.couponDiscount}`}
              </span>
              <span className="block text-[11px] leading-4 text-ck-cnSaveInk/70">
                Tap to change coupon
              </span>
            </>
          ) : (
            <>
              <span className="block text-sm font-bold leading-5 text-ck-gbInk">Apply a coupon</span>
              <span className="block text-[11px] leading-4 text-ck-dlgHint">
                See Swiggy offers for this basket
              </span>
            </>
          )}
        </span>
        <IconArrowRight size={16} className="shrink-0 text-ck-dlgHint" />
      </button>

      {p.overCap && (
        <div className="mt-3 rounded-2xl bg-red-50 px-3.5 py-2.5 text-[12px] font-semibold leading-4 text-swiggy-red">
          ₹{bill.toPay} still exceeds Swiggy&rsquo;s ₹{SWIGGY_CAP} per-order limit even on its own —
          this single dish can&rsquo;t be ordered through Swiggy. Remove it to continue.
        </div>
      )}
    </div>
  );
}

function BillBit({ value, label, tone }: { value: string; label: string; tone?: 'green' }) {
  return (
    <span className="inline-flex min-w-0 items-baseline gap-1 truncate">
      <span
        className={`font-bold tabular-nums ${tone === 'green' ? 'text-ck-cnSaveInk' : 'text-ck-gbInk'}`}
      >
        {value}
      </span>
      <span className="uppercase tracking-[0.04em] text-ck-dlgHint">{label}</span>
    </span>
  );
}

function PricingSkeleton({ n }: { n: number }) {
  return (
    <div className="space-y-3">
      {Array.from({ length: Math.min(n, 3) }).map((_, i) => (
        <div key={i} className="card p-4 animate-pulse">
          <div className="flex gap-3">
            <div className="w-14 h-14 rounded-xl bg-ck-cnTrack shrink-0" />
            <div className="flex-1 space-y-2">
              <div className="h-4 w-1/2 bg-ck-cnTrack rounded" />
              <div className="h-3 w-1/3 bg-ck-cnTrack rounded" />
              <div className="h-8 bg-ck-cnTrack rounded mt-2" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

function PlacingOverlay({
  placing,
  results,
  count,
  hasAddons,
  instamart,
  holding,
  onSkipWait,
}: {
  placing: boolean;
  results: PlacedOrder[] | null;
  count: number;
  hasAddons: boolean;
  instamart: { orderId?: string; error?: string } | null;
  holding: { name: string; until: number } | null;
  onSkipWait: () => void;
}) {
  return (
    <div className="fixed inset-0 bg-ck-ink/60 backdrop-blur-sm z-50 grid place-items-center px-5 animate-fade-in">
      <div className="relative bg-white rounded-3xl max-w-sm w-full shadow-floating animate-pop overflow-hidden">
        <div className="relative bg-gradient-to-br from-swiggy-orange to-cater-coral px-6 pt-8 pb-7 text-center overflow-hidden">
          {!placing &&
            CONFETTI.map((c, i) => (
              <span
                key={i}
                className="confetti-piece"
                style={{ left: c.left, top: c.top, animationDelay: c.delay }}
              >
                {c.emoji}
              </span>
            ))}
          <div className="relative w-20 h-20 mx-auto grid place-items-center">
            <span className="absolute inset-0 rounded-full bg-white/25 animate-pulse-ring" />
            <span className="relative w-20 h-20 rounded-full bg-white grid place-items-center text-swiggy-orange shadow-glow animate-float">
              <IconGift size={38} />
            </span>
          </div>
          <h2 className="relative font-black text-2xl mt-4 tracking-tight text-white">
            {placing ? 'Placing on Swiggy…' : "You're all set!"}
          </h2>
          <p className="relative text-[13px] text-white/85 mt-1.5 leading-relaxed">
            {placing
              ? 'One restaurant at a time — please don’t close this tab.'
              : 'Your orders are live on Swiggy.'}
          </p>
        </div>

        <div className="p-5 space-y-2.5">
          {holding && (
            <HoldCountdown until={holding.until} name={holding.name} onSkip={onSkipWait} />
          )}

          {placing && !holding && (
            <div className="flex items-center justify-center gap-2 text-[12px] font-semibold text-ck-dlgHint py-2">
              <Spinner />
              Placing {count} order{count === 1 ? '' : 's'}…
            </div>
          )}

          {results?.map((o) => (
            <div key={o.part.key} className="flex items-center gap-3">
              <span
                className={`w-9 h-9 rounded-xl grid place-items-center shrink-0 ${
                  o.orderId ? 'bg-orange-50 text-swiggy-orange' : 'bg-red-50 text-swiggy-red'
                }`}
              >
                {o.orderId ? <IconStore size={17} /> : <IconBolt size={17} />}
              </span>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-bold text-ck-gbInk leading-tight truncate">
                  {o.part.restaurant.name}
                  {o.part.of > 1 && (
                    <span className="text-ck-dlgHint font-semibold">
                      {' '}({o.part.index}/{o.part.of})
                    </span>
                  )}
                </div>
                <div className="text-[12px] text-ck-dlgHint leading-tight mt-0.5 truncate">
                  {o.orderId ? `Order ${o.orderId}` : o.error}
                </div>
              </div>
              {o.orderId ? (
                <span className="w-5 h-5 rounded-full bg-swiggy-green grid place-items-center text-white shrink-0">
                  <IconCheck size={12} />
                </span>
              ) : (
                <span className="text-[11px] font-bold text-swiggy-red shrink-0">Failed</span>
              )}
            </div>
          ))}

          {hasAddons && (
            <div className="flex items-center gap-3 pt-1">
              <span
                className={`w-9 h-9 rounded-xl grid place-items-center shrink-0 ${
                  instamart?.error ? 'bg-red-50 text-swiggy-red' : 'bg-purple-50 text-swiggy-mart'
                }`}
              >
                <IconTruck size={17} />
              </span>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-bold text-ck-gbInk leading-tight">
                  Instamart supplies
                </div>
                <div className="text-[12px] text-ck-dlgHint leading-tight mt-0.5 truncate">
                  {placing && !instamart
                    ? 'Placing…'
                    : instamart?.orderId
                      ? `Order ${instamart.orderId}`
                      : instamart?.error ?? 'One order, arrives ~15 min before the food'}
                </div>
              </div>
              {instamart?.orderId ? (
                <span className="w-5 h-5 rounded-full bg-swiggy-green grid place-items-center text-white shrink-0">
                  <IconCheck size={12} />
                </span>
              ) : instamart?.error ? (
                <span className="text-[11px] font-bold text-swiggy-red shrink-0">Failed</span>
              ) : null}
            </div>
          )}

          {results?.some((o) => o.orderId) && (
            <div className="pt-3 flex items-center justify-center gap-2 text-[12px] font-semibold text-ck-dlgHint">
              <Spinner />
              Opening your event…
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * Sleep until `dueAt`, but let the user skip the wait (they may not want to keep
 * the tab open for 30 minutes). Polls in 1s steps so the countdown can tick.
 */
async function waitUntil(dueAt: number, skipRef: { current: boolean }) {
  while (Date.now() < dueAt && !skipRef.current) {
    await new Promise((r) => setTimeout(r, 1000));
  }
  skipRef.current = false;
}

function Toggle({
  on,
  onChange,
  label,
}: {
  on: boolean;
  onChange: (v: boolean) => void;
  label: string;
}) {
  return (
    <button
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={() => onChange(!on)}
      className={`relative w-12 h-7 rounded-full transition-colors shrink-0 ${
        on ? 'bg-ck-cnRust' : 'bg-ck-cnTrack'
      }`}
    >
      <span
        className={`absolute top-1 w-5 h-5 rounded-full bg-white shadow-md transition-all ${
          on ? 'left-6' : 'left-1'
        }`}
      />
    </button>
  );
}

/** Live countdown while a staggered order is held back. */
function HoldCountdown({ until, name, onSkip }: { until: number; name: string; onSkip: () => void }) {
  const [, tick] = useState(0);
  useEffect(() => {
    const t = setInterval(() => tick((n) => n + 1), 1000);
    return () => clearInterval(t);
  }, []);

  const left = Math.max(0, until - Date.now());
  const mm = Math.floor(left / 60000);
  const ss = Math.floor((left % 60000) / 1000);

  return (
    <div className="rounded-2xl bg-amber-50 border border-amber-100 p-4 text-center">
      <div className="text-[11px] uppercase tracking-[0.12em] font-bold text-amber-700">
        Holding back for synced arrival
      </div>
      <div className="text-3xl font-black tabular-nums text-amber-900 mt-1">
        {mm}:{String(ss).padStart(2, '0')}
      </div>
      <p className="text-[12px] text-amber-800 mt-1 leading-snug">
        <strong>{name}</strong> is a quicker kitchen, so we're waiting before ordering it. Keep this
        tab open.
      </p>
      <button
        onClick={onSkip}
        className="mt-2.5 text-[12px] font-bold text-amber-900 underline hover:no-underline"
      >
        Skip the wait — order now
      </button>
    </div>
  );
}

const CONFETTI = [
  { emoji: '🎉', left: '10%', top: '60%', delay: '0s' },
  { emoji: '✨', left: '30%', top: '70%', delay: '0.15s' },
  { emoji: '🎊', left: '60%', top: '65%', delay: '0.3s' },
  { emoji: '🥳', left: '80%', top: '70%', delay: '0.45s' },
  { emoji: '🍕', left: '20%', top: '75%', delay: '0.6s' },
  { emoji: '🥤', left: '70%', top: '78%', delay: '0.75s' },
  { emoji: '⭐', left: '45%', top: '72%', delay: '0.2s' },
  { emoji: '🎈', left: '55%', top: '80%', delay: '0.5s' },
];
