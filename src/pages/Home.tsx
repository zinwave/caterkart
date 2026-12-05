import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import Seo from '../components/Seo';
import { faqJsonLd, organizationJsonLd, serviceJsonLd, websiteJsonLd } from '../lib/seo';

import dish1 from '../assets/home2/hero-dish-1.png';
import dish2 from '../assets/home2/hero-dish-2.png';
import dish3 from '../assets/home2/hero-dish-3.png';
import dish4 from '../assets/home2/hero-dish-4.png';
import pillNoFee from '../assets/home2/pill-no-fee.svg';
import pillSynced from '../assets/home2/pill-synced.svg';
import pillPayOnDelivery from '../assets/home2/pill-pay.svg';
import iconRestaurants from '../assets/home2/card-swiggy-icon.png';
import iconCaterbox from '../assets/home2/card-pot-icon.png';
import iconCosts from '../assets/home2/info-light.svg';
import iconPackaging from '../assets/home2/info-dark.svg';
import tickLight from '../assets/home2/tick-light.svg';
import tickDark from '../assets/home2/tick-dark.svg';
import ctaArrow from '../assets/home2/cta-arrow.svg';
import trackArrow from '../assets/home2/track-arrow.svg';
import benefit2 from '../assets/home2/benefit-2.svg';
import benefit3 from '../assets/home2/benefit-3.svg';
import benefit4 from '../assets/home2/benefit-4.svg';
import v0 from '../assets/home2/v.svg';
import v1 from '../assets/home2/v1.svg';
import v2 from '../assets/home2/v2.svg';
import v3 from '../assets/home2/v3.svg';
import v4 from '../assets/home2/v4.svg';
import v5 from '../assets/home2/v5.svg';
import v6 from '../assets/home2/v6.svg';
import v7 from '../assets/home2/v7.svg';
import v8 from '../assets/home2/v8.svg';
import v9 from '../assets/home2/v9.svg';
import v10 from '../assets/home2/v10.svg';
import v11 from '../assets/home2/v11.svg';
import v12 from '../assets/home2/v12.svg';
import v13 from '../assets/home2/v13.svg';
import v14 from '../assets/home2/v14.svg';

// =====================================================
// Landing page — Figma 192:4790 ("option 4"), 1280 wide,
// content column 1152.
//
// Five bands: the orange hero, two service cards that overlap up into it,
// the buffet notice, the four benefit cards, and the track-order banner.
//
// Sizes below are the frame's own. Several are fractional (268.5 columns,
// 19.67 gaps, 23.604 headings) because the benefit row was laid out on a
// 0.984 scale in the design file; they are kept rather than rounded so the
// row matches the frame instead of drifting a pixel per card.
//
// Mobile is not a separate frame. Everything that is a fixed desktop size
// here collapses to a fluid one below `md`, and the two-up grids become
// single columns.
// =====================================================

/** Shared by both service cards — the only thing that differs is the palette. */
function ServiceCard({
  tone, tag, icon, iconClass, title, body, cta, ctaTo, chips, checks, panel,
}: {
  tone: 'light' | 'dark';
  tag: string;
  icon: string;
  iconClass: string;
  title: string;
  body: ReactNode;
  cta: string;
  ctaTo: string;
  chips: string[];
  checks: string[];
  panel: { label: string; icon: string; items: [string, string][] };
}) {
  const dark = tone === 'dark';
  return (
    <div
      className={`relative flex flex-1 flex-col overflow-hidden rounded-[30px] p-6 md:p-8 ${
        dark
          ? 'bg-ck-espresso shadow-[0px_14px_40px_-6px_rgba(47,44,42,0.18)]'
          : 'bg-white shadow-[0px_14px_40px_-6px_rgba(74,63,55,0.12)]'
      }`}
    >
      <span
        aria-hidden
        className={`pointer-events-none absolute -right-16 -top-16 size-56 rounded-full blur-[40px] ${
          dark ? 'bg-[rgba(104,92,83,0.3)]' : 'bg-ck-peachPale'
        }`}
      />

      {/* Tag + icon */}
      <div className="relative flex items-center justify-between gap-3">
        <span
          className={`inline-flex items-center rounded-full px-3.5 py-1.5 text-[11px] font-extrabold uppercase leading-[16px] tracking-[0.9px] md:text-[12px] ${
            dark ? 'bg-ck-mocha text-ck-blush' : 'bg-ck-peachDeep text-ck-hmTagInk'
          }`}
        >
          {tag}
        </span>
        {/* overflow-hidden because the dark card's glyph is authored larger
            than the 48px well it sits in. */}
        <span
          className={`grid size-12 shrink-0 place-items-center overflow-hidden rounded-full ${
            dark
              ? 'bg-[rgba(104,92,83,0.5)] shadow-[0px_1px_2px_0px_rgba(0,0,0,0.05)]'
              : 'bg-ck-peachPale drop-shadow-[0px_1px_1px_rgba(0,0,0,0.05)]'
          }`}
        >
          <img src={icon} alt="" className={iconClass} />
        </span>
      </div>

      <div className="relative flex flex-col gap-[11.4px] pb-6">
        <h2
          className={`pt-[12.6px] text-[24px] font-extrabold leading-[32px] tracking-[-0.7px] md:text-[28px] md:leading-[38px] ${
            dark ? 'text-ck-blush' : 'text-ck-ink'
          }`}
        >
          {title}
        </h2>

        <p
          className={`pb-[12.6px] text-[14px] font-medium leading-[22.75px] ${
            dark ? 'text-[rgba(254,238,229,0.8)]' : 'text-ck-body'
          }`}
        >
          {body}
        </p>

        <Link
          to={ctaTo}
          className="flex w-full items-center justify-center gap-2 rounded-full bg-ck-orange px-6 py-4 text-[14px] font-extrabold tracking-[-0.14px] text-ck-hmCtaInk drop-shadow-[0px_4px_7px_rgba(251,127,26,0.25)] transition hover:brightness-[1.03] active:scale-[0.995]"
        >
          {cta}
          <img src={ctaArrow} alt="" className="size-[13.333px]" />
        </Link>

        <div className="flex flex-col gap-2.5 pt-[12.6px]">
          <div
            className={`text-[10px] font-bold uppercase leading-3 tracking-[0.8px] ${
              dark ? 'text-[rgba(254,238,229,0.6)]' : 'text-ck-hmLabel'
            }`}
          >
            Ideal for:
          </div>
          <div className="flex flex-wrap gap-2">
            {chips.map((c) => (
              <span
                key={c}
                className={`inline-flex items-center rounded-full px-3 py-1 text-[12px] font-bold leading-4 tracking-[0.24px] ${
                  dark ? 'bg-[rgba(104,92,83,0.5)] text-ck-blush' : 'bg-ck-peachDeep text-ck-ink'
                }`}
              >
                {c}
              </span>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3.5 pt-[12.6px] sm:grid-cols-2">
          {checks.map((c) => (
            <div key={c} className="flex items-start gap-2.5">
              <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-ck-orange/20">
                <img src={dark ? tickDark : tickLight} alt="" className="h-[8.531px] w-[11.188px]" />
              </span>
              <span
                className={`text-[12px] font-bold leading-4 tracking-[0.12px] ${
                  dark ? 'text-ck-blush' : 'text-ck-ink'
                }`}
              >
                {c}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* The panel is pinned to the bottom so both cards end on the same line
          even when one has a longer description. */}
      <div className="relative mt-auto">
        <div
          className={`flex flex-col gap-2.5 rounded-[18px] p-4 ${
            dark
              ? 'border border-[rgba(222,193,176,0.1)] bg-[rgba(104,92,83,0.4)] backdrop-blur-[12px]'
              : 'bg-ck-peach'
          }`}
        >
          <div
            className={`flex items-center justify-between border-b pb-[9px] ${
              dark ? 'border-[rgba(254,238,229,0.1)]' : 'border-[rgba(222,193,176,0.3)]'
            }`}
          >
            <span
              className={`text-[10px] font-extrabold uppercase leading-3 tracking-[0.5px] ${
                dark ? 'text-ck-hmPackInk' : 'text-ck-rust'
              }`}
            >
              {panel.label}
            </span>
            <img src={panel.icon} alt="" className="size-[13.333px]" />
          </div>

          <ul className="flex flex-col gap-1.5">
            {panel.items.map(([strong, rest]) => (
              <li key={strong} className="flex items-start gap-2 text-[12px] leading-4 tracking-[0.12px]">
                <span className={dark ? 'text-ck-orange' : 'text-ck-hmBullet'}>•</span>
                <span className={dark ? 'text-[rgba(254,238,229,0.9)]' : 'text-ck-hmTagInk'}>
                  <b className="font-bold">{strong}</b>
                  <span className="font-medium">{rest}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

/** The four benefit cards. `art` is the illustration, `n` the 01–04 marker. */
function BenefitCard({
  n, art, title, body, note,
}: { n: string; art: ReactNode; title: string; body: string; note: string }) {
  return (
    <article className="relative flex h-full flex-col items-start rounded-[19.67px] border-[0.984px] border-ck-hmArtLine bg-ck-peach px-[19.67px] py-[15.736px]">
      <span className="absolute left-[19.67px] top-[19.67px] font-dm text-[11.802px] font-medium leading-[15.736px] tracking-[0.5901px] text-ck-hmArtNum">
        {n}
      </span>

      <div className="flex h-[102.285px] w-full items-start justify-center pb-[3.934px]">{art}</div>

      <h3 className="pt-1 text-[23.604px] font-semibold leading-[27.381px] tracking-[-0.4918px] text-ck-hmArtHead lg:text-[18px] lg:leading-[24px] xl:text-[20px] xl:leading-[27px]">
        {title}
      </h3>

      <p className="pt-[7.868px] text-[13.769px] leading-[19.67px] text-ck-hmArtBody">{body}</p>

      {/* Pushed to the bottom so the rules line up across cards of
          different copy lengths. */}
      <div className="mt-auto flex w-full items-center gap-[7.868px] border-t-[0.984px] border-ck-hmArtHair pt-[7.868px]">
        <span className="font-dm text-[15.736px] leading-[23.604px] text-ck-hmArtTick">✓</span>
        <span className="font-dm text-[11.802px] font-medium leading-[15.736px] text-ck-hmArtNote">{note}</span>
      </div>
    </article>
  );
}

export default function Home() {
  return (
    <div className="bg-ck-creamWarm md:bg-ck-cream">
      {/*
        The only route with a real organic audience, so it carries the full
        structured-data graph. The same graph is inlined statically in
        index.html, because most AI crawlers never run this component.
      */}
      <Seo path="/" jsonLd={[organizationJsonLd(), websiteJsonLd(), serviceJsonLd(), faqJsonLd()]} />

      {/* ── 1. Hero ── */}
      <section className="relative overflow-hidden bg-gradient-to-b from-ck-orange via-ck-orange to-ck-orangeDeep px-5 pb-24 pt-8 md:px-6 md:pb-28 md:pt-10">
        <span
          aria-hidden
          className="pointer-events-none absolute -left-20 -top-32 size-96 rounded-full bg-white/10 blur-[64px]"
        />
        <span
          aria-hidden
          className="pointer-events-none absolute -right-32 top-[calc(50%+250px)] size-[500px] -translate-y-1/2 rounded-full bg-[rgba(255,182,138,0.2)] blur-[64px]"
        />

        <div className="relative mx-auto flex max-w-[1104px] flex-col items-center">
          <h1 className="mb-5 max-w-[896px] text-center text-[34px] font-extrabold leading-[1.08] tracking-[-0.9px] text-ck-ink sm:text-[44px] md:text-[54px] lg:text-[64px] lg:leading-[70px] lg:tracking-[-1.9px]">
            Order for any occasion
          </h1>

          <p className="mb-10 max-w-[640px] px-4 text-center text-[15px] font-bold leading-[24px] text-ck-inkSoft md:text-[18px] md:leading-[28px]">
            Two ways to feed the room: the restaurants everyone already loves, or our partner
            kitchens cooking to your menu.
          </p>

          {/* Four 224px circles overlapping by 48px, with three tilted pills
              pinned to the row. The ring is a 6px white box-shadow rather
              than a border so it sits outside the photo and the circles
              still touch at -48. */}
          <div className="relative w-full px-0 pb-10 pt-3 md:px-[104px]">
            <div className="flex items-center justify-center">
              {[dish1, dish2, dish3, dish4].map((src, i) => (
                <span
                  key={src}
                  className={`relative shrink-0 overflow-hidden rounded-full shadow-[0px_0px_0px_6px_white,0px_12px_36px_0px_rgba(47,44,42,0.25)] ${
                    i < 3 ? '-mr-7 md:-mr-10' : ''
                  } size-[104px] sm:size-[140px] md:size-[180px]`}
                >
                  <img src={src} alt="" className="size-full object-cover" />
                </span>
              ))}
            </div>

            <span className="absolute left-[2%] top-0 -rotate-2 md:left-[13.75%] md:-top-[3px]">
              <HeroPill icon={pillNoFee} iconClass="h-[15.75px] w-[16.5px]" label="No platform fee" />
            </span>
            <span className="absolute -bottom-[15px] left-1/2 -translate-x-1/2 rotate-[1.5deg]">
              <HeroPill icon={pillSynced} iconClass="size-3" label="Synced delivery — all at once" wide />
            </span>
            <span className="absolute right-[2%] top-0 -rotate-1 md:right-[13.75%] md:-top-[3px]">
              <HeroPill icon={pillPayOnDelivery} iconClass="h-3 w-[16.5px]" label="Pay on delivery" />
            </span>
          </div>
        </div>
      </section>

      {/*
        The cards break up into the hero. In the frame that is an absolutely
        positioned section; here it is a negative margin, which does the same
        thing without taking the cards out of flow and leaving a hole for
        everything below to fall into.
      */}
      <section id="order" className="relative z-10 -mt-16 md:-mt-[69px]">
        <div className="mx-auto max-w-[1152px] px-5 md:px-6">
          <div className="flex flex-col items-stretch gap-4 md:flex-row md:gap-6">
            <ServiceCard
              tone="light"
              tag="Powered by Swiggy"
              icon={iconRestaurants}
              iconClass="size-12 object-contain"
              title="From multiple restaurants"
              body="Everyone's favourite place, in one go. Each kitchen is fired at its own time so the whole table lands together."
              cta="Choose restaurants"
              ctaTo="/create"
              chips={['House party', 'Birthday', 'Team dinner', 'Friends catching up']}
              checks={[
                'Many restaurants, one order',
                'Synced delivery, all at once',
                'Instamart plates, cups & ice',
                'One bill at the end',
              ]}
              panel={{
                label: 'What it costs',
                icon: iconCosts,
                items: [
                  ['No platform fee', ' — we add nothing on top'],
                  ['No delivery markup', " — Swiggy's own prices, as if you ordered direct"],
                  ['Pay on delivery', ' — from your own Swiggy account'],
                ],
              }}
            />
            <ServiceCard
              tone="dark"
              tag="Our partner kitchens"
              icon={iconCaterbox}
              iconClass="size-12 object-contain"
              title="CaterBox meal boxes"
              body="A menu built dish by dish, cooked by our hand-picked partner kitchens, packed one box per guest."
              cta="Build your menu"
              ctaTo="/caterbox"
              chips={['Office party', 'Birthday', 'Housewarming', 'Wedding function']}
              checks={[
                'Fully customisable menu',
                'Vetted partner kitchens',
                'One box per guest, 30–500',
                'Add live counters & artists',
              ]}
              panel={{
                label: 'Pick your packaging',
                icon: iconPackaging,
                items: [
                  ['Reusable carriers', ' — collected the next day'],
                  ['Biodegradable', ' — bagasse box, wooden cutlery'],
                  ['Co-branded sleeves', ' — your brand on every box'],
                ],
              }}
            />
          </div>
        </div>
      </section>

      {/* ── 3. Buffet notice ── */}
      <section className="mx-auto mt-10 max-w-[1152px] px-5 md:mt-14 md:px-6">
        <div className="flex flex-wrap items-center gap-3.5 rounded-2xl border border-[rgba(222,193,176,0.3)] bg-ck-peach p-[21px] drop-shadow-[0px_1px_1px_rgba(0,0,0,0.05)]">
          <span className="inline-flex items-center rounded-full bg-ck-butter px-3.5 py-1 text-[12px] font-extrabold uppercase leading-4 tracking-[0.3px] text-ck-inkSoft">
            Buffet
          </span>
          <span className="text-[14px] font-medium leading-5 text-ck-ink">
            On-site buffet is paused — CaterBox covers the same menus, packed per guest.
          </span>
        </div>
      </section>

      {/* ── 4. Why CaterKart ── */}
      <section className="mx-auto mt-12 max-w-[1152px] px-5 md:mt-14 md:px-6">
        <div className="flex flex-col gap-1">
          <span className="text-[14px] font-extrabold uppercase leading-3 tracking-[1.2px] text-ck-rust">
            Why CaterKart?
          </span>
          <h2 className="text-[24px] font-extrabold leading-[34px] tracking-[-0.7px] text-ck-inkSoft md:text-[28px] md:leading-[42px]">
            True of whichever you pick
          </h2>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-[19.67px] sm:grid-cols-2 lg:grid-cols-4">
          <BenefitCard
            n="01"
            art={<BenefitArtFees />}
            title="No fees, either way."
            body="₹0 platform fee and ₹0 delivery fee on both. One clear total up front, and your kitchen's own invoice when it confirms."
            note="More for your table."
          />
          <BenefitCard
            n="02"
            art={<img src={benefit2} alt="" className="h-[98.351px] w-[118.021px]" />}
            title="Everything, together."
            body="Restaurants are fired at staggered times so they converge; CaterBox is delivered to your hour. One doorbell either way."
            note="Together tastes better."
          />
          <BenefitCard
            n="03"
            art={<img src={benefit3} alt="" className="h-[98.351px] w-[118.021px]" />}
            title="More than the meal."
            body="Live counters, artists, photographers and décor attach to either order — they're ours, not the restaurant's."
            note="Make a meal of the moment."
          />
          <BenefitCard
            n="04"
            art={<img src={benefit4} alt="" className="h-[98.351px] w-[118.021px]" />}
            title="People you can check."
            body="CaterBox is cooked by partner kitchens we hand-pick — every one FSSAI-licensed, each carrying ratings you can read."
            note="Good food starts with trust."
          />
        </div>
      </section>

      {/* ── 5. Track order ── */}
      <section className="mx-auto mb-16 mt-10 max-w-[1152px] px-5 md:mt-12 md:px-6">
        <div className="relative flex flex-col items-start justify-between gap-6 overflow-hidden rounded-[32px] bg-gradient-to-r from-ck-orange via-ck-orange to-ck-orangeLift p-7 shadow-[0px_14px_40px_-6px_rgba(251,127,26,0.3)] md:flex-row md:items-center md:p-10">
          <span
            aria-hidden
            className="pointer-events-none absolute -top-10 right-0 size-64 rounded-full bg-white/10 blur-[40px]"
          />
          <div className="relative">
            <h2 className="text-[24px] font-extrabold leading-[34px] tracking-[-0.7px] text-ck-inkSoft md:text-[28px] md:leading-[38px]">
              Already placed an order?
            </h2>
            <p className="mt-2 text-[15px] font-medium leading-[26px] text-ck-inkSoft md:text-[16px]">
              Track it with the phone number you ordered on — no login required.
            </p>
          </div>
          <Link
            to="/caterbox/track"
            className="relative inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-ck-inkSoft px-8 py-4 text-[17px] font-bold tracking-[-0.14px] text-white transition hover:brightness-110 active:scale-[0.99]"
          >
            Track my order
            <img src={trackArrow} alt="" className="size-[13.333px]" />
          </Link>
        </div>
      </section>
    </div>
  );
}

/** A tilted white chip floating over the hero photos. */
function HeroPill({
  icon, iconClass, label, wide = false,
}: { icon: string; iconClass: string; label: string; wide?: boolean }) {
  return (
    <span
      className={`inline-flex items-center gap-2 whitespace-nowrap rounded-full bg-white drop-shadow-[0px_8px_12px_rgba(47,44,42,0.14)] ${
        wide ? 'px-5 py-2.5' : 'px-4 py-2'
      }`}
    >
      <img src={icon} alt="" className={iconClass} />
      <span className="text-[10px] font-extrabold leading-4 tracking-[0.24px] text-ck-ink md:text-[12px]">
        {label}
      </span>
    </span>
  );
}

/**
 * Benefit 01's illustration.
 *
 * The other three exported from Figma as single SVGs; this one did not,
 * because it contains a live text layer (the ₹0 on the badge). Rather than
 * flatten it to a raster, the frame's own layer stack is reproduced here —
 * each piece absolutely positioned by the percentage inset Figma emitted.
 */
function BenefitArtFees() {
  return (
      <div className="h-[98.351px] overflow-clip relative shrink-0 w-[118.021px]">
      <div className="absolute inset-[10%_13.75%_9%_13.75%]">
      <img alt="" className="absolute block inset-0 max-w-none size-full" src={v0} />
      </div>
      <div className="absolute inset-[79.5%_21.25%_13.5%_22.08%]">
      <img alt="" className="absolute block inset-0 max-w-none size-full" src={v1} />
      </div>
      <div className="absolute contents inset-[22%_20%_17%_27.92%]">
      <div className="absolute inset-[22%_45.42%_27.5%_27.92%]">
      <div className="absolute inset-[-1.49%_-2.34%]">
      <img alt="" className="block max-w-none size-full" src={v2} />
      </div>
      </div>
      <div className="absolute inset-[30.5%_51.67%_65%_33.33%]">
      <div className="absolute inset-[-16.67%_-4.17%]">
      <img alt="" className="block max-w-none size-full" src={v3} />
      </div>
      </div>
      <div className="absolute flex inset-[39.57%_43.18%_37.64%_31.1%] items-center justify-center">
      <div className="-rotate-8 flex-none">
      <div className="relative size-full">
      <div className="absolute inset-[-3.95%_-2.63%]">
      <img alt="" className="block max-w-none size-full" src={v4} />
      </div>
      </div>
      </div>
      </div>
      <div className="absolute flex inset-[40.44%_48.64%_41.18%_36.05%] items-center justify-center">
      <div className="-rotate-8 flex-none">
      <p className="[word-break:break-word] font-['Arial:Bold'] font-bold leading-[normal] relative text-[#fffdf8] text-[13.769px] text-center whitespace-nowrap" style={{ fontVariationSettings: '"CTGR" 0, "wdth" 100' }}>
      ₹0
      </p>
      </div>
      </div>
      <div className="absolute inset-[71%_42.92%_17%_47.08%]">
      <div className="absolute inset-[-6.25%]">
      <img alt="" className="block max-w-none size-full" src={v5} />
      </div>
      </div>
      <div className="absolute bottom-[20.5%] left-1/2 right-[45.83%] top-[74.5%]">
      <img alt="" className="absolute block inset-0 max-w-none size-full" src={v6} />
      </div>
      <div className="absolute inset-[71%_20%_17%_70%]">
      <div className="absolute inset-[-6.25%]">
      <img alt="" className="block max-w-none size-full" src={v5} />
      </div>
      </div>
      <div className="absolute inset-[74.5%_22.92%_20.5%_72.92%]">
      <img alt="" className="absolute block inset-0 max-w-none size-full" src={v6} />
      </div>
      <div className="absolute inset-[58.5%_25.42%_24.5%_49.17%]">
      <div className="absolute inset-[-4.41%_-2.46%]">
      <img alt="" className="block max-w-none size-full" src={v7} />
      </div>
      </div>
      <div className="absolute inset-[51%_30%_41.5%_64.17%]">
      <div className="absolute inset-[-10%_-10.72%_-10%_-10.71%]">
      <img alt="" className="block max-w-none size-full" src={v8} />
      </div>
      </div>
      <div className="absolute inset-[66%_40.42%_34%_48.75%]">
      <div className="absolute inset-[-1.48px_-11.54%]">
      <img alt="" className="block max-w-none size-full" src={v9} />
      </div>
      </div>
      <div className="absolute inset-[55.5%_40.83%_33.5%_46.67%]">
      <div className="absolute inset-[-6.82%_-5%]">
      <img alt="" className="block max-w-none size-full" src={v10} />
      </div>
      </div>
      <div className="absolute inset-[56%_45%_39%_52.08%]">
      <img alt="" className="absolute block inset-0 max-w-none size-full" src={v11} />
      </div>
      </div>
      <div className="absolute inset-[18%_20.42%_74%_72.92%]">
      <img alt="" className="absolute block inset-0 max-w-none size-full" src={v12} />
      </div>
      <div className="absolute inset-[40.5%_77.5%_54.5%_18.33%]">
      <img alt="" className="absolute block inset-0 max-w-none size-full" src={v13} />
      </div>
      <div className="absolute inset-[50.5%_21.25%_46.5%_76.25%]">
      <img alt="" className="absolute block inset-0 max-w-none size-full" src={v14} />
      </div>
      </div>  );
}
