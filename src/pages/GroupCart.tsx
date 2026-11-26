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
import { useCelebration } from '../state/CelebrationContext';
import { useSwiggy } from '../state/SwiggyContext';
import { useMenu, useRestaurants } from '../hooks/useSwiggyData';
import {
  IconArrowRight, IconPlus, IconClose, IconStore, IconClock, IconStar,
  IconTruck, IconSparkles, IconCart, IconSearch, IconAlertTriangle,
  IconMapPin, IconRefresh, IconCheck,
  SwiggyMark,
} from '../components/icons/Icons';
import { AFTER_CART, SHOW_INSTAMART_STEP } from '../config/features';

const SWIGGY_ORDER_CAP = 1000;

export default function GroupCart() {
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

  // status counts
  const readyCount = guests.filter((g) => g.status === 'ready').length + 1; // host
  const pickingCount = guests.filter((g) => g.status === 'picking' || g.status === 'joined').length;
  const invitedCount = guests.filter((g) => g.status === 'invited').length;

  const totalItems = allLines.reduce((s, l) => s + l.qty, 0);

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
    <div className="min-h-screen bg-ck-cream">
     <div className="mx-auto max-w-[1200px] px-5 py-10">
      {/* ── Title block — Figma 7:3170 ── */}
      <div className="reveal">
        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center gap-2.5">
            <span className="text-[12px] font-bold uppercase tracking-[0.06em] text-ck-ocLabel">
              Step 2 of 3
            </span>
            {/* Three segments, two filled — the step, read at a glance. */}
            <span className="inline-flex items-center gap-1" aria-hidden="true">
              <span className="h-1.5 w-5 rounded-full bg-ck-gcOrange" />
              <span className="h-1.5 w-5 rounded-full bg-ck-gcOrange" />
              <span className="h-1.5 w-5 rounded-full bg-ck-ocOnDarkMu" />
            </span>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-[12px] font-semibold text-ck-ocLabel shadow-[0_1px_2px_rgba(56,47,43,0.06)]">
            <span className="h-1.5 w-1.5 rounded-full bg-swiggy-green animate-pulse-soft" />
            Live menu · powered by <SwiggyMark size={13} className="align-middle" />
          </span>
        </div>

        <h1 className="mt-4 text-[32px] font-extrabold leading-tight tracking-[-1.5%] text-ck-gcInk sm:text-[40px] lg:text-[48px] lg:leading-[56px]">
          Build the <span className="text-ck-ocInkOr">group cart</span>
        </h1>
        <p className="mt-3 max-w-[600px] text-base leading-6 text-ck-ocLabel">
          Everyone picks from any restaurant. CaterKart places each one on Swiggy and staggers them
          so the whole spread lands together.
        </p>
        {address && (
          <div className="mt-4 inline-flex max-w-full items-center gap-2 rounded-full bg-white px-4 py-2.5 text-[13px] shadow-[0_1px_2px_rgba(56,47,43,0.06)]">
            <span className="shrink-0 text-ck-gcOrange"><IconMapPin size={14} /></span>
            <span className="shrink-0 text-ck-ocLabel">Delivering to</span>
            <span className="shrink-0 font-bold text-ck-gcInk">{address.label}</span>
            <span className="shrink-0 text-ck-ocOnDarkMu">·</span>
            <span className="truncate text-ck-ocLabel">{address.display}</span>
          </div>
        )}
      </div>

      {/* ── Two columns: the picking surface, and the rail that answers
           "who for, and what so far" while you scroll it. ── */}
      <div className="mt-8 grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_392px] lg:gap-12">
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
              <div className="skeleton-stagger grid gap-6 sm:grid-cols-2">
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
                <div className="grid gap-6 sm:grid-cols-2">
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
       <aside className="order-first lg:order-none lg:sticky lg:top-24">
         <GroupRail
           members={members}
           readyCount={readyCount}
           pickingCount={pickingCount}
           invitedCount={invitedCount}
           pickingId={picking.id}
           onPick={setPickingId}
           totalItems={totalItems}
           restaurantCount={restaurantsInCart.length}
           foodTotal={foodTotal}
           ctaTo={AFTER_CART}
           ctaLabel={SHOW_INSTAMART_STEP ? 'Instamart sides' : 'Review order'}
           ctaDisabled={carts.length === 0}
         />
       </aside>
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
      className="fixed inset-0 z-40 bg-black/45 flex items-end sm:items-center sm:justify-center animate-fade-in"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`${restaurant.name} menu`}
    >
      <div
        className="bg-white w-full h-[92vh] sm:h-auto sm:max-h-[86vh] sm:w-[620px] rounded-t-3xl sm:rounded-2xl flex flex-col overflow-hidden animate-fade-in-up shadow-floating"
        onClick={(e) => e.stopPropagation()}
      >
        {/* ---------- Sticky header ---------- */}
        <div className="shrink-0 border-b border-line-subtle">
          {/* grab handle (mobile) */}
          <div className="sm:hidden pt-2 pb-1 grid place-items-center">
            <span className="w-10 h-1 rounded-full bg-line-default" />
          </div>

          <div className="px-4 pt-2.5 pb-3 flex items-center gap-3">
            <FoodImage src={restaurant.imageUrl} alt={restaurant.name} className="w-11 h-11 rounded-xl shrink-0" />
            <div className="flex-1 min-w-0">
              <div className="font-bold text-ink-primary truncate">{restaurant.name}</div>
              <div className="text-[12px] text-ink-tertiary flex items-center gap-2 mt-0.5">
                <span className="inline-flex items-center gap-1">
                  <IconStar size={12} className="text-swiggy-green" />
                  {restaurant.rating != null ? restaurant.rating.toFixed(1) : 'New'}
                </span>
                <span className="text-line-default">·</span>
                <span className="inline-flex items-center gap-1"><IconClock size={12} /> {restaurant.etaRange || `${restaurant.etaMin} min`}</span>
                {restaurant.cuisines.length > 0 && (
                  <>
                    <span className="text-line-default hidden sm:inline">·</span>
                    <span className="truncate hidden sm:inline">{restaurant.cuisines.join(', ')}</span>
                  </>
                )}
              </div>
            </div>
            <button
              onClick={onClose}
              aria-label="Close menu"
              className="w-9 h-9 grid place-items-center rounded-full text-ink-tertiary hover:bg-surface-secondary hover:text-ink-primary transition shrink-0"
            >
              <IconClose size={18} />
            </button>
          </div>

          {!canAdd && (
            <div className="mx-4 mb-3 rounded-xl bg-surface-secondary px-3 py-2 text-[12px] font-semibold text-ink-secondary flex items-center gap-2">
              <IconClock size={14} /> This restaurant is currently closed on Swiggy.
            </div>
          )}

          {/* Who's picking */}
          <div className="px-4 pb-2.5 flex items-center gap-2">
            <span className="text-[10px] uppercase tracking-[0.14em] font-bold text-ink-tertiary shrink-0">
              For
            </span>
            <div className="min-w-0 flex-1">
              <MemberPicker members={members} selectedId={picking.id} onSelect={onPick} compact />
            </div>
          </div>

          {isVegLike(picking) && !vegOnly && (
            <div className="mx-4 mb-2.5 rounded-xl bg-amber-50 border border-amber-200 px-3 py-1.5 text-[11px] font-semibold text-amber-700 flex items-center gap-2">
              <IconAlertTriangle size={13} />
              {picking.name.split(' ')[0]} is {picking.dietary}.
              <button onClick={() => setVegOnly(true)} className="underline underline-offset-2 hover:text-amber-800">
                Show veg only
              </button>
            </div>
          )}

          {/* Search within menu + filters */}
          <div className="px-4 pb-2.5">
            <div className="relative">
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder={`Search in ${restaurant.name}…`}
                className="w-full bg-white rounded-xl pl-10 pr-9 py-2.5 text-sm shadow-card border border-line-subtle outline-none focus:border-swiggy-orange focus:ring-2 focus:ring-orange-100 transition placeholder:text-ink-tertiary"
              />
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-tertiary"><IconSearch size={15} /></span>
              {q && (
                <button
                  onClick={() => setQ('')}
                  aria-label="Clear menu search"
                  className="absolute right-3 top-1/2 -translate-y-1/2 w-6 h-6 grid place-items-center rounded-full bg-surface-tertiary text-ink-tertiary"
                >
                  <IconClose size={13} />
                </button>
              )}
            </div>

            <div className="flex gap-2 overflow-x-auto no-scrollbar mt-2.5">
              <button
                onClick={() => setVegOnly((v) => !v)}
                aria-pressed={vegOnly}
                className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border-2 text-[12px] font-semibold transition active:scale-95 ${
                  vegOnly ? 'bg-green-50 text-green-700 border-green-500' : 'bg-white text-ink-secondary border-line-default'
                }`}
              >
                <span className="inline-grid place-items-center w-3 h-3 border-[1.5px] border-green-600">
                  <span className="w-1 h-1 rounded-full bg-green-600" />
                </span>
                Pure Veg
              </button>
              <button
                onClick={() => setBestsellerOnly((v) => !v)}
                aria-pressed={bestsellerOnly}
                className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border-2 text-[12px] font-semibold transition active:scale-95 ${
                  bestsellerOnly ? 'bg-amber-50 text-amber-700 border-amber-500' : 'bg-white text-ink-secondary border-line-default'
                }`}
              >
                <IconStar size={12} /> Bestseller
              </button>
              {isFiltered && (
                <button
                  onClick={() => { setQ(''); setVegOnly(false); setBestsellerOnly(false); }}
                  className="shrink-0 inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-[12px] font-semibold text-swiggy-orange hover:bg-orange-50 transition"
                >
                  <IconClose size={12} /> Clear
                </button>
              )}
              {isFiltered && shown > 0 && (
                <span className="shrink-0 self-center chip chip-orange">{shown} of {total}</span>
              )}
            </div>
          </div>

          {/* Category jump rail */}
          {sections.length > 1 && (
            <div className="flex gap-2 overflow-x-auto no-scrollbar px-4 pb-2.5">
              {sections.map((c) => (
                <button
                  key={c.title}
                  onClick={() => jumpTo(c.title)}
                  className={`shrink-0 px-3 py-1 rounded-full text-[12px] font-semibold whitespace-nowrap transition ${
                    activeCat === c.title
                      ? 'bg-swiggy-dark text-white'
                      : 'bg-surface-secondary text-ink-secondary hover:bg-surface-tertiary'
                  }`}
                >
                  {c.title}
                  <span className="ml-1 opacity-60 tabular-nums">{c.items.length}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* ---------- Scrollable menu ---------- */}
        <div ref={scrollRef} onScroll={onScroll} className="flex-1 overflow-y-auto px-4 pb-4">
          {loading ? (
            <div className="divide-y divide-line-subtle">
              {[0, 1, 2, 3, 4].map((i) => <DishSkeleton key={i} />)}
            </div>
          ) : error ? (
            <div className="py-12 text-center">
              <div className="w-12 h-12 rounded-2xl bg-surface-secondary grid place-items-center text-swiggy-red mx-auto mb-3">
                <IconAlertTriangle size={22} />
              </div>
              <div className="font-bold text-ink-primary text-sm">Couldn't load this menu</div>
              <div className="text-xs text-ink-tertiary mt-1 mb-4 max-w-xs mx-auto leading-relaxed">{error}</div>
              <button onClick={onRetry} className="btn-secondary inline-flex">
                <IconRefresh size={16} /> Try again
              </button>
            </div>
          ) : !menu || total === 0 ? (
            <div className="py-16 text-center">
              <div className="w-12 h-12 rounded-2xl bg-surface-secondary grid place-items-center text-ink-tertiary mx-auto mb-3">
                <IconStore size={22} />
              </div>
              <div className="font-bold text-ink-primary text-sm">No menu right now</div>
              <div className="text-xs text-ink-tertiary mt-1 max-w-xs mx-auto leading-relaxed">
                Swiggy isn't serving a menu for {restaurant.name} at the moment. Try again in a bit.
              </div>
            </div>
          ) : shown === 0 ? (
            <div className="py-16 text-center">
              <div className="w-12 h-12 rounded-2xl bg-surface-secondary grid place-items-center text-ink-tertiary mx-auto mb-3">
                <IconSearch size={22} />
              </div>
              <div className="font-bold text-ink-primary text-sm">No dishes match</div>
              <div className="text-xs text-ink-tertiary mt-1 mb-4 max-w-xs mx-auto leading-relaxed">
                None of the {total} dishes here match {q.trim() ? `“${q.trim()}”` : 'these filters'}.
              </div>
              <button
                onClick={() => { setQ(''); setVegOnly(false); setBestsellerOnly(false); }}
                className="btn-secondary inline-flex"
              >
                Clear filters
              </button>
            </div>
          ) : (
            sections.map((c) => (
              <div
                key={c.title}
                ref={(el) => { sectionRefs.current[c.title] = el; }}
                className="mt-2 first:mt-0"
              >
                {/* sticky category header — sticks to the top of the scroll box */}
                <div className="flex items-center gap-2 py-2 sticky top-0 bg-white/95 backdrop-blur z-[1]">
                  {/recommend|bestseller/i.test(c.title) && <IconStar size={14} className="text-amber-500" />}
                  <span className="text-[13px] font-black tracking-tight text-ink-primary">{c.title}</span>
                  <span className="text-[11px] font-bold text-ink-tertiary tabular-nums">{c.items.length}</span>
                  <span className="flex-1 h-px bg-line-subtle" />
                </div>
                <div className="divide-y divide-line-subtle">
                  {c.items.map((d) => (
                    <DishRow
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

        {/* ---------- Running cart bar ---------- */}
        <div className="shrink-0 border-t border-line-default sticky-blur">
          {overCap && (
            <div className="px-4 py-1.5 bg-amber-50 border-b border-amber-200 text-[11px] font-semibold text-amber-700 flex items-center gap-1.5">
              <IconAlertTriangle size={13} />
              Over Swiggy's ₹{SWIGGY_ORDER_CAP.toLocaleString('en-IN')} cap — we'll split this into 2 orders automatically.
            </div>
          )}
          <div className="px-4 py-3 flex items-center gap-3">
            <div className="flex-1 min-w-0">
              <div className="text-[11px] text-ink-tertiary inline-flex items-center gap-1.5">
                <IconCart size={12} /> from {restaurant.name}
              </div>
              <div className="font-black text-ink-primary tabular-nums leading-tight">
                {items === 0
                  ? <span className="text-sm font-bold text-ink-tertiary">No items yet</span>
                  : <>{items} item{items === 1 ? '' : 's'} · ₹{subtotal}</>}
              </div>
            </div>
            <button onClick={onClose} className="btn-primary">
              Done <IconCheck size={18} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
