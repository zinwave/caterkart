import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import type { Member } from '../data/mock';
import type { Dish, Menu, Restaurant } from '../lib/mcp/types';
import RestaurantCard, { FoodImage } from '../components/RestaurantCard';
import DishRow from '../components/DishRow';
import FilterBar from '../components/FilterBar';
import {
  applyToDishes, applyToRestaurants, defaultFilters, RestaurantFilters,
} from '../utils/filters';
import { MemberAvatar } from '../components/MemberAvatar';
import GroupRail from '../components/GroupRail';
import GroupBar from '../components/GroupBar';
import icBag from '../assets/gc/bag.svg';
import icEmptyCart from '../assets/gc/empty.svg';
import { useNavigate } from 'react-router-dom';
import type { CartLine } from '../state/CelebrationContext';
import { useCelebration } from '../state/CelebrationContext';
import { useSwiggy } from '../state/SwiggyContext';
import { useMenu, useRestaurants } from '../hooks/useSwiggyData';
import {
  IconArrowRight, IconPlus, IconClose, IconStore, IconClock, IconStar,
  IconTruck, IconSparkles, IconCart, IconSearch, IconAlertTriangle,
  IconMapPin, IconRefresh, IconCheck, IconChevronDown,
  SwiggyMark,
} from '../components/icons/Icons';
import { AFTER_CART, SHOW_INSTAMART_STEP } from '../config/features';

const SWIGGY_ORDER_CAP = 1000;

export default function GroupCart() {
  const navigate = useNavigate();
  const {
    carts, allLines, addLine, changeQty,
    members, host, guests,
    foodTotal, restaurantsInCart,
  } = useCelebration();

  const { connected, addressId, address, connect } = useSwiggy();

  const [openRestaurant, setOpenRestaurant] = useState<Restaurant | null>(null);
  const [filters, setFilters] = useState<RestaurantFilters>(defaultFilters);

  /** Who the next dish gets attributed to. Defaults to the host. */
  const [pickingId, setPickingId] = useState<string>(host.id);
  const picking = useMemo(
    () => members.find((m) => m.id === pickingId) ?? host,
    [members, pickingId, host],
  );

  // Swiggy searches server-side — the query goes to it, not to a local array.
  const {
    data: searchResults, loading: loadingRestaurants, error: restaurantsError, reload: reloadRestaurants,
  } = useRestaurants(filters.q);

  // Menus are a separate per-restaurant call — nothing to read off the restaurant.
  const menu = useMenu(openRestaurant?.id ?? null);

  const otherRestaurants = useMemo(
    () => searchResults.filter((r) => !restaurantsInCart.some((rc) => rc.id === r.id)),
    [searchResults, restaurantsInCart]
  );

  const filteredOthers = useMemo(
    () => applyToRestaurants(otherRestaurants, filters),
    [otherRestaurants, filters]
  );

  // Group EVERY line — the host's own picks AND every guest's picks that have
  // synced from the backend — so guests' restaurants show their items, not ₹0.
  const linesByRestaurant = useMemo(() => {
    const map: Record<string, typeof allLines> = {};
    allLines.forEach((l) => {
      (map[l.restaurantId] = map[l.restaurantId] || []).push(l);
    });
    return map;
  }, [allLines]);

  const subtotalFor = (rid: string) =>
    (linesByRestaurant[rid] ?? []).reduce((s, l) => s + l.dish.price * l.qty, 0);

  const itemCountFor = (rid: string) =>
    (linesByRestaurant[rid] ?? []).reduce((s, l) => s + l.qty, 0);

  /**
   * The context mutates cart lines BY INDEX, so every stepper action first has to
   * resolve (dish, member, restaurant) → index into `carts`.
   */
  const lineIndexOf = useCallback(
    (dishId: string, memberId: string, restaurantId: string) =>
      carts.findIndex(
        (l) => l.dish.id === dishId && l.pickedBy.id === memberId && l.restaurantId === restaurantId,
      ),
    [carts],
  );

  /** Qty of a dish for the member currently picking, in the open restaurant. */
  const qtyFor = useCallback(
    (dish: Dish) => {
      if (!openRestaurant) return 0;
      const i = lineIndexOf(dish.id, picking.id, openRestaurant.id);
      return i >= 0 ? carts[i].qty : 0;
    },
    [carts, lineIndexOf, openRestaurant, picking.id],
  );

  const addDish = useCallback(
    (dish: Dish) => {
      if (!openRestaurant || !openRestaurant.isOpen || !dish.inStock) return;
      addLine(dish, openRestaurant, picking);
    },
    [addLine, openRestaurant, picking],
  );

  const incDish = useCallback(
    (dish: Dish) => {
      if (!openRestaurant) return;
      const i = lineIndexOf(dish.id, picking.id, openRestaurant.id);
      if (i >= 0) changeQty(i, 1);
      else addDish(dish);
    },
    [addDish, changeQty, lineIndexOf, openRestaurant, picking.id],
  );

  const decDish = useCallback(
    (dish: Dish) => {
      if (!openRestaurant) return;
      const i = lineIndexOf(dish.id, picking.id, openRestaurant.id);
      if (i >= 0) changeQty(i, -1); // context drops the line when it hits 0
    },
    [changeQty, lineIndexOf, openRestaurant, picking.id],
  );

  /*
   * The rail edits lines directly. incDish/decDish above are bound to the
   * OPEN restaurant and the member currently being picked for, which is
   * right inside the menu sheet and wrong here: the rail shows every guest's
   * tab at once, so a stepper there must move the line it sits on rather
   * than whatever the page happens to be focused on.
   */
  const stepLine = useCallback(
    (line: CartLine, delta: number) => {
      const i = allLines.indexOf(line);
      if (i >= 0) changeQty(i, delta);
    },
    [allLines, changeQty],
  );
  const incLine = useCallback((l: CartLine) => stepLine(l, 1), [stepLine]);
  const decLine = useCallback((l: CartLine) => stepLine(l, -1), [stepLine]);

  /** Name + ETA for each restaurant a line points at. */
  const restaurantsById = useMemo(() => {
    const map: Record<string, { id: string; name: string; etaMins?: number }> = {};
    [...restaurantsInCart, ...searchResults].forEach((r) => {
      if (!map[r.id]) map[r.id] = { id: r.id, name: r.name, etaMins: r.etaMin };
    });
    return map;
  }, [restaurantsInCart, searchResults]);

  // status counts
  const readyCount = guests.filter((g) => g.status === 'ready').length + 1; // host
  const pickingCount = guests.filter((g) => g.status === 'picking' || g.status === 'joined').length;
  const invitedCount = guests.filter((g) => g.status === 'invited').length;

  const totalItems = allLines.reduce((s, l) => s + l.qty, 0);

  // The frame pins a cart summary to the bottom on a phone; the shared footer
  // reserves exactly its height through this.
  // On a phone the rail is a sheet (Figma 505:16217), opened from that bar.
  const [cartOpen, setCartOpen] = useState(false);

  function openMenu(r: Restaurant) {
    if (!r.isOpen) return; // Swiggy would refuse the order anyway
    setOpenRestaurant(r);
  }

  if (members.length === 1) {
    // host only — guests not added yet
    return (
      <div className="min-h-screen bg-ck-cream">
        <div className="mx-auto max-w-[1200px] px-5 py-20 text-center">
          <div className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-white text-ck-gcOrange shadow-[0_1px_2px_rgba(56,47,43,0.06)]">
            <IconAlertTriangle size={24} />
          </div>
          <h1 className="text-[28px] font-extrabold tracking-tight text-ck-gcInk">
            Add some guests first
          </h1>
          <p className="mx-auto mt-3 max-w-sm text-[15px] leading-6 text-ck-ocLabel">
            CaterKart works best when there's at least one other person — different cravings is the
            whole point. Head back to add a guest.
          </p>
          <Link
            to="/create"
            className="mt-7 inline-flex h-14 items-center justify-center rounded-full bg-ck-gcOrange px-8 text-[16px] font-bold text-ck-gcInk transition hover:brightness-105"
          >
            ← Add guests
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#faf8f5] lg:bg-ck-cream">
     <div className="mx-auto max-w-[1200px] px-4 pb-6 pt-5 sm:px-5 lg:py-10">
      {/* ── Title block — Figma 505:16595 (phone) / 7:3170 (desktop) ── */}
      <div className="reveal">
        <h1 className="text-[36px] font-extrabold leading-[42px] tracking-[-0.8px] text-[#241c18] lg:text-[48px] lg:leading-[56px] lg:tracking-[-1.5%] lg:text-ck-gcInk">
          Build the{' '}
          <span className="text-[#c2410c] lg:text-ck-ocInkOr">group cart</span>
        </h1>
        <p className="mt-2 max-w-[600px] text-[14px] leading-5 text-[#6f655e] lg:mt-3 lg:text-base lg:leading-6 lg:text-ck-ocLabel">
          Everyone picks from any restaurant. CaterKart places each one on Swiggy and staggers them
          so the whole spread lands together.
        </p>
        {address && (
          <div className="mt-2 inline-flex max-w-full items-center gap-1.5 text-[12px] text-[#6f655e] lg:mt-4 lg:gap-2 lg:rounded-full lg:bg-white lg:px-4 lg:py-2.5 lg:text-[13px] lg:shadow-[0_1px_2px_rgba(56,47,43,0.06)]">
            <span className="shrink-0 text-[#f5721e] lg:text-ck-gcOrange"><IconMapPin size={14} /></span>
            <span className="shrink-0">Delivering to</span>
            <span className="shrink-0 font-semibold text-[#241c18] lg:font-bold lg:text-ck-gcInk">{address.label}</span>
            <span className="hidden shrink-0 text-ck-ocOnDarkMu lg:inline">·</span>
            <span className="hidden truncate lg:inline">{address.display}</span>
          </div>
        )}
      </div>

      {/*
        The picker used to live inside the rail. It moved here because the
        rail now lists everyone's items and would have had two different
        member UIs stacked in one card — and because "who am I ordering for"
        has to stay answerable while the restaurant grid scrolls, which a
        bar above the grid does and a rail beside it does not on mobile.
      */}
      <div className="relative z-20 mt-5 lg:sticky lg:top-[84px] lg:mt-6">
        <GroupBar
          members={members}
          pickingId={picking.id}
          onPick={setPickingId}
          readyCount={readyCount}
          notOpenedCount={invitedCount}
          onInvite={() => navigate('/create')}
        />
      </div>

      {/* ── Two columns: the picking surface, and the rail that answers
           "who for, and what so far" while you scroll it. ── */}
      <div className="mt-5 grid items-start gap-5 lg:mt-8 lg:gap-8 lg:grid-cols-[minmax(0,1fr)_392px] lg:gap-12">
       <div className="min-w-0">

      {/* Carts grouped per restaurant */}
      {restaurantsInCart.length > 0 && (
        <div className="mt-8">
          <div className="mb-4 flex items-center gap-2.5">
            <span className="h-4 w-1 rounded-full bg-ck-gcOrange" aria-hidden="true" />
            <span className="text-[12px] font-bold uppercase tracking-[0.06em] text-ck-ocLabel">
              Your picks · {restaurantsInCart.length} restaurant{restaurantsInCart.length > 1 ? 's' : ''}
            </span>
          </div>

          <div className="space-y-4">
            {restaurantsInCart.map((r) => {
              const sub = subtotalFor(r.id);
              const willSplit = sub > SWIGGY_ORDER_CAP;
              return (
                <div
                  key={r.id}
                  className="overflow-hidden rounded-2xl bg-white shadow-[0_1px_2px_rgba(56,47,43,0.06),0_8px_24px_-12px_rgba(56,47,43,0.12)]"
                >
                  {/* Restaurant header */}
                  <div className="flex items-center gap-3 border-b border-ck-ocHair px-4 py-3">
                    <FoodImage
                      src={r.imageUrl}
                      alt={r.name}
                      className="w-11 h-11 rounded-xl shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="truncate text-[15px] font-bold text-ck-gcInk">{r.name}</div>
                      <div className="mt-0.5 flex items-center gap-2 text-[12px] text-ck-ocLabel">
                        <span className="inline-flex items-center gap-1 font-semibold text-swiggy-green">
                          <IconStar size={12} /> {r.rating != null ? r.rating.toFixed(1) : 'New'}
                        </span>
                        <span className="text-ck-ocHair">·</span>
                        <span className="inline-flex items-center gap-1"><IconClock size={12} /> {r.etaMin} min</span>
                      </div>
                    </div>
                    <button
                      onClick={() => openMenu(r)}
                      disabled={!r.isOpen}
                      className="inline-flex shrink-0 items-center gap-1 rounded-lg px-2.5 py-1.5 text-[13px] font-bold text-ck-gcOrange transition hover:bg-ck-ocPeach disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent"
                    >
                      <IconPlus size={14} /> {r.isOpen ? 'Add more' : 'Closed'}
                    </button>
                  </div>

                  {/* Lines */}
                  <div className="divide-y divide-ck-ocHair">
                    {linesByRestaurant[r.id]?.map((l, li) => {
                      // Only the host's OWN lines live in `carts` and are editable;
                      // guest picks are backend-owned, so they render read-only.
                      const idx = carts.indexOf(l);
                      const editable = idx >= 0;
                      return (
                        <div
                          key={`${l.dish.id}-${l.pickedBy.id}-${li}`}
                          className="px-4 py-2.5 flex items-center gap-3"
                        >
                          <VegDot veg={l.dish.veg} />
                          <div className="flex-1 min-w-0">
                            <div className="truncate text-[15px] font-semibold leading-tight text-ck-gcInk">{l.dish.name}</div>
                            <div className="mt-1 flex items-center gap-1.5 text-[12px] text-ck-ocLabel">
                              for <MemberAvatar m={l.pickedBy} size={16} /> {l.pickedBy.name.split(' ')[0]}
                              {!editable && (
                                <span className="ml-1 rounded bg-ck-planWell px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-ck-ocLabel">
                                  guest
                                </span>
                              )}
                            </div>
                          </div>
                          {editable ? (
                            <QtyStepper qty={l.qty} onDec={() => changeQty(idx, -1)} onInc={() => changeQty(idx, 1)} />
                          ) : (
                            <span className="shrink-0 px-2 text-[15px] font-bold tabular-nums text-ck-ocLabel">
                              × {l.qty}
                            </span>
                          )}
                          <div className="w-16 shrink-0 text-right text-[15px] font-bold tabular-nums text-ck-gcInk">₹{l.dish.price * l.qty}</div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Per-restaurant footer */}
                  <div className="flex items-center justify-between gap-3 border-t border-ck-ocHair bg-ck-planWell px-4 py-2.5 text-[12px]">
                    <span className="inline-flex min-w-0 items-center gap-1.5 text-ck-ocLabel">
                      <IconStore size={13} className="shrink-0" />
                      <span className="truncate">
                        {willSplit
                          ? <>Placed as <b className="font-bold text-ck-gcInk">2 Swiggy orders</b> (₹1,000 cap)</>
                          : <>Placed as <b className="font-bold text-ck-gcInk">1 Swiggy order</b></>}
                      </span>
                    </span>
                    <span className="shrink-0 tabular-nums text-ck-ocLabel">
                      Subtotal <b className="font-bold text-ck-gcInk">₹{sub}</b>
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/*
        Figma 505:16896 — on a phone the cart's resting state is this dashed
        card rather than the dark rail, which has moved into a sheet.
      */}
      {carts.length === 0 && (
        <div className="mb-5 flex flex-col gap-3 rounded-[24px] border border-dashed border-[#f5dec9] bg-white p-[17px] lg:hidden">
          <div className="flex items-start gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[#fff3eb]">
              <img src={icEmptyCart} alt="" aria-hidden="true" width={20} height={20} className="size-5" />
            </span>
            <div className="min-w-0 flex flex-col gap-0.5">
              <div className="text-[14px] font-semibold leading-[18px] text-[#241c18]">
                Empty cart: Group members browsing
              </div>
              <div className="text-[12px] leading-[17px] text-[#6f655e]">
                Tap any kitchen below to add dishes on behalf of{' '}
                <span className="text-[#f5721e]">{picking.name}</span>.
              </div>
            </div>
          </div>
          <span className="self-start rounded-full bg-[#f3efea] px-3 py-1 text-[11px] leading-4 tracking-[0.5px] text-[#6f655e]">
            Step 2: Cart Building
          </span>
        </div>
      )}

      {/* Add another restaurant */}
      <div className="mt-9">
        <div className="mb-4 flex items-center gap-2.5">
          <span className="h-4 w-1 rounded-full bg-ck-gcOrange" aria-hidden="true" />
          <span className="text-[12px] font-bold uppercase tracking-[0.06em] text-ck-ocLabel">
            {restaurantsInCart.length === 0 ? 'Pick your first restaurant' : 'Add another restaurant'}
          </span>
        </div>

        {!addressId ? (
          <AddressGate connected={connected} onConnect={() => void connect()} />
        ) : (
          <>
            <FilterBar filters={filters} setFilters={setFilters} className="mb-4" />

            {restaurantsError ? (
              <ErrorPanel message={restaurantsError} onRetry={reloadRestaurants} />
            ) : loadingRestaurants && filteredOthers.length === 0 ? (
              <div className="skeleton-stagger grid grid-cols-2 gap-3 lg:gap-6">
                {[0, 1, 2, 3].map((i) => <RestaurantSkeleton key={i} />)}
              </div>
            ) : filteredOthers.length === 0 ? (
              <div className="rounded-2xl bg-white p-10 text-center shadow-[0_1px_2px_rgba(56,47,43,0.06)]">
                <div className="mx-auto mb-3 grid h-14 w-14 place-items-center rounded-2xl bg-ck-planWell text-ck-ocLabel">
                  <IconSearch size={24} />
                </div>
                <div className="text-[17px] font-bold text-ck-gcInk">No restaurants match</div>
                <div className="mx-auto mb-5 mt-1.5 max-w-sm text-[13px] leading-5 text-ck-ocLabel">
                  {searchResults.length > 0 && otherRestaurants.length === 0
                    ? "You've added every restaurant Swiggy returned — go pick some dishes above."
                    : 'Swiggy found nothing nearby for this search. Try another dish, or clear the filters.'}
                </div>
                <button
                  onClick={() => setFilters(defaultFilters())}
                  className="inline-flex h-11 items-center justify-center rounded-full bg-ck-ocPeach px-6 text-[14px] font-bold text-ck-ocInkOr transition hover:brightness-95"
                >
                  Clear filters
                </button>
              </div>
            ) : (
              <div className={loadingRestaurants ? 'opacity-60 transition-opacity' : 'transition-opacity'}>
                <div className="grid grid-cols-2 gap-3 lg:gap-6">
                  {filteredOthers.map((r) => (
                    <RestaurantCard key={r.id} r={r} onClick={() => openMenu(r)} />
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Orchestration note (MCP) */}
      {restaurantsInCart.length > 0 && (
        <div className="mt-6 flex items-start gap-3 rounded-2xl bg-ck-ocPeach/60 p-4">
          <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white text-ck-gcOrange shadow-[0_1px_2px_rgba(56,47,43,0.06)]">
            <IconTruck size={20} />
          </div>
          <div className="text-[13px]">
            <div className="flex items-center gap-1.5 font-bold text-ck-gcInk">
              Synced delivery is on <IconSparkles size={14} className="text-ck-gcOrange" />
            </div>
            <div className="mt-1 leading-relaxed text-ck-ocLabel">
              We stagger placement across {restaurantsInCart.length} restaurant{restaurantsInCart.length > 1 ? 's' : ''} on Swiggy so everything
              arrives within ~5 min of each other. Any order over ₹1,000 is split and reconciled automatically —
              you never see the seam.
            </div>
          </div>
        </div>
      )}

       </div>

       {/* ── Rail. Sticky below the app header, so who-am-I-picking-for and the
            running total stay answerable while the restaurant list scrolls. ── */}
       {/*
         Source order is main-then-rail for desktop reading order, but below
         `lg` the rail jumps above the list: it holds "picking for" (wanted
         before you start picking) and the forward step, which used to live in
         a fixed bottom bar. Trade-off accepted — the CTA sits high on mobile
         rather than pinned, which the 1280 frame does not cover.
       */}
       {/* Backdrop for the phone sheet. */}
       {cartOpen && (
         <button
           type="button"
           aria-label="Close group cart"
           onClick={() => setCartOpen(false)}
           className="fixed inset-0 z-40 bg-black/50 lg:hidden"
         />
       )}
       <aside
         className={`lg:order-none lg:static lg:block lg:sticky lg:top-24 ${
           cartOpen ? 'fixed inset-x-0 bottom-0 z-50' : 'hidden'
         }`}
       >
         {/*
           Delivery and taxes are Swiggy's and are only known once Confirm
           prices each cart against them — there is no quote at this stage.
           The frame shows figures here; inventing them would put a total on
           screen we cannot honour, so the rail passes zero and labels them
           as quoted at checkout.
         */}
         <GroupRail
           members={members}
           carts={allLines}
           restaurantsById={restaurantsById}
           onInc={incLine}
           onDec={decLine}
           foodTotal={foodTotal}
           deliveryTotal={null}
           taxesTotal={null}
           ctaTo={AFTER_CART}
           ctaLabel={SHOW_INSTAMART_STEP ? 'Instamart sides' : 'Review order'}
           ctaDisabled={carts.length === 0}
           instamartTo={SHOW_INSTAMART_STEP ? AFTER_CART : undefined}
         />
       </aside>
      </div>
     </div>

      {/*
        ── Fixed cart bar (Figma 505:16919) ──
        Phones only. The rail above already itemises the cart; this keeps the
        running total and the two moves — back to guests, on to the next step
        — in reach while the restaurant grid scrolls.
      */}
{/* Sticky, not fixed: a fixed bar needs the page AND the footer to
          each reserve its height, and the page's reservation then shows as a
          dead band above the footer. */}
      <div className="sticky bottom-0 z-30 flex flex-col gap-2.5 border-t border-[#e8e2dc] bg-white px-4 pb-[calc(12px+env(safe-area-inset-bottom,0px))] pt-3 drop-shadow-[0px_-6px_12px_#241c1814] lg:hidden">
        <button
          type="button"
          onClick={() => setCartOpen(true)}
          className="flex items-center gap-3 text-left"
        >
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[#f3efea]">
            <img src={icBag} alt="" aria-hidden="true" width={18} height={18} className="size-[18px]" />
          </span>
          <div className="min-w-0">
            <div className="truncate text-[12px] leading-[17px] text-[#6f655e]">
              {totalItems} item{totalItems === 1 ? '' : 's'} · {restaurantsInCart.length} restaurant
              {restaurantsInCart.length === 1 ? '' : 's'}
            </div>
            <div className="text-[18px] font-bold leading-6 tracking-[-0.2px] text-[#241c18]">
              ₹{foodTotal.toLocaleString('en-IN')}
            </div>
          </div>
        </button>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate('/create')}
            className="inline-flex min-h-[44px] shrink-0 items-center px-3 py-[13px] text-[14px] font-semibold text-[#6f655e]"
          >
            ← Guests
          </button>
          {/* Peach-on-rust is the frame's resting state; a live cart gets the
              solid orange the rest of the flow uses for its primary action. */}
          <Link
            to={AFTER_CART}
            aria-disabled={carts.length === 0}
            onClick={(e) => { if (carts.length === 0) e.preventDefault(); }}
            className={`inline-flex min-h-[48px] flex-1 items-center justify-center rounded-full px-5 py-[15px] text-[14px] font-semibold transition ${
              carts.length === 0
                ? 'cursor-not-allowed bg-[#fbe9dc] text-[#8c3b0b]'
                : 'bg-[#f5721e] text-white'
            }`}
          >
            {SHOW_INSTAMART_STEP ? 'Instamart sides' : 'Review order'} →
          </Link>
        </div>
      </div>

      {/* Menu sheet */}
      {openRestaurant && (
        <MenuSheet
          restaurant={openRestaurant}
          menu={menu.data}
          loading={menu.loading}
          error={menu.error}
          onRetry={menu.reload}
          members={members}
          picking={picking}
          onPick={setPickingId}
          qtyFor={qtyFor}
          onAdd={addDish}
          onInc={incDish}
          onDec={decDish}
          items={itemCountFor(openRestaurant.id)}
          subtotal={subtotalFor(openRestaurant.id)}
          onClose={() => setOpenRestaurant(null)}
        />
      )}
    </div>
  );
}

function VegDot({ veg }: { veg: boolean }) {
  return (
    <span className={`inline-grid place-items-center w-3.5 h-3.5 border-[1.5px] shrink-0 ${veg ? 'border-swiggy-green' : 'border-swiggy-red'}`}>
      <span className={`block w-1.5 h-1.5 rounded-full ${veg ? 'bg-swiggy-green' : 'bg-swiggy-red'}`} />
    </span>
  );
}

function QtyStepper({ qty, onDec, onInc }: { qty: number; onDec: () => void; onInc: () => void }) {
  return (
    <div className="flex shrink-0 items-center rounded-full bg-ck-ocPeach text-sm">
      <button
        onClick={onDec}
        aria-label="Decrease quantity"
        className="grid h-8 w-8 place-items-center rounded-full font-bold text-ck-gcOrange transition hover:bg-black/5"
      >
        −
      </button>
      <span className="min-w-[1.5rem] text-center font-bold tabular-nums text-ck-gcInk">{qty}</span>
      <button
        onClick={onInc}
        aria-label="Increase quantity"
        className="grid h-8 w-8 place-items-center rounded-full font-bold text-ck-gcOrange transition hover:bg-black/5"
      >
        +
      </button>
    </div>
  );
}

const isVegLike = (m: Member) => m.dietary === 'veg' || m.dietary === 'jain' || m.dietary === 'vegan';

/** Horizontal member chips — whoever is selected owns the next dish added. */
function MemberPicker({
  members, selectedId, onSelect, compact = false,
}: {
  members: Member[]; selectedId: string; onSelect: (id: string) => void; compact?: boolean;
}) {
  return (
    <div className="flex gap-2 overflow-x-auto no-scrollbar">
      {members.map((m) => {
        const active = m.id === selectedId;
        return (
          <button
            key={m.id}
            onClick={() => onSelect(m.id)}
            aria-pressed={active}
            className={`shrink-0 inline-flex items-center gap-1.5 rounded-full border-2 font-semibold transition active:scale-95 ${
              compact ? 'px-2.5 py-1 text-[12px]' : 'px-3 py-1.5 text-sm'
            } ${
              active
                ? 'bg-orange-50 border-swiggy-orange text-swiggy-orange'
                : 'bg-white border-line-default text-ink-secondary hover:border-line-default'
            }`}
          >
            <MemberAvatar m={m} size={compact ? 16 : 20} />
            <span className="whitespace-nowrap">{m.name.split(' ')[0]}</span>
            {m.isHost && !compact && (
              <span className="text-[9px] uppercase tracking-wider font-bold text-ink-tertiary">host</span>
            )}
            {active && <IconCheck size={compact ? 11 : 13} />}
          </button>
        );
      })}
    </div>
  );
}

/** Swiggy needs a delivery address before it will return anything at all. */
function AddressGate({ connected, onConnect }: { connected: boolean | null; onConnect: () => void }) {
  return (
    <div className="rounded-2xl bg-white p-10 text-center shadow-[0_1px_2px_rgba(56,47,43,0.06)]">
      <div className="mx-auto mb-3 grid h-14 w-14 place-items-center rounded-2xl bg-ck-planWell text-ck-ocLabel">
        <IconMapPin size={24} />
      </div>
      <div className="text-[17px] font-bold text-ck-gcInk">
        {connected ? 'Pick a delivery address' : 'Connect your Swiggy account'}
      </div>
      <div className="mx-auto mb-5 mt-1.5 max-w-sm text-[13px] leading-5 text-ck-ocLabel">
        {connected
          ? 'Swiggy needs to know where the food is going before it can show you restaurants. Choose an address from the picker in the header.'
          : 'CaterKart orders through your own Swiggy account — connect it to see real restaurants, menus and prices near you.'}
      </div>
      {!connected && (
        <button onClick={onConnect} className="btn-primary inline-flex">
          Connect Swiggy <IconArrowRight size={18} />
        </button>
      )}
    </div>
  );
}

function ErrorPanel({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="rounded-2xl border border-red-200 bg-red-50/40 p-10 text-center">
      <div className="mx-auto mb-3 grid h-14 w-14 place-items-center rounded-2xl bg-white text-swiggy-red shadow-[0_1px_2px_rgba(56,47,43,0.06)]">
        <IconAlertTriangle size={24} />
      </div>
      <div className="text-[17px] font-bold text-ck-gcInk">Swiggy didn't answer</div>
      <div className="mx-auto mb-5 mt-1.5 max-w-sm text-[13px] leading-5 text-ck-ocLabel">{message}</div>
      <button onClick={onRetry} className="btn-secondary inline-flex">
        <IconRefresh size={16} /> Try again
      </button>
    </div>
  );
}

function RestaurantSkeleton() {
  return (
    <div className="overflow-hidden rounded-2xl bg-white shadow-[0_1px_2px_rgba(56,47,43,0.06)]">
      <div className="skeleton aspect-[16/10]" />
      <div className="p-3 space-y-2">
        <div className="skeleton h-3.5 w-2/3 rounded" />
        <div className="skeleton h-3 w-1/2 rounded" />
        <div className="skeleton h-3 w-1/3 rounded" />
      </div>
    </div>
  );
}

function DishSkeleton() {
  return (
    <div className="flex items-start gap-4 py-4 animate-pulse">
      <div className="flex-1 space-y-2">
        <div className="h-3 w-20 rounded bg-surface-secondary" />
        <div className="h-4 w-2/3 rounded bg-surface-secondary" />
        <div className="h-3 w-14 rounded bg-surface-secondary" />
        <div className="h-3 w-4/5 rounded bg-surface-secondary" />
      </div>
      <div className="w-24 h-24 rounded-2xl bg-surface-secondary shrink-0" />
    </div>
  );
}

/**
 * The restaurant menu sheet: full-screen on mobile, centered dialog on desktop.
 *
 * Everything above the dish list is sticky — restaurant identity, who's picking,
 * search-within-menu, veg/bestseller filters and the category jump rail — and the
 * running cart for THIS restaurant is pinned to the bottom.
 *
 * Menu filters are local to the sheet on purpose: the page-level FilterBar query
 * goes to Swiggy's restaurant search, so reusing it here would have made typing a
 * restaurant name silently empty the menu.
 */
/**
 * The restaurant menu, from Figma 7:3723.
 *
 * A 960x832 dialog rather than the 620px sheet it replaces, and the body is
 * two panes: a 232px category rail on the left and the dish list on the
 * right. The rail is the substantive change — the old sheet had a horizontal
 * chip strip that scrolled out of reach once a menu ran past four or five
 * categories, which is most of them.
 *
 * Below `sm` the frame does not apply: there is no room for two panes, so it
 * falls back to a full-height bottom sheet with the chip strip. Everything
 * else — filters, search, member picker, cap warning — is unchanged
 * behaviour in new clothes.
 */
function MenuSheet({
  restaurant, menu, loading, error, onRetry,
  members, picking, onPick,
  qtyFor, onAdd, onInc, onDec,
  items, subtotal, onClose,
}: {
  restaurant: Restaurant;
  menu: Menu | null;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  members: Member[];
  picking: Member;
  onPick: (id: string) => void;
  qtyFor: (d: Dish) => number;
  onAdd: (d: Dish) => void;
  onInc: (d: Dish) => void;
  onDec: (d: Dish) => void;
  items: number;
  subtotal: number;
  onClose: () => void;
}) {
  const [q, setQ] = useState('');
  const [vegOnly, setVegOnly] = useState(false);
  const [bestsellerOnly, setBestsellerOnly] = useState(false);
  const [activeCat, setActiveCat] = useState<string | null>(null);

  const scrollRef = useRef<HTMLDivElement | null>(null);
  const sectionRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const canAdd = restaurant.isOpen;

  // Esc closes, and the page behind shouldn't scroll while the sheet is up.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  const menuFilters: RestaurantFilters = useMemo(
    () => ({ q, vegOnly, bestsellerOnly, cuisines: new Set<string>(), sort: 'relevance' }),
    [q, vegOnly, bestsellerOnly],
  );

  const sections = useMemo(() => {
    if (!menu) return [];
    return menu.categories
      .map((c) => ({ title: c.title, items: applyToDishes(c.items, menuFilters) }))
      .filter((c) => c.items.length > 0);
  }, [menu, menuFilters]);

  const total = menu ? menu.categories.reduce((s, c) => s + c.items.length, 0) : 0;
  const shown = sections.reduce((s, c) => s + c.items.length, 0);
  const isFiltered = vegOnly || bestsellerOnly || !!q.trim();
  const clearFilters = () => { setQ(''); setVegOnly(false); setBestsellerOnly(false); };

  /*
   * The rail highlights whatever is at the top of the list, which `onScroll`
   * sets — but that only fires once someone scrolls. Until then nothing is
   * marked, so the menu opens with an inert rail. Seed it with the first
   * section, and re-seed when filtering removes the one that was active.
   */
  useEffect(() => {
    if (!sections.length) { setActiveCat(null); return; }
    setActiveCat((cur) => (cur && sections.some((s) => s.title === cur) ? cur : sections[0].title));
  }, [sections]);

  function jumpTo(title: string) {
    const el = sectionRefs.current[title];
    const box = scrollRef.current;
    if (!el || !box) return;
    const top = el.getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop;
    box.scrollTo({ top: Math.max(0, top - 4), behavior: 'smooth' });
    setActiveCat(title);
  }

  /** Highlight the category whose header is currently at the top of the list. */
  function onScroll() {
    const box = scrollRef.current;
    if (!box) return;
    const boxTop = box.getBoundingClientRect().top;
    let current: string | null = sections[0]?.title ?? null;
    for (const s of sections) {
      const el = sectionRefs.current[s.title];
      if (!el) continue;
      if (el.getBoundingClientRect().top - boxTop <= 48) current = s.title;
    }
    setActiveCat(current);
  }

  const overCap = subtotal > SWIGGY_ORDER_CAP;

  return (
    <div
      className="fixed inset-0 z-40 flex items-end justify-center bg-ck-rmBg animate-fade-in sm:items-center sm:bg-[rgba(56,47,43,0.55)] sm:p-6"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`${restaurant.name} menu`}
    >
      {/*
        Two layouts, not one tree with thirty overrides. The phone frame
        (537:22526) is a full-screen page whose cover scrolls away under a
        pinned search/filter stack; the desktop dialog is a fixed cover over a
        category rail. They disagree about what scrolls, so each is rendered
        on its own and the state above is shared.
      */}
      <div
        className="flex h-full w-full animate-fade-in-up flex-col overflow-hidden bg-ck-rmBg sm:h-[832px] sm:max-h-[86vh] sm:w-[960px] sm:max-w-full sm:rounded-[24px] sm:bg-white sm:shadow-[0px_20px_48px_-8px_rgba(58,47,42,0.32),0px_8px_16px_-4px_rgba(58,47,42,0.18)]"
        onClick={(e) => e.stopPropagation()}
      >
        <MobileMenu
          restaurant={restaurant}
          sections={sections}
          loading={loading}
          error={error}
          onRetry={onRetry}
          members={members}
          picking={picking}
          onPick={onPick}
          q={q}
          setQ={setQ}
          vegOnly={vegOnly}
          setVegOnly={setVegOnly}
          bestsellerOnly={bestsellerOnly}
          setBestsellerOnly={setBestsellerOnly}
          clearFilters={clearFilters}
          isFiltered={isFiltered}
          total={total}
          shown={shown}
          canAdd={canAdd}
          qtyFor={qtyFor}
          onAdd={onAdd}
          onInc={onInc}
          onDec={onDec}
          items={items}
          subtotal={subtotal}
          overCap={overCap}
          onClose={onClose}
        />
        {/* ── 1. Cover header (168px) ── */}
        {/* Figma 505:16009 — 176px of espresso with the photo at 80% under
            a top-fading gradient, so the title always has ground to sit on. */}
        <div className="relative hidden h-[176px] shrink-0 overflow-hidden bg-ck-coInk sm:block sm:h-[168px]">
          <FoodImage
            src={restaurant.imageUrl}
            alt=""
            className="absolute inset-0 h-full w-full object-cover opacity-80 sm:opacity-100"
          />
          <div
            aria-hidden
            className="absolute inset-0 bg-gradient-to-t from-ck-coInk via-[#382d2766] to-[#382d2700] sm:from-[rgba(56,47,43,0.95)] sm:via-[rgba(56,47,43,0.4)] sm:to-[rgba(56,47,43,0)]"
          />
          <button
            onClick={onClose}
            aria-label="Close menu"
            className="absolute right-3 top-3 grid size-11 place-items-center rounded-full bg-[#382d27cc] text-white transition hover:bg-[rgba(56,47,43,0.85)] sm:right-4 sm:top-4 sm:size-12"
          >
            <IconClose size={18} />
          </button>

          <div className="absolute inset-x-0 bottom-0 flex flex-col gap-1.5 p-4 sm:left-6 sm:right-16 sm:p-0 sm:pb-4">
            <h2 className="text-[24px] font-extrabold leading-[30px] tracking-[-0.3px] text-white drop-shadow-[0px_1px_1px_rgba(0,0,0,0.05)] sm:text-[28px] sm:leading-[34px] sm:tracking-[-0.56px]">
              {restaurant.name}
            </h2>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="inline-flex items-center rounded-[16px] bg-[#15803d] px-2 py-0.5 text-[12px] font-bold leading-4 tracking-[0.6px] text-white sm:rounded-full sm:bg-ck-dlgWin sm:tracking-normal sm:text-swiggy-green">
                ★ {restaurant.rating != null ? restaurant.rating.toFixed(1) : 'New'}
              </span>
              <span className="inline-flex items-center gap-1 text-[12px] font-bold tracking-[0.6px] text-white sm:gap-1.5 sm:text-[13px] sm:font-semibold sm:tracking-[0.325px] sm:text-[#fef8f5]">
                <IconClock size={14} />
                {(restaurant.etaRange || `${restaurant.etaMin} min`).toUpperCase()}
              </span>
              {restaurant.cuisines.length > 0 && (
                <span className="w-full truncate text-[13px] font-medium leading-[18px] text-ck-coOnDarkMu sm:w-auto sm:text-[14px] sm:font-normal sm:leading-[21px] sm:text-[#d8cec6]">
                  {restaurant.cuisines.join(', ')}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* ── 2. Toolbar ── */}
        <div className="hidden shrink-0 flex-col gap-3 bg-white px-4 py-3 shadow-[0px_1px_0px_#f2dfd5] sm:flex sm:px-6 sm:py-4">
          {!canAdd && (
            <div className="flex items-center gap-2 rounded-xl bg-surface-secondary px-3 py-2 text-[12px] font-semibold text-ink-secondary">
              <IconClock size={14} /> This restaurant is currently closed on Swiggy.
            </div>
          )}

          {/* Row 1 — who is picking */}
          <div className="flex items-center gap-3">
            <span className="shrink-0 text-[12px] font-bold uppercase leading-4 tracking-[0.6px] text-ck-coMuted sm:leading-[18px] sm:tracking-[0.72px] sm:text-ck-ocLabel">
              For
            </span>
            <div className="min-w-0 flex-1">
              <MemberPicker members={members} selectedId={picking.id} onSelect={onPick} compact />
            </div>
          </div>

          {isVegLike(picking) && !vegOnly && (
            <div className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-1.5 text-[11px] font-semibold text-amber-700">
              <IconAlertTriangle size={13} />
              {picking.name.split(' ')[0]} is {picking.dietary}.
              <button onClick={() => setVegOnly(true)} className="underline underline-offset-2 hover:text-amber-800">
                Show veg only
              </button>
            </div>
          )}

          {/* Row 2 — search + filters */}
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
            <div className="relative min-w-0 flex-1">
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder={`Search in ${restaurant.name}…`}
                className="h-11 w-full rounded-[24px] border border-ck-ocHair bg-ck-coWell pl-10 pr-10 text-base text-ink-primary outline-none transition placeholder:font-medium placeholder:text-ck-coMuted focus:border-[#b54708] sm:h-12 sm:rounded-xl sm:border-0 sm:bg-white sm:text-[14px] sm:shadow-[0px_0px_0px_1px_#8a7f78] sm:placeholder:font-normal sm:placeholder:text-ck-ocLabel sm:focus:shadow-[0px_0px_0px_2px_#b24a0b]"
              />
              <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ck-ocLabel">
                <IconSearch size={15} />
              </span>
              {q && (
                <button
                  onClick={() => setQ('')}
                  aria-label="Clear menu search"
                  className="absolute right-3 top-1/2 grid size-6 -translate-y-1/2 place-items-center rounded-full bg-surface-tertiary text-ink-tertiary"
                >
                  <IconClose size={13} />
                </button>
              )}
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <button
                onClick={() => setVegOnly((v) => !v)}
                aria-pressed={vegOnly}
                className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-ck-ocHair bg-ck-coField px-[15px] py-[13px] text-[13px] font-bold text-ck-coInkStrong transition active:scale-95 sm:h-12 sm:min-h-0 sm:gap-2 sm:border-0 sm:px-4 ${
                  vegOnly
                    ? 'border-2 border-[#15803d] sm:border-0 sm:bg-ck-dlgWin sm:text-swiggy-green sm:shadow-[0px_0px_0px_2px_#1e8e3e]'
                    : 'sm:bg-ck-planWell sm:text-ink-secondary sm:shadow-[0px_0px_0px_1px_#dec1b0]'
                }`}
              >
                <span className="inline-grid size-[14px] place-items-center rounded-[8px] border border-[#15803d] p-px sm:size-3.5 sm:rounded-[3px] sm:border-0 sm:shadow-[0_0_0_1.5px_#1e8e3e]">
                  <span className="size-1.5 rounded-full bg-[#15803d] sm:bg-swiggy-green" />
                </span>
                <span>Pure Veg</span>
              </button>
              <button
                onClick={() => setBestsellerOnly((v) => !v)}
                aria-pressed={bestsellerOnly}
                className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-ck-ocHair bg-ck-coField px-[15px] py-[13px] text-[13px] font-bold text-ck-coInkStrong transition active:scale-95 sm:h-12 sm:min-h-0 sm:gap-2 sm:border-0 sm:px-4 ${
                  bestsellerOnly
                    ? 'border-2 border-[#b54708] sm:border-0 sm:bg-ck-ocPeach sm:text-ck-ocInkOr sm:shadow-[0px_0px_0px_2px_#b24a0b]'
                    : 'sm:bg-ck-planWell sm:text-ink-secondary sm:shadow-[0px_0px_0px_1px_#dec1b0]'
                }`}
              >
                <IconStar size={13} />
                <span>Bestseller</span>
              </button>
              {isFiltered && (
                <button
                  onClick={clearFilters}
                  className="inline-flex h-12 shrink-0 items-center gap-1 rounded-full px-3 text-[13px] font-bold text-ck-ocInkOr transition hover:bg-ck-ocPeach"
                >
                  <IconClose size={12} /> Clear
                </button>
              )}
            </div>
          </div>

          {/* Category chips — the phone's stand-in for the desktop rail */}
          {sections.length > 1 && (
            /* Figma 505:16060 — underlined tabs on a hairline, not pills. */
            <div className="no-scrollbar -mx-4 flex gap-0 overflow-x-auto border-t border-ck-ocHair px-4 sm:hidden">
              {sections.map((c) => (
                <button
                  key={c.title}
                  onClick={() => jumpTo(c.title)}
                  className={`flex min-h-[44px] shrink-0 items-center justify-center gap-1 whitespace-nowrap border-b-2 px-3 pb-[14px] pt-3 text-[13px] font-bold transition ${
                    activeCat === c.title
                      ? 'border-[#b54708] bg-ck-coWell text-ck-coInkStrong'
                      : 'border-transparent text-ck-coMuted'
                  }`}
                >
                  {c.title}
                  <span className="tabular-nums text-[#b54708]">{c.items.length}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* ── 3. Body: category rail + dish list ── */}
        <div className="hidden min-h-0 flex-1 sm:flex">
          {/* The rail replaces a chip strip that scrolled out of reach on any
              menu with more than a handful of categories. */}
          {sections.length > 1 && (
            <nav
              aria-label="Menu categories"
              className="hidden w-[232px] shrink-0 overflow-y-auto py-2 shadow-[1px_0px_0px_0px_#f2dfd5] sm:block"
            >
              {sections.map((c) => {
                const on = activeCat === c.title;
                return (
                  <button
                    key={c.title}
                    onClick={() => jumpTo(c.title)}
                    aria-current={on ? 'true' : undefined}
                    className={`flex h-12 w-full items-center justify-between px-4 text-left transition ${
                      on
                        ? 'bg-ck-dlgTile shadow-[inset_2px_0px_0px_0px_#b24a0b]'
                        : 'hover:bg-ck-planWell'
                    }`}
                  >
                    <span
                      className={`truncate text-[15px] leading-[22.5px] ${
                        on ? 'font-bold text-ck-gcInk' : 'text-ck-body'
                      }`}
                    >
                      {c.title}
                    </span>
                    <span
                      className={`ml-2 shrink-0 text-[14px] leading-[21px] tabular-nums ${
                        on ? 'font-bold text-ck-ocInkOr' : 'text-ck-signBody'
                      }`}
                    >
                      {c.items.length}
                    </span>
                  </button>
                );
              })}
            </nav>
          )}

          <div
            ref={scrollRef}
            onScroll={onScroll}
            className="min-w-0 flex-1 overflow-y-auto px-4 pb-4 sm:px-6"
          >
            {loading ? (
              <div className="divide-y divide-line-subtle">
                {[0, 1, 2, 3, 4].map((i) => <DishSkeleton key={i} />)}
              </div>
            ) : error ? (
              <div className="py-12 text-center">
                <div className="mx-auto mb-3 grid size-12 place-items-center rounded-2xl bg-surface-secondary text-swiggy-red">
                  <IconAlertTriangle size={22} />
                </div>
                <div className="text-sm font-bold text-ink-primary">Couldn't load this menu</div>
                <div className="mx-auto mb-4 mt-1 max-w-xs text-xs leading-relaxed text-ink-tertiary">{error}</div>
                <button onClick={onRetry} className="btn-secondary inline-flex">
                  <IconRefresh size={16} /> Try again
                </button>
              </div>
            ) : !menu || total === 0 ? (
              <div className="py-16 text-center">
                <div className="mx-auto mb-3 grid size-12 place-items-center rounded-2xl bg-surface-secondary text-ink-tertiary">
                  <IconStore size={22} />
                </div>
                <div className="text-sm font-bold text-ink-primary">No menu right now</div>
                <div className="mx-auto mt-1 max-w-xs text-xs leading-relaxed text-ink-tertiary">
                  Swiggy isn't serving a menu for {restaurant.name} at the moment. Try again in a bit.
                </div>
              </div>
            ) : shown === 0 ? (
              <div className="py-16 text-center">
                <div className="mx-auto mb-3 grid size-12 place-items-center rounded-2xl bg-surface-secondary text-ink-tertiary">
                  <IconSearch size={22} />
                </div>
                <div className="text-sm font-bold text-ink-primary">No dishes match</div>
                <div className="mx-auto mb-4 mt-1 max-w-xs text-xs leading-relaxed text-ink-tertiary">
                  None of the {total} dishes here match {q.trim() ? `“${q.trim()}”` : 'these filters'}.
                </div>
                <button onClick={clearFilters} className="btn-secondary inline-flex">Clear filters</button>
              </div>
            ) : (
              sections.map((c) => (
                <div
                  key={c.title}
                  ref={(el) => { sectionRefs.current[c.title] = el; }}
                  className="pt-5 first:pt-4"
                >
                  <div className="sticky top-0 z-[1] flex items-center gap-2 bg-white/95 pb-3 backdrop-blur">
                    <span className="text-[16px] font-extrabold tracking-[-0.3px] text-ck-gcInk">
                      {c.title}
                    </span>
                    <span className="text-[13px] font-bold tabular-nums text-ck-signBody">
                      {c.items.length}
                    </span>
                  </div>
                  <div>
                    {c.items.map((d) => (
                      <MenuDishRow
                        key={d.id}
                        dish={d}
                        qty={qtyFor(d)}
                        onAdd={() => onAdd(d)}
                        onInc={() => onInc(d)}
                        onDec={() => onDec(d)}
                        disabled={!canAdd}
                      />
                    ))}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* ── Running cart bar ── */}
        <div className="hidden shrink-0 bg-ck-coInk shadow-[0px_25px_50px_-12px_#00000040] sm:block sm:border-t sm:border-line-default sm:bg-transparent sm:shadow-none sm:[backdrop-filter:blur(12px)] sm:sticky-blur">
          {overCap && (
            <div className="flex items-center gap-1.5 border-b border-amber-200 bg-amber-50 px-4 py-1.5 text-[11px] font-semibold text-amber-700 sm:px-6">
              <IconAlertTriangle size={13} />
              Over Swiggy's ₹{SWIGGY_ORDER_CAP.toLocaleString('en-IN')} cap — we'll split this into 2 orders automatically.
            </div>
          )}
          <div className="flex items-center justify-between gap-3 px-4 py-3 sm:px-6">
            <div className="flex min-w-0 flex-1 items-center gap-3 sm:block sm:gap-0">
              <span className="grid size-11 shrink-0 place-items-center rounded-full bg-[#473a33] text-white sm:hidden">
                <IconCart size={18} />
              </span>
              <div className="min-w-0">
                <div className="inline-flex items-center gap-1.5 truncate text-[13px] font-medium text-ck-coOnDarkMu sm:text-[11px] sm:font-normal sm:text-ink-tertiary">
                  <IconCart size={12} className="hidden sm:inline" /> from {restaurant.name}
                </div>
                <div className="text-[16px] font-bold leading-[22px] tabular-nums text-white sm:font-black sm:leading-tight sm:text-ink-primary">
                  {items === 0
                    ? <span className="text-[16px] font-bold text-white sm:text-sm sm:text-ink-tertiary">No items yet</span>
                    : <>{items} item{items === 1 ? '' : 's'} · ₹{subtotal}</>}
                </div>
              </div>
            </div>
            <button
              onClick={onClose}
              className="inline-flex min-h-[48px] shrink-0 items-center gap-2 rounded-full bg-ck-coAccent px-6 py-3.5 text-[15px] font-bold leading-5 text-ck-coInkStrong transition hover:brightness-105 sm:btn-primary sm:min-h-0 sm:bg-transparent sm:px-0 sm:py-0"
            >
              Done <IconCheck size={18} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

type Section = { title: string; items: Dish[] };

/**
 * The restaurant menu as a phone sees it — Figma 537:22526.
 *
 * A full-screen page rather than a sheet: the cover scrolls away and a two-row
 * stack pins to the top carrying everything you need mid-scroll — back, search,
 * who you are ordering for, and the two filters. Below it the list runs dense,
 * 94px a row, so five or six dishes are on screen at once instead of two.
 *
 * The category tabs the old mobile toolbar carried are gone. The frame does not
 * have them, and they were the third pinned row on a 430px screen; the sticky
 * section heading says where you are and search is the way to jump.
 */
function MobileMenu({
  restaurant, sections, loading, error, onRetry,
  members, picking, onPick,
  q, setQ, vegOnly, setVegOnly, bestsellerOnly, setBestsellerOnly,
  clearFilters, isFiltered, total, shown, canAdd,
  qtyFor, onAdd, onInc, onDec, items, subtotal, overCap, onClose,
}: {
  restaurant: Restaurant;
  sections: Section[];
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  members: Member[];
  picking: Member;
  onPick: (id: string) => void;
  q: string;
  setQ: (v: string) => void;
  vegOnly: boolean;
  setVegOnly: (f: (v: boolean) => boolean) => void;
  bestsellerOnly: boolean;
  setBestsellerOnly: (f: (v: boolean) => boolean) => void;
  clearFilters: () => void;
  isFiltered: boolean;
  total: number;
  shown: number;
  canAdd: boolean;
  qtyFor: (d: Dish) => number;
  onAdd: (d: Dish) => void;
  onInc: (d: Dish) => void;
  onDec: (d: Dish) => void;
  items: number;
  subtotal: number;
  overCap: boolean;
  onClose: () => void;
}) {
  return (
    <div className="flex min-h-0 flex-1 flex-col sm:hidden">
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        {/* ── cover: identity, then it gets out of the way ── */}
        <div className="relative h-[140px] overflow-hidden bg-ck-coInk">
          <FoodImage src={restaurant.imageUrl} alt="" className="absolute inset-0 h-full w-full object-cover opacity-80" />
          <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-ck-coInk via-[#382d2766] to-[#382d2700]" />
          <div className="absolute inset-x-0 bottom-0 flex flex-col gap-1 p-4">
            <h2 className="truncate text-[20px] font-extrabold leading-[26px] tracking-[-0.3px] text-white">
              {restaurant.name}
            </h2>
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[12px] font-bold tracking-[0.6px] text-white">
              <span className="inline-flex items-center rounded-lg bg-ck-rmRate px-1.5 py-0.5">
                ★ {restaurant.rating != null ? restaurant.rating.toFixed(1) : 'New'}
              </span>
              <span className="inline-flex items-center gap-1">
                <IconClock size={13} />
                {(restaurant.etaRange || `${restaurant.etaMin} min`).toUpperCase()}
              </span>
            </div>
          </div>
        </div>

        {/* ── the pinned stack ── */}
        <div className="sticky top-0 z-[2] border-b border-ck-rmLine bg-ck-rmBg">
          <div className="flex h-[52px] items-center gap-2 px-4">
            <button
              onClick={onClose}
              aria-label="Back to group cart"
              className="-ml-2 grid size-10 shrink-0 place-items-center rounded-full text-ck-rmInk transition active:scale-95"
            >
              <IconArrowRight size={22} className="rotate-180" />
            </button>
            <div className="relative flex h-10 min-w-0 flex-1 items-center gap-2 rounded-full border border-ck-rmTintLn bg-ck-rmTint px-[15px]">
              <span className="shrink-0 text-ck-rmMuted"><IconSearch size={18} /></span>
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder={`Search in ${restaurant.name}`}
                aria-label={`Search in ${restaurant.name}`}
                className="min-w-0 flex-1 self-stretch bg-transparent text-[13px] text-ck-rmInk outline-none placeholder:text-ck-rmMuted"
              />
              {q && (
                <button
                  onClick={() => setQ('')}
                  aria-label="Clear menu search"
                  className="grid size-5 shrink-0 place-items-center rounded-full bg-white/70 text-ck-rmMuted"
                >
                  <IconClose size={12} />
                </button>
              )}
            </div>
          </div>

          <div className="flex h-12 items-center gap-2.5 px-4">
            <div className="flex shrink-0 items-center gap-1.5">
              <span className="text-[10px] font-bold uppercase leading-[15px] tracking-[0.5px] text-ck-rmMuted">
                For
              </span>
              <PickerPill members={members} picking={picking} onPick={onPick} />
            </div>

            <span aria-hidden className="h-5 w-px shrink-0 bg-ck-rmLine" />

            {/* The filters scroll rather than wrap: two chips plus Clear do not
                fit beside the member pill on a 360px phone. */}
            <div className="no-scrollbar -mr-4 flex min-w-0 flex-1 items-center gap-2 overflow-x-auto pr-4">
              <button
                onClick={() => setVegOnly((v) => !v)}
                aria-pressed={vegOnly}
                className={`inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-full border px-[13px] text-[12px] font-semibold transition active:scale-95 ${
                  vegOnly
                    ? 'border-ck-rmRate bg-ck-rmRateBg text-ck-rmRate'
                    : 'border-ck-rmLine bg-white text-ck-rmInk'
                }`}
              >
                <span className="inline-grid size-[14px] place-items-center rounded-lg border border-ck-rmRate p-px">
                  <span className="size-1.5 rounded-full bg-ck-rmRate" />
                </span>
                Pure Veg
              </button>
              <button
                onClick={() => setBestsellerOnly((v) => !v)}
                aria-pressed={bestsellerOnly}
                className={`inline-flex min-h-[36px] shrink-0 items-center gap-1 rounded-full border px-[13px] text-[12px] font-semibold transition active:scale-95 ${
                  bestsellerOnly
                    ? 'border-ck-rmAccent bg-ck-rmBestBg text-ck-rmBest'
                    : 'border-ck-rmLine bg-white text-ck-rmInk'
                }`}
              >
                <IconStar size={14} />
                Bestseller
              </button>
              {isFiltered && (
                <button
                  onClick={clearFilters}
                  className="inline-flex min-h-[36px] shrink-0 items-center gap-1 rounded-full px-2 text-[12px] font-semibold text-ck-rmBest"
                >
                  <IconClose size={12} /> Clear
                </button>
              )}
            </div>
          </div>
        </div>

        {/* ── the dense list ── */}
        <div className="px-4 pb-28">
          {!canAdd && (
            <div className="mt-3 flex items-center gap-2 rounded-xl bg-white px-3 py-2 text-[12px] font-semibold text-ck-rmMuted">
              <IconClock size={14} /> This restaurant is currently closed on Swiggy.
            </div>
          )}

          {loading ? (
            <div className="divide-y divide-ck-rmLine">
              {[0, 1, 2, 3, 4].map((i) => <DishSkeleton key={i} />)}
            </div>
          ) : error ? (
            <MenuNotice
              icon={<IconAlertTriangle size={22} />}
              title="Couldn't load this menu"
              body={error}
              action={<button onClick={onRetry} className="btn-secondary inline-flex"><IconRefresh size={16} /> Try again</button>}
            />
          ) : total === 0 ? (
            <MenuNotice
              icon={<IconStore size={22} />}
              title="No menu right now"
              body={`Swiggy isn't serving a menu for ${restaurant.name} at the moment. Try again in a bit.`}
            />
          ) : shown === 0 ? (
            <MenuNotice
              icon={<IconSearch size={22} />}
              title="No dishes match"
              body={`None of the ${total} dishes here match ${q.trim() ? `“${q.trim()}”` : 'these filters'}.`}
              action={<button onClick={clearFilters} className="btn-secondary inline-flex">Clear filters</button>}
            />
          ) : (
            sections.map((c) => (
              <div key={c.title}>
                <div className="sticky top-[101px] z-[1] -mx-4 flex items-center gap-1.5 bg-ck-rmBg px-4 pb-2 pt-4">
                  <span className="text-[13px] font-bold uppercase leading-[18px] tracking-[0.5px] text-ck-rmInk">
                    {c.title}
                  </span>
                  <span className="text-[13px] font-bold leading-[18px] tabular-nums text-ck-rmMuted">
                    {c.items.length}
                  </span>
                </div>
                {c.items.map((d) => (
                  <DenseDishRow
                    key={d.id}
                    dish={d}
                    qty={qtyFor(d)}
                    onAdd={() => onAdd(d)}
                    onInc={() => onInc(d)}
                    onDec={() => onDec(d)}
                    disabled={!canAdd}
                  />
                ))}
              </div>
            ))
          )}
        </div>
      </div>

      {/* ── the sticky cart bar ── */}
      <div className="shrink-0 border-t border-white/15 bg-ck-rmBar drop-shadow-[0px_-8px_12px_rgba(36,28,24,0.22)]">
        {overCap && (
          <div className="flex items-center gap-1.5 border-b border-white/10 px-4 py-1.5 text-[11px] font-semibold text-amber-200">
            <IconAlertTriangle size={13} />
            Over Swiggy's ₹{SWIGGY_ORDER_CAP.toLocaleString('en-IN')} cap — we'll split this into 2 orders.
          </div>
        )}
        <div className="flex items-center justify-between gap-3 px-4 pb-[calc(14px+env(safe-area-inset-bottom,0px))] pt-[13px]">
          <div className="flex min-w-0 items-center gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[rgba(245,114,30,0.2)] text-ck-rmAccent">
              <IconCart size={18} />
            </span>
            <div className="min-w-0">
              <div className="truncate text-[11px] leading-[16.5px] text-white/70">
                from {restaurant.name}
              </div>
              <div className="truncate text-[14px] font-bold leading-[21px] tabular-nums text-white">
                {items === 0
                  ? 'No items yet'
                  : `${items} item${items === 1 ? '' : 's'} · ₹${subtotal}`}
              </div>
            </div>
          </div>
          <button
            onClick={onClose}
            className="inline-flex min-h-[44px] shrink-0 items-center rounded-full bg-ck-rmAccent px-5 text-[14px] font-semibold text-white transition active:scale-95"
          >
            View Cart ›
          </button>
        </div>
      </div>
    </div>
  );
}

/** The empty / error states, which are the same shape three times over. */
function MenuNotice({
  icon, title, body, action,
}: { icon: React.ReactNode; title: string; body: string; action?: React.ReactNode }) {
  return (
    <div className="py-14 text-center">
      <div className="mx-auto mb-3 grid size-12 place-items-center rounded-2xl bg-white text-ck-rmMuted">{icon}</div>
      <div className="text-[15px] font-bold text-ck-rmInk">{title}</div>
      <div className="mx-auto mb-4 mt-1 max-w-xs text-[13px] leading-5 text-ck-rmMuted">{body}</div>
      {action}
    </div>
  );
}

/**
 * Who the next dish is for.
 *
 * One pill with the picked member in it rather than the strip of every member
 * the toolbar used: on a phone that strip scrolled under the filters and the
 * selected chip was as often off-screen as on. The list opens below.
 */
function PickerPill({
  members, picking, onPick,
}: { members: Member[]; picking: Member; onPick: (id: string) => void }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return undefined;
    const away = (e: MouseEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', away);
    return () => document.removeEventListener('mousedown', away);
  }, [open]);

  return (
    <div ref={box} className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="listbox"
        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-ck-rmAccent bg-ck-rmTint py-2 pl-[7px] pr-[11px] transition active:scale-95"
      >
        <span className="shrink-0"><MemberAvatar m={picking} size={20} /></span>
        <span className="max-w-[88px] truncate text-[12.5px] font-semibold leading-[18.75px] text-ck-rmInk">
          {picking.name.split(' ')[0]}
        </span>
        {/* grid, not inline: an inline icon span carries the line box's
            leading and pushed the pill from the frame's 36px to 42. */}
        <span className={`grid shrink-0 place-items-center text-ck-rmInk transition-transform ${open ? 'rotate-180' : ''}`}>
          <IconChevronDown size={16} />
        </span>
      </button>

      {open && (
        <div
          role="listbox"
          className="absolute left-0 top-[calc(100%+6px)] z-10 max-h-[260px] w-[200px] overflow-y-auto rounded-2xl border border-ck-rmLine bg-white p-1 shadow-[0px_12px_24px_-6px_rgba(36,28,24,0.18)]"
        >
          {members.map((m) => (
            <button
              key={m.id}
              role="option"
              aria-selected={m.id === picking.id}
              onClick={() => { onPick(m.id); setOpen(false); }}
              className={`flex min-h-[44px] w-full items-center gap-2 rounded-xl px-2 text-left ${
                m.id === picking.id ? 'bg-ck-rmTint' : ''
              }`}
            >
              <MemberAvatar m={m} size={24} />
              <span className="min-w-0 flex-1 truncate text-[13px] font-semibold text-ck-rmInk">
                {m.name}
              </span>
              {m.id === picking.id && <IconCheck size={14} className="shrink-0 text-ck-rmAccent" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/**
 * One dish at phone density — Figma 537:22526.
 *
 * 94px tall: marks, name, price, one line of description on the left; a 76px
 * photo on the right with the ADD pill straddling its bottom edge. Name and
 * description are single-line and clipped, which is what keeps the row height
 * fixed and the list scannable.
 */
function DenseDishRow({
  dish, qty, onAdd, onInc, onDec, disabled,
}: {
  dish: Dish;
  qty: number;
  onAdd: () => void;
  onInc: () => void;
  onDec: () => void;
  disabled?: boolean;
}) {
  const out = disabled || !dish.inStock;
  return (
    <article className="flex items-start gap-3 border-t border-ck-rmLine pb-3 pt-[13px] first:border-t-0 first:pt-3">
      {/* min-h, not h: the frame fixes the text column at 94px so a dish with
          no chips and a dish with two still make the same-height row, which is
          most of what makes a dense list scannable. */}
      <div className="flex min-h-[94px] min-w-0 flex-1 flex-col">
        <div className="flex items-center gap-1.5">
          <span className="inline-grid size-[14px] shrink-0 place-items-center rounded-lg border border-ck-rmVeg p-px">
            <span
              className={`size-1.5 rounded-full ${dish.veg ? 'bg-ck-rmVeg' : 'bg-swiggy-red'}`}
            />
          </span>
          {dish.bestseller && (
            <span className="rounded-lg bg-ck-rmBestBg px-1.5 py-0.5 text-[10px] font-bold leading-[15px] text-ck-rmBest">
              Bestseller
            </span>
          )}
          {/* Dish.rating is a string off the Swiggy payload, not a number. */}
          {dish.rating && (
            <span className="rounded-lg bg-ck-rmRateBg px-1.5 py-0.5 text-[10.5px] font-bold leading-[15.75px] text-ck-rmRate">
              ★ {dish.rating}
            </span>
          )}
        </div>

        <h4 className="mt-1 truncate text-[15px] font-semibold leading-[22.5px] text-ck-rmInk">
          {dish.name}
        </h4>
        <div className="mt-[3px] text-[14.5px] font-bold leading-[21.75px] tabular-nums text-ck-rmInk">
          ₹{dish.price}
        </div>
        {dish.description && (
          <p className="mt-[5px] truncate text-[12px] leading-[18px] text-ck-rmMuted">
            {dish.description}
          </p>
        )}
      </div>

      <div className="relative w-[76px] shrink-0 pb-3">
        <div className="size-[76px] overflow-hidden rounded-xl bg-ck-rmShelf">
          {dish.imageUrl && <FoodImage src={dish.imageUrl} alt="" className="size-full object-cover" />}
        </div>

        {/* Straddles the photo's bottom edge, as the frame draws it, inset a
            few px so the pill reads as sitting on the photo rather than
            being exactly as wide as it. */}
        <div className="absolute -bottom-0.5 left-1 right-1">
          {out ? (
            <div className="grid h-8 place-items-center rounded-full border border-ck-rmLine bg-white text-[12px] font-bold text-ck-rmMuted drop-shadow-[0px_1px_1px_rgba(0,0,0,0.05)]">
              Unavailable
            </div>
          ) : qty === 0 ? (
            <button
              onClick={onAdd}
              aria-label={`Add ${dish.name}`}
              className="grid h-8 w-full place-items-center rounded-full border border-ck-rmAccent bg-white text-[12px] font-bold leading-[18px] text-ck-rmAccent drop-shadow-[0px_1px_1px_rgba(0,0,0,0.05)] transition active:scale-95"
            >
              ADD +
            </button>
          ) : (
            /* Wider than the ADD pill it replaces — the frame gives the
               stepper the photo's full width less a hair, so the − and +
               are not crowding the count. */
            <div className="-mx-[3px] flex h-8 items-center justify-between rounded-full border border-ck-rmAccent bg-ck-rmTint px-[7px] drop-shadow-[0px_1px_1px_rgba(0,0,0,0.05)]">
              <button
                onClick={onDec}
                aria-label={`Remove one ${dish.name}`}
                className="grid h-7 w-5 place-items-center text-[12.5px] font-bold leading-[18.75px] text-ck-rmAccent"
              >
                −
              </button>
              <span className="text-[12.5px] font-bold leading-[18.75px] tabular-nums text-ck-rmInk">{qty}</span>
              <button
                onClick={onInc}
                aria-label={`Add one ${dish.name}`}
                className="grid h-7 w-5 place-items-center text-[12.5px] font-bold leading-[18.75px] text-ck-rmAccent"
              >
                +
              </button>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}

/**
 * One dish, per Figma 7:3796: text on the left, a 128px photo on the right
 * with the ADD pill overlapping its bottom edge. Local to this sheet —
 * the shared DishRow is also used by Home and InviteGuest, which are not
 * part of this frame.
 */
function MenuDishRow({
  dish, qty, onAdd, onInc, onDec, disabled,
}: {
  dish: Dish;
  qty: number;
  onAdd: () => void;
  onInc: () => void;
  onDec: () => void;
  disabled?: boolean;
}) {
  const out = disabled || !dish.inStock;
  return (
    <article className="flex items-start gap-4 pb-6 pt-1 shadow-[0px_1px_0px_0px_#f2dfd5] sm:gap-6">
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <div className="flex flex-wrap items-center gap-2 pb-0.5">
          <VegDot veg={dish.veg} />
          {dish.bestseller && (
            <span className="rounded-full bg-ck-dlgTile px-2 py-0.5 text-[12px] font-bold leading-4 text-ck-ocInkOr">
              Bestseller
            </span>
          )}
          {/* Dish.rating is a string off the Swiggy payload, not a number. */}
          {dish.rating && (
            <span className="rounded-full bg-ck-dlgWin px-1.5 py-0.5 text-[12px] font-bold leading-4 text-swiggy-green">
              ★ {dish.rating}
            </span>
          )}
        </div>

        <h4 className="text-[16px] font-bold leading-[22px] text-ck-gcInk sm:text-[18px] sm:leading-6">
          {dish.name}
        </h4>
        <div className="text-[15px] font-bold leading-6 text-ck-gcInk sm:text-[16px]">
          ₹{dish.price}
        </div>
        {dish.description && (
          <p className="line-clamp-2 max-w-[480px] text-[13px] leading-5 text-ck-vdMuted sm:text-[14px]">
            {dish.description}
          </p>
        )}
      </div>

      <div className="relative size-24 shrink-0 sm:size-32">
        <div className="size-full overflow-hidden rounded-2xl bg-ck-coChip shadow-[0px_1px_2px_0px_rgba(0,0,0,0.05)]">
          {dish.imageUrl && (
            <FoodImage src={dish.imageUrl} alt="" className="size-full object-cover" />
          )}
        </div>

        {/* Overlaps the photo's bottom edge, as the frame draws it. */}
        <div className="absolute -bottom-3 left-1/2 w-[104px] -translate-x-1/2">
          {out ? (
            <div className="grid h-11 place-items-center rounded-full bg-white text-[12px] font-bold text-ink-tertiary shadow-[0px_4px_12px_0px_rgba(58,47,42,0.12),0px_0px_0px_1.5px_#dec1b0]">
              Unavailable
            </div>
          ) : qty === 0 ? (
            <button
              onClick={onAdd}
              className="grid h-11 w-full place-items-center rounded-full bg-white text-[14px] font-bold leading-[14px] text-ck-ocInkOr shadow-[0px_4px_12px_0px_rgba(58,47,42,0.12),0px_0px_0px_1.5px_#b24a0b] transition active:scale-95"
            >
              ADD +
            </button>
          ) : (
            <div className="flex h-11 items-center justify-between rounded-full bg-white px-1 shadow-[0px_4px_12px_0px_rgba(58,47,42,0.12),0px_0px_0px_1.5px_#b24a0b]">
              <button onClick={onDec} aria-label={`Remove one ${dish.name}`} className="grid size-9 place-items-center rounded-full text-ck-ocInkOr transition hover:bg-ck-ocPeach">−</button>
              <span className="text-[14px] font-bold tabular-nums text-ck-ocInkOr">{qty}</span>
              <button onClick={onInc} aria-label={`Add one ${dish.name}`} className="grid size-9 place-items-center rounded-full text-ck-ocInkOr transition hover:bg-ck-ocPeach">+</button>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
