import { useState } from 'react';
import { Link } from 'react-router-dom';
import AddonCard from '../components/AddonCard';
import { FoodImage } from '../components/RestaurantCard';
import { useCelebration } from '../state/CelebrationContext';
import { useSwiggy } from '../state/SwiggyContext';
import { useProducts, useOccasionEssentials } from '../hooks/useSwiggyData';
import type { Product } from '../lib/mcp/types';
import {
  IconSearch, IconClose, IconBolt, IconArrowRight, IconCart, IconUsers, IconUser,
  IconRefresh, IconAlertTriangle, IconMapPin,
} from '../components/icons/Icons';
import { DietMark } from '../components/DietMark';
import { OccasionIcon } from '../components/OccasionIcon';

export default function Addons() {
  const {
    cuisinesInCart, groupSize, foodTotal,
    addonSelections, guestAddons, addAddon, setAddonQty, addonTotal, addonCount,
    vegCount, nonVegCount, kidCount, occasion, occasions,
  } = useCelebration();

  const { addressId, address } = useSwiggy();

  const [q, setQ] = useState('');
  const searching = q.trim().length > 0;

  // Empty query → the user's real "go-to" reorders. Typed query → Instamart search.
  const { data: products, loading, error, reload } = useProducts(q);

  // Occasion-specific shelf (e.g. House Party → chips, drinks, ice, plates).
  // Always recommend for an event type; when none is selected (or the chosen
  // type has no curated list), default to House Party so the shelf is never empty.
  const houseParty = occasions.find((o) => o.id === 'house-party') ?? null;
  const recoOccasion = occasion?.essentials?.length ? occasion : houseParty;
  const essentialTerms = recoOccasion?.essentials ?? [];
  const essentials = useOccasionEssentials(searching ? [] : essentialTerms);
  const showEssentials = !searching && essentialTerms.length > 0;

  // 0 when the product isn't in the basket yet.
  const qtyOf = (p: Product) => addonSelections.find((l) => l.product.id === p.id)?.qty ?? 0;

  const cuisineList = Array.from(cuisinesInCart).join(', ');

  return (
    <div className="mx-auto max-w-[1264px] px-5 pb-16 pt-6 md:px-8">
      {/* ── Title block: peach wash, stepper, headline (Figma 7:4285) ── */}
      <section className="reveal rounded-[24px] bg-gradient-to-b from-[#fff2ea] via-[rgba(255,248,245,0.8)] to-[rgba(255,248,245,0)] p-6 shadow-[0px_1px_2px_0px_rgba(0,0,0,0.05)] sm:p-10">
        <div className="flex flex-col gap-5">
          <div className="flex flex-wrap items-center justify-between gap-y-4">
            <div className="inline-flex items-center gap-3 rounded-full bg-white/80 px-4 py-2 shadow-[0px_1px_2px_0px_rgba(0,0,0,0.05)] backdrop-blur-[4px]">
              <span className="text-[11px] font-bold uppercase leading-[14px] tracking-[0.55px] text-ck-signBody">
                Step 3 of 3
              </span>
              <span className="flex items-center gap-1" aria-hidden="true">
                {[0, 1, 2].map((i) => (
                  <span key={i} className="h-2 w-5 rounded-full bg-ck-planOrange" />
                ))}
              </span>
            </div>
            <span className="inline-flex items-center gap-2 rounded-full bg-ck-imTint px-3.5 py-1.5 text-[12px] font-bold tracking-[0.24px] text-ck-imInk">
              <IconBolt size={13} /> 15-min delivery · Instamart
            </span>
          </div>

          <div className="flex flex-col gap-3">
            <h1 className="max-w-[896px] text-[32px] font-extrabold leading-tight tracking-[-1.2px] text-ck-signInk sm:text-[40px] lg:text-[48px] lg:leading-[56px]">
              Add <span className="text-ck-imInk">Instamart</span> to the table
            </h1>
            <p className="max-w-[672px] text-[15px] leading-[24px] text-ck-signBody sm:text-[16px] sm:leading-[26px]">
              Groceries and sides that arrive <b className="font-bold text-ck-signInk">before</b> the
              food — so the table's set and the drinks are cold when everyone walks in.
            </p>
          </div>
        </div>
      </section>

      {/* ── Two-column workspace: main 760 + sticky rail 392 (Figma 7:4305) ── */}
      <div className="mt-8 grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_392px] lg:gap-12">
        <div className="flex min-w-0 flex-col gap-8">
          {/* 1. Intro card */}
          <InstamartHero
            cuisineList={cuisineList}
            groupSize={groupSize}
            vegCount={vegCount}
            nonVegCount={nonVegCount}
            kidCount={kidCount}
            address={address?.display ?? null}
          />

          {/* 2. Search */}
          <div>
            <div className="relative flex h-14 items-center gap-3 rounded-xl bg-white px-4 drop-shadow-[0px_1px_1px_rgba(0,0,0,0.05)] focus-within:shadow-[0_0_0_2px_#5b2e9e]">
              <IconSearch size={17} className="shrink-0 text-ck-signBody" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                disabled={!addressId}
                placeholder="Search all of Instamart — 'milk', 'beer', 'plates'…"
                className="min-w-0 flex-1 bg-transparent text-[14px] text-ink-primary outline-none placeholder:text-ck-signBody disabled:cursor-not-allowed"
              />
              {q && (
                <button
                  onClick={() => setQ('')}
                  className="grid size-6 shrink-0 place-items-center rounded-full bg-surface-tertiary text-ink-tertiary transition hover:bg-surface-secondary"
                  aria-label="Clear search"
                >
                  <IconClose size={13} />
                </button>
              )}
            </div>
            {searching && !loading && !error && addressId && (
              <div className="mt-2 flex items-center gap-2 text-[11px] text-ink-tertiary">
                <span>Live Instamart results for "{q}"</span>
                <span className="rounded-full bg-ck-imTint px-2 py-0.5 font-bold text-ck-imInk">
                  {products.length} result{products.length === 1 ? '' : 's'}
                </span>
              </div>
            )}
          </div>

          {/* Instamart items guests added on their own devices — read-only here. */}
          {guestAddons.length > 0 && (
            <div className="rounded-[24px] bg-ck-imCard p-5 drop-shadow-[0px_1px_1px_rgba(91,46,158,0.05)]">
              <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.55px] text-ck-imInk">
                <IconUsers size={13} /> Added by your guests
              </div>
              <div className="mt-2.5 space-y-2">
                {guestAddons.map((l) => (
                  <div key={l.product.id} className="flex items-center gap-2.5 text-sm">
                    <FoodImage src={l.product.imageUrl} alt="" className="size-8 shrink-0 rounded-lg" />
                    <span className="min-w-0 flex-1 truncate font-medium text-ink-primary">
                      {l.product.name}
                    </span>
                    <span className="shrink-0 tabular-nums text-ink-tertiary">× {l.qty}</span>
                    <span className="w-14 shrink-0 text-right font-bold tabular-nums text-ink-primary">
                      ₹{l.product.price * l.qty}
                    </span>
                  </div>
                ))}
              </div>
              <p className="mt-2.5 text-[11px] leading-snug text-ink-tertiary">
                These join your Instamart order automatically. Add your own picks below.
              </p>
            </div>
          )}

          {/* 3. Shelves */}
          <div className="flex flex-col gap-8">
        {!addressId ? (
          <NoAddressState />
        ) : searching ? (
          <Section
            icon={<IconSearch size={18} />}
            title={`Instamart results for "${q}"`}
            subtitle="Live from Instamart — prices and stock are real."
          >
            <Shelf
              loading={loading}
              error={error}
              products={products}
              onRetry={reload}
              empty={<EmptyState query={q} onClear={() => setQ('')} />}
              qtyOf={qtyOf}
              onAdd={addAddon}
              onSetQty={setAddonQty}
            />
          </Section>
        ) : (
          <>
            {/* Occasion essentials — curated for the event, live Instamart prices. */}
            {showEssentials && (
              <Section
                icon={<OccasionIcon icon={recoOccasion?.icon} size={18} />}
                title={`${recoOccasion?.name} essentials`}
                subtitle={
                  occasion?.essentials?.length
                    ? 'Hand-picked for your event — real Instamart prices, one tap to add.'
                    : 'Popular party picks — real Instamart prices, one tap to add.'
                }
              >
                <Shelf
                  loading={essentials.loading}
                  error={essentials.error}
                  products={essentials.data}
                  onRetry={essentials.reload}
                  empty={<NoGoToState />}
                  qtyOf={qtyOf}
                  onAdd={addAddon}
                  onSetQty={setAddonQty}
                />
              </Section>
            )}

            {/* The guest's own Instamart reorders. */}
            <Section
              icon={<IconRefresh size={18} />}
              title="Your usuals from Instamart"
              subtitle="The items you actually reorder, straight from your Instamart history."
            >
              <Shelf
                loading={loading}
                error={error}
                products={products}
                onRetry={reload}
                empty={<NoGoToState />}
                qtyOf={qtyOf}
                onAdd={addAddon}
                onSetQty={setAddonQty}
              />
            </Section>
          </>
        )}
          </div>

          <p className="mx-auto mt-2 max-w-md text-center text-[11px] text-ink-tertiary">
            Everything here is live Instamart stock for your address — pick what matters, skip the rest.
          </p>
        </div>

        {/* ── Sticky rail: the running total, out of the way of the shelf ── */}
        <aside className="lg:sticky lg:top-24">
          <div className="flex flex-col gap-6 rounded-[24px] bg-ck-gcInk p-6 shadow-[0px_20px_25px_-5px_rgba(0,0,0,0.1),0px_8px_10px_-6px_rgba(0,0,0,0.1)]">
            <div className="flex flex-wrap items-center gap-1.5 text-[12px] leading-4 text-ck-ocOnDarkMu">
              <span>Food ₹{foodTotal} ·</span>
              <span className="font-semibold text-ck-imLine">
                Instamart ₹{addonTotal}
                {addonCount > 0 && ` · ${addonCount} add-on${addonCount === 1 ? '' : 's'}`}
              </span>
            </div>

            <div className="flex flex-col gap-1">
              <div className="text-[11px] font-bold uppercase leading-[14px] tracking-[0.55px] text-ck-ocOnDarkMu">
                Grand total
              </div>
              <div className="text-[32px] font-extrabold leading-9 tabular-nums text-white">
                ₹{foodTotal + addonTotal}
              </div>
            </div>

            <div className="h-px w-full bg-[#50443f]" />

            <div className="flex flex-col gap-3">
              <Link
                to="/confirm"
                className="inline-flex h-14 w-full items-center justify-center gap-2 rounded-full bg-ck-planOrange text-[17px] font-bold text-white shadow-[0px_8px_24px_-4px_rgba(249,127,26,0.35)] transition hover:brightness-105"
              >
                Review &amp; place <IconArrowRight size={15} />
              </Link>
              <Link
                to="/group"
                className="inline-flex h-12 w-full items-center justify-center rounded-full text-[14px] font-semibold text-ck-ocOnDarkMu transition hover:bg-white/10 hover:text-white"
              >
                ← Menu
              </Link>
            </div>

            <div className="flex items-center gap-2 px-1 pt-2 text-[12px] leading-[18px] text-ck-ocOnDarkMu">
              <IconBolt size={13} className="shrink-0" />
              Synced delivery automatically applied
            </div>
          </div>
        </aside>
      </div>

      {/*
        The rail carries the total on desktop. On phones it sits at the bottom
        of a long scroll, so the old fixed bar stays — same numbers, same
        links, just the layout the frame does not cover.
      */}
      <div className="sticky-blur fixed inset-x-0 bottom-0 z-20 border-t border-line-default lg:hidden">
        <div className="mx-auto flex max-w-5xl items-center gap-3 px-5 py-3">
          <div className="min-w-0 flex-1">
            <div className="truncate text-xs text-ink-tertiary">
              Food ₹{foodTotal} · <span className="font-semibold text-ck-imInk">Instamart ₹{addonTotal}</span>
              {addonCount > 0 && ` · ${addonCount} add-on${addonCount === 1 ? '' : 's'}`}
            </div>
            <div className="text-lg font-black leading-tight tabular-nums text-ink-primary">
              ₹{foodTotal + addonTotal}
            </div>
          </div>
          <Link to="/group" className="btn-ghost text-sm">← Menu</Link>
          <Link to="/confirm" className="btn-primary">
            Review &amp; place <IconArrowRight size={18} />
          </Link>
        </div>
      </div>
    </div>
  );
}

// ── Presentational sub-components (DRY / single-responsibility) ───────────────

function InstamartHero({
  cuisineList, groupSize, vegCount, nonVegCount, kidCount, address,
}: {
  cuisineList: string; groupSize: number; vegCount: number; nonVegCount: number; kidCount: number;
  address: string | null;
}) {
  return (
    <div className="reveal flex flex-col gap-4 rounded-[24px] bg-ck-imCard p-5 drop-shadow-[0px_1px_1px_rgba(91,46,158,0.05)]">
      <div className="flex items-start gap-4">
        <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-ck-imInk text-white shadow-[0px_4px_6px_-1px_rgba(91,46,158,0.25),0px_2px_4px_-2px_rgba(91,46,158,0.25)]">
          <IconBolt size={22} />
        </span>
        <div className="min-w-0 pt-0.5">
          <div className="text-[16px] font-bold leading-[22px] tracking-[-0.08px] text-ck-signInk">
            Instamart arrives ~15 min before your food.
          </div>
          <div className="text-[14px] leading-5 text-ck-signBody">
            Set the table, chill the drinks, lay out the plates — guests walk in, food shows up.
          </div>
        </div>
      </div>

      <div className="h-px w-full bg-ck-imLine" />

      <div className="flex flex-wrap items-center gap-x-2 gap-y-2 text-[12px]">
        <span className="text-[14px] font-semibold leading-5 text-ck-signBody">Your party</span>
        {cuisineList && (
          <span className="max-w-[448px] truncate rounded-full bg-ck-imTint px-3 py-1 font-semibold leading-4 text-ck-imInk">
            {cuisineList}
          </span>
        )}
        <span className="inline-flex items-center gap-1.5 rounded-full bg-ck-cbTile px-3 py-1 font-semibold leading-4 text-ck-signBody">
          <IconUsers size={13} /> {groupSize}
        </span>
        {vegCount > 0 && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-ck-dlgWin px-3 py-1 font-semibold leading-4 text-ck-ocVeg">
            <DietMark d="veg" size={13} /> {vegCount} veg
          </span>
        )}
        {nonVegCount > 0 && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-ck-chipFoodBg px-3 py-1 font-semibold leading-4 text-ck-signBody">
            <span aria-hidden="true" className="size-2 rounded-full bg-[#ba1a1a]" />
            {nonVegCount} non-veg
          </span>
        )}
        {kidCount > 0 && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-ck-butter px-3 py-1 font-semibold leading-4 text-ck-rust">
            <IconUser size={13} /> {kidCount} kid{kidCount > 1 ? 's' : ''}
          </span>
        )}
        {address && (
          <span className="inline-flex max-w-[220px] items-center gap-1.5 rounded-full bg-ck-cbTile px-3 py-1 font-semibold leading-4 text-ck-signBody">
            <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-ck-signBody" />
            <span className="truncate">{address}</span>
          </span>
        )}
      </div>
    </div>
  );
}

/** Loading / error / empty / grid — shared by the search, essentials and usuals shelves. */
function Shelf({
  loading, error, products, onRetry, empty, qtyOf, onAdd, onSetQty,
}: {
  loading: boolean;
  error: string | null;
  products: Product[];
  onRetry: () => void;
  empty: React.ReactNode;
  qtyOf: (p: Product) => number;
  onAdd: (p: Product) => void;
  onSetQty: (id: string, qty: number) => void;
}) {
  if (loading) return <SkeletonGrid />;
  if (error) return <ErrorState message={error} onRetry={onRetry} />;
  if (products.length === 0) return <>{empty}</>;
  return (
    <div className="grid animate-fade-in grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-3">
      {products.map((p) => (
        <AddonCard
          key={p.id}
          p={p}
          qty={qtyOf(p)}
          onAdd={() => onAdd(p)}
          onSetQty={(qty) => onSetQty(p.id, qty)}
        />
      ))}
    </div>
  );
}

function Section({
  icon, title, subtitle, children,
}: { icon: React.ReactNode; title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <section className="reveal">
      <div className="flex items-center gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-ck-chipFoodBg text-ck-planOrange drop-shadow-[0px_1px_1px_rgba(0,0,0,0.05)]">
          {icon}
        </span>
        <div className="min-w-0">
          <h2 className="truncate text-[20px] font-bold leading-7 tracking-[-0.3px] text-ck-signInk">
            {title}
          </h2>
          <div className="mt-0.5 text-[13px] leading-[18px] text-ck-signBody">{subtitle}</div>
        </div>
      </div>
      <div className="mt-5">{children}</div>
    </section>
  );
}

function SkeletonGrid() {
  return (
    <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-3">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="animate-pulse rounded-[24px] bg-white p-4">
          <div className="aspect-square w-full rounded-2xl bg-surface-tertiary" />
          <div className="mt-3 space-y-2">
            <div className="h-4 w-4/5 rounded bg-surface-tertiary" />
            <div className="h-3 w-2/5 rounded bg-surface-tertiary" />
          </div>
          <div className="mt-4 h-12 w-full rounded-full bg-surface-tertiary" />
        </div>
      ))}
    </div>
  );
}

function StateCard({
  icon, title, body, action,
}: { icon: React.ReactNode; title: string; body: string; action?: React.ReactNode }) {
  return (
    <div className="rounded-[24px] bg-white p-10 text-center drop-shadow-[0px_1px_1px_rgba(0,0,0,0.05)]">
      <div className="mx-auto mb-3 grid size-14 place-items-center rounded-2xl bg-ck-imTint text-ck-imInk">
        {icon}
      </div>
      <div className="font-bold text-ink-primary">{title}</div>
      <div className="text-xs text-ink-tertiary mt-1 mb-4 max-w-sm mx-auto">{body}</div>
      {action}
    </div>
  );
}

function EmptyState({ query, onClear }: { query: string; onClear: () => void }) {
  return (
    <StateCard
      icon={<IconCart size={24} />}
      title={`Instamart has nothing for "${query}"`}
      body="Try a different word, or clear the search to see the items you usually reorder."
      action={<button onClick={onClear} className="btn-secondary inline-flex">Clear search</button>}
    />
  );
}

function NoGoToState() {
  return (
    <StateCard
      icon={<IconCart size={24} />}
      title="No Instamart reorders yet"
      body="We show your go-to items here once you've ordered from Instamart. For now, search for what you need — ice, plates, cold drinks."
    />
  );
}

function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <StateCard
      icon={<IconAlertTriangle size={24} />}
      title="Couldn't reach Instamart"
      body={message}
      action={
        <button onClick={onRetry} className="btn-secondary inline-flex items-center gap-1.5">
          <IconRefresh size={15} /> Try again
        </button>
      }
    />
  );
}

function NoAddressState() {
  return (
    <StateCard
      icon={<IconMapPin size={24} />}
      title="Pick a delivery address first"
      body="Instamart stock and prices depend on where you are. Choose an address from the header and we'll load what's available near you."
    />
  );
}
