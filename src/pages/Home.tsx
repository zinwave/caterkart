import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import Seo from '../components/Seo';
import { faqJsonLd, organizationJsonLd, serviceJsonLd, websiteJsonLd } from '../lib/seo';

import dish1 from '../assets/home/dish-1-biryani.jpg';
import dish2 from '../assets/home/dish-2-sliders.jpg';
import dish3 from '../assets/home/dish-3-grazing.jpg';
import dish4 from '../assets/home/dish-4-desserts.jpg';
import pillNoFee from '../assets/home/pill-no-platform-fee.svg';
import pillSynced from '../assets/home/pill-synced-delivery.svg';
import pillPayOnDelivery from '../assets/home/pill-pay-on-delivery.svg';
import iconRestaurants from '../assets/home/card-restaurants-icon.svg';
import iconCaterbox from '../assets/home/card-caterbox-icon.svg';
import iconCosts from '../assets/home/panel-what-it-costs.svg';
import iconPackaging from '../assets/home/panel-packaging.svg';
import tickLight from '../assets/home/tick-light.svg';
import tickDark from '../assets/home/tick-dark.svg';
import ctaArrow from '../assets/home/cta-arrow.svg';
import trackArrow from '../assets/home/track-arrow.svg';
import swiggyMark from '../assets/home/swiggy-mark.svg';
import whyFees from '../assets/home/why-fees.svg';
import whyTiming from '../assets/home/why-timing.svg';
import whyExtras from '../assets/home/why-extras.svg';
import whyVendors from '../assets/home/why-vendors.svg';

// =====================================================
// Landing page — built from Figma.
//
//   desktop  node 1:2    1280 wide, content max 1200
//   mobile   node 1:342  430 wide
//
// Every colour, radius, size and spacing below is the literal value from
// those two frames; the named `ck-*` colours are the same hexes, declared
// once in tailwind.config.js. Where the two frames disagree, mobile is the
// base and `md:` carries the desktop value.
//
// Two places where this is NOT a transcription of the frame, both flagged
// to the team:
//
//  1. COPY. The frame says "OUR OWN KITCHEN", "cooked by us and our
//     hand-picked vendors" and "Our own kitchen, our own vendors". CaterBox
//     is cooked by independent FSSAI-licensed partner kitchens — confirmed by
//     the owner, and now stated that way in the Terms. Repeating the frame's
//     wording here would have the landing page contradict the site's own
//     legal documents, so the three strings say "partner kitchens" instead.
//     Layout and line counts are unchanged.
//
//  2. FOOTER LINKS. The frame lists Multi-Restaurant Cart, Synced Bill
//     Splitting, Teams & Corporate, Swiggy Builders Club, News & Press and
//     Help Center. None are routes. The footer is the shared component and
//     keeps the pages that exist — see Footer.tsx.
// =====================================================

/** The hero's four circular photographs, in frame order. */
const DISHES = [
  { src: dish1, alt: 'Dum biryani served from a copper pot' },
  { src: dish2, alt: 'Gourmet sliders stacked on a board' },
  { src: dish3, alt: 'Grazing platter of cheeses, fruit and dips' },
  { src: dish4, alt: 'Layered dessert shooters in glasses' },
];

export default function Home() {
  return (
    <div className="bg-ck-creamWarm md:bg-ck-cream">
      {/*
        The only route with a real organic audience, so it carries the full
        structured-data graph. The same graph is inlined statically in
        index.html, because most AI crawlers never run this component.
      */}
      <Seo path="/" jsonLd={[organizationJsonLd(), websiteJsonLd(), serviceJsonLd(), faqJsonLd()]} />

      <Hero />

      {/*
        The cards break 80px up into the hero. In the frame that is an
        absolutely-positioned section at top:-80; here it is a negative
        margin, which does the same thing without taking the cards out of
        flow and leaving a hole for everything below them to fall into.
      */}
      <section id="order" className="relative z-10 -mt-14 md:-mt-20">
        <div className="mx-auto max-w-[1152px] px-5 md:px-6">
          <div className="flex flex-col items-stretch gap-4 md:flex-row md:gap-6">
            <RestaurantsCard />
            <CaterBoxCard />
          </div>
        </div>
      </section>

      <BuffetNotice />
      <WhyCaterKart />
      <TrackBanner />
    </div>
  );
}

/* ── Hero ─────────────────────────────────────────────── */

function Hero() {
  return (
    <section
      className={[
        'relative overflow-hidden px-5 md:px-6',
        // Frame: pt-48 pb-128. The bottom padding is what the cards overlap
        // into — changing it without changing the -mt above breaks the join.
        'pt-8 pb-[104px] md:pt-11 md:pb-32',
        'bg-gradient-to-b from-ck-orange via-ck-orange to-ck-orangeDeep',
      ].join(' ')}
    >
      {/* Ambient bursts. Decorative, and sized exactly as the frame. */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -left-20 -top-32 size-96 rounded-full bg-white/10 blur-[64px]"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -right-32 top-[calc(50%+250px)] size-[500px] -translate-y-1/2 rounded-full bg-[rgba(255,182,138,0.2)] blur-[64px]"
      />

      <div className="relative mx-auto flex max-w-[1152px] flex-col items-center">
        <span className="flex items-center gap-1 rounded-full bg-ck-espresso px-4 py-1.5 drop-shadow-[0px_1px_1px_rgba(0,0,0,0.05)]">
          <span aria-hidden="true" className="size-1.5 rounded-full bg-ck-orange" />
          <span className="text-[11px] md:text-[10px] font-extrabold uppercase leading-[16.5px] md:leading-[12px] tracking-[1.2px] text-ck-blush">
            Celebrations
          </span>
        </span>

        <h1
          className={[
            'mt-6 max-w-[896px] text-center font-extrabold text-ck-ink',
            'text-[36px] leading-[40px] tracking-[-0.95px]',
            'md:text-[64px] md:leading-[70px] md:tracking-[-1.9px]',
          ].join(' ')}
        >
          Order for any occasion
        </h1>

        <p className="mt-3.5 max-w-[600px] text-center text-[14.5px] font-bold leading-[21px] text-ck-inkSoft md:mt-5 md:text-[17px] md:leading-[26px]">
          Two ways to feed the room — the restaurants everyone already loves, or a
          menu built dish by dish and cooked to order.
        </p>

        <DishRow />
      </div>
    </section>
  );
}

/**
 * Four overlapping circles with three claim pills floating around them.
 *
 * Hidden from assistive technology: the photographs are decorative and each
 * pill repeats a line the cards state properly a few hundred pixels below.
 * A screen reader hearing "No platform fee" before reaching the card it
 * belongs to is worse than not hearing it here.
 */
function DishRow() {
  return (
    <div aria-hidden="true" className="relative mt-4 w-full max-w-[896px] pb-12 pt-4">
      <div className="flex items-center justify-center">
        {DISHES.map((d, i) => (
          <img
            key={d.src}
            src={d.src}
            alt=""
            className={[
              'shrink-0 rounded-full object-cover',
              // Mobile 84px with a real 3px border; desktop 224px where the
              // frame draws the white ring as a box-shadow spread instead, so
              // it sits outside the circle and does not eat into the photo.
              'size-[84px] border-[3px] border-white shadow-[0px_8px_20px_0px_rgba(58,50,45,0.22)]',
              'md:size-[224px] md:border-0',
              'md:shadow-[0px_0px_0px_6px_white,0px_12px_36px_0px_rgba(47,44,42,0.25)]',
              // Frame overlap: -12px mobile, -48px desktop.
              i > 0 ? '-ml-3 md:-ml-12' : '',
            ].join(' ')}
            style={{ zIndex: DISHES.length - i }}
          />
        ))}
      </div>

      {/* Desktop-only: at phone widths the circles span the viewport and
          these overhang both edges. Both claims appear on the cards below. */}
      <HeroPill className="left-0 top-2 hidden md:flex" icon={pillNoFee} w="16.5px" h="15.75px">
        No platform fee
      </HeroPill>
      <HeroPill className="right-0 top-6 hidden md:flex" icon={pillPayOnDelivery} w="16.5px" h="12px">
        Pay on delivery
      </HeroPill>
      <HeroPill className="bottom-0 left-1/2 flex -translate-x-1/2" icon={pillSynced} w="12px" h="12px">
        Synced delivery — all at once
      </HeroPill>
    </div>
  );
}

function HeroPill({
  className, icon, w, h, children,
}: { className: string; icon: string; w: string; h: string; children: ReactNode }) {
  return (
    <span
      className={`absolute z-20 items-center gap-1.5 whitespace-nowrap rounded-full bg-white px-3.5 py-2 text-[11px] md:text-[12px] font-extrabold text-ck-ink shadow-[0px_6px_18px_-4px_rgba(47,44,42,0.25)] ${className}`}
    >
      <img src={icon} alt="" style={{ width: w, height: h }} />
      {children}
    </span>
  );
}

/* ── The two option cards ─────────────────────────────── */

function RestaurantsCard() {
  return (
    <Link
      to="/create?mode=restaurants"
      className="group relative flex flex-1 flex-col justify-between overflow-hidden rounded-[24px] bg-white p-[21px] py-[23px] shadow-[0px_14px_40px_-6px_rgba(74,63,55,0.12)] md:rounded-[30px] md:p-8"
    >
      {/* Peach glow in the corner, per the frame. */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -right-16 -top-16 size-48 rounded-full bg-[rgba(251,127,26,0.08)] blur-[48px]"
      />

      <CardHeader
        tone="light"
        tag="Powered by Swiggy"
        tagIcon={swiggyMark}
        icon={iconRestaurants}
        iconW="20.09px"
        iconH="18px"
      />

      <h2 className="relative mt-[7.2px] font-extrabold text-ck-inkMobile md:text-ck-ink text-[23px] leading-[27.6px] tracking-[-0.6px] md:text-[28px] md:leading-[38px] md:tracking-[-0.7px]">
        From multiple restaurants
      </h2>
      <p className="relative mt-2 text-[14px] font-medium leading-[22.75px] text-ck-body">
        Everyone&rsquo;s favourite place, in one go. Each kitchen is fired at its own
        time so the whole table lands together.
      </p>

      <CardCta tone="light">Choose restaurants</CardCta>

      <IdealFor
        tone="light"
        items={['House party', 'Birthday', 'Team dinner', 'Friends catching up']}
      />

      <Checklist
        tone="light"
        items={[
          'One order across many restaurants',
          'Synced delivery — all at once',
          'Add-ons from Instamart — plates, cups, ice',
          'One bill at the end',
        ]}
      />

      <InfoPanel
        tone="light"
        icon={iconCosts}
        title="What it costs"
        rows={[
          ['No platform fee', 'we add nothing on top'],
          ['No delivery markup', "Swiggy's own prices, as if you ordered direct"],
          ['Pay on delivery', 'from your own Swiggy account'],
        ]}
      />
    </Link>
  );
}

function CaterBoxCard() {
  return (
    <Link
      to="/caterbox"
      className="group relative flex flex-1 flex-col justify-between overflow-hidden rounded-[24px] bg-ck-espresso p-[21px] py-[23px] shadow-[0px_14px_40px_-6px_rgba(47,44,42,0.18)] md:rounded-[30px] md:p-8"
    >
      {/* Warm brown corner glow, per the frame. */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-20 -right-20 size-64 rounded-full bg-[rgba(251,127,26,0.18)] blur-[56px]"
      />

      {/* Frame reads "OUR OWN KITCHEN". Partner kitchens cook CaterBox and
          hold the FSSAI licences — see the note at the top of this file. */}
      <CardHeader tone="dark" tag="CaterBox kitchens" icon={iconCaterbox} iconW="11.67px" iconH="8.75px" />

      <h2 className="relative mt-[7.2px] font-extrabold text-white text-[23px] leading-[27.6px] tracking-[-0.6px] md:text-[28px] md:leading-[38px] md:tracking-[-0.7px]">
        CaterBox meal boxes
      </h2>
      <p className="relative mt-2 text-[14px] font-medium leading-[22.75px] text-[rgba(254,238,229,0.7)]">
        A menu built dish by dish, cooked to order by our hand-picked partner
        kitchens, packed one box per guest.
      </p>

      <CardCta tone="dark">Build your menu</CardCta>

      <IdealFor
        tone="dark"
        items={['Office party', 'Birthday', 'Housewarming', 'Wedding function']}
      />

      <Checklist
        tone="dark"
        items={[
          'Fully customisable menu',
          'Hand-picked, FSSAI-licensed kitchens',
          'Packed one box per guest, 30–500',
          'Live counters & artists on the same order',
        ]}
      />

      <InfoPanel
        tone="dark"
        icon={iconPackaging}
        title="Pick your packaging"
        rows={[
          ['Reusable carriers', 'collected the next day'],
          ['Biodegradable', 'bagasse box, wooden cutlery'],
          ['Co-branded sleeves', 'your brand on every box'],
        ]}
      />
    </Link>
  );
}

/* ── Card pieces ──────────────────────────────────────── */
// Shared by both cards so the pair stays structurally identical and only the
// palette differs. Someone comparing them is scanning the same rows on each
// side; if the two drift apart, that comparison gets harder.

type Tone = 'light' | 'dark';

function CardHeader({
  tone, tag, tagIcon, icon, iconW, iconH,
}: { tone: Tone; tag: string; tagIcon?: string; icon: string; iconW: string; iconH: string }) {
  const light = tone === 'light';
  return (
    <div className="relative flex w-full items-center justify-between">
      <span
        className={`flex items-center gap-1.5 rounded-full px-3.5 py-1.5 ${
          light ? 'bg-ck-peachDeep' : 'bg-ck-mocha'
        }`}
      >
        {tagIcon && <img src={tagIcon} alt="" style={{ width: '16.67px', height: '15px' }} />}
        <span
          className={`text-[10px] font-extrabold uppercase leading-[12px] tracking-[1px] ${
            light ? 'text-ck-rust' : 'text-ck-blush'
          }`}
        >
          {tag}
        </span>
      </span>
      <span
        className={`grid size-12 shrink-0 place-items-center rounded-full ${
          light
            ? 'bg-ck-peachPale drop-shadow-[0px_1px_1px_rgba(0,0,0,0.05)]'
            : 'bg-[rgba(104,92,83,0.5)]'
        }`}
      >
        <img src={icon} alt="" style={{ width: iconW, height: iconH }} />
      </span>
    </div>
  );
}

function CardCta({ tone, children }: { tone: Tone; children: ReactNode }) {
  return (
    <span
      className={[
        'relative mt-5 flex w-full items-center justify-center gap-2 rounded-full bg-ck-orange px-6 py-4',
        'text-[15px] font-extrabold text-white drop-shadow-[0px_4px_7px_rgba(251,127,26,0.25)]',
        'transition-transform group-active:scale-[0.99]',
      ].join(' ')}
    >
      {children}
      <img src={ctaArrow} alt="" className="transition-transform group-hover:translate-x-0.5 w-[13.33px] h-[13.33px]" />
    </span>
  );
}

function IdealFor({ tone, items }: { tone: Tone; items: string[] }) {
  const light = tone === 'light';
  return (
    <div className="relative flex w-full flex-col items-start gap-2.5 pt-[12.6px]">
      <span
        className={`text-[10px] font-extrabold uppercase leading-[12px] tracking-[0.8px] ${
          light ? 'text-[rgba(87,66,54,0.7)]' : 'text-[rgba(254,238,229,0.6)]'
        }`}
      >
        Ideal for:
      </span>
      <div className="flex flex-wrap gap-1.5">
        {items.map((o) => (
          <span
            key={o}
            className={`rounded-full px-3 py-1 text-[12px] font-bold leading-[16px] ${
              light ? 'bg-ck-peachDeep text-ck-body' : 'bg-[rgba(104,92,83,0.5)] text-[rgba(254,238,229,0.9)]'
            }`}
          >
            {o}
          </span>
        ))}
      </div>
    </div>
  );
}

function Checklist({ tone, items }: { tone: Tone; items: string[] }) {
  const light = tone === 'light';
  return (
    <ul className="relative grid w-full grid-cols-1 gap-3.5 pt-[12.6px] sm:grid-cols-2">
      {items.map((f) => (
        <li key={f} className="flex items-start gap-2">
          <span className="mt-px grid size-5 shrink-0 place-items-center rounded-full bg-[rgba(251,127,26,0.2)]">
            <img src={light ? tickLight : tickDark} alt="" style={{ width: '11.19px', height: '8.53px' }} />
          </span>
          <span
            className={`text-[12px] font-bold leading-[16px] ${
              light ? 'text-ck-body' : 'text-[rgba(254,238,229,0.8)]'
            }`}
          >
            {f}
          </span>
        </li>
      ))}
    </ul>
  );
}

function InfoPanel({
  tone, icon, title, rows,
}: { tone: Tone; icon: string; title: string; rows: string[][] }) {
  const light = tone === 'light';
  return (
    <div
      className={`relative mt-4 flex w-full flex-col gap-2.5 rounded-[18px] p-4 ${
        light
          ? 'bg-ck-peach'
          : 'border border-[rgba(222,193,176,0.1)] bg-[rgba(104,92,83,0.4)] p-[17px] backdrop-blur-[12px]'
      }`}
    >
      <span
        className={`flex items-center gap-1.5 text-[10px] font-extrabold uppercase leading-[12px] tracking-[0.5px] ${
          light ? 'text-ck-rust' : 'text-[rgba(254,238,229,0.6)]'
        }`}
      >
        <img src={icon} alt="" style={{ width: '13.33px', height: '13.33px' }} />
        {title}
      </span>
      <dl className="flex flex-col gap-1.5">
        {rows.map(([name, note]) => (
          <div key={name} className="flex items-baseline gap-1.5 text-[12px] leading-[16px]">
            <dt className={`shrink-0 font-extrabold ${light ? 'text-ck-ink' : 'text-[rgba(254,238,229,0.9)]'}`}>
              {name}
            </dt>
            <dd className={`truncate font-medium ${light ? 'text-[rgba(87,66,54,0.75)]' : 'text-[rgba(254,238,229,0.55)]'}`}>
              — {note}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/* ── Buffet notice ────────────────────────────────────── */

function BuffetNotice() {
  return (
    <section className="mx-auto max-w-[1152px] px-5 pt-10 md:px-6 md:pt-16">
      <div className="flex flex-wrap items-center gap-3.5 rounded-[16px] border border-[rgba(222,193,176,0.3)] bg-ck-peach p-[21px] drop-shadow-[0px_1px_1px_rgba(0,0,0,0.05)]">
        <span className="rounded-full bg-ck-butter px-3.5 py-1 text-[12px] font-extrabold uppercase leading-[16px] tracking-[0.3px] text-ck-inkSoft">
          Buffet
        </span>
        <span className="text-[14px] font-medium leading-[20px] text-ck-ink">
          On-site buffet is paused — CaterBox covers the same menus, packed per guest.
        </span>
      </div>
    </section>
  );
}

/* ── Why CaterKart ────────────────────────────────────── */

/**
 * Each icon ships with the size the frame draws it at.
 *
 * The exported SVGs are not square — 18x20, 20x20, 22x22, 16x20 — and Figma
 * centres each at its natural size inside the 48px circle. Forcing them all
 * into one square box either stretches them or letterboxes them smaller than
 * the design, so the dimensions travel with the asset.
 */
const WHY = [
  {
    icon: whyFees, w: '18px', h: '20px',
    title: 'No fees, either way',
    body: '₹0 platform fee and ₹0 delivery fee on both. 5% GST shown on the bill and a proper tax invoice every time.',
  },
  {
    icon: whyTiming, w: '20px', h: '20px',
    title: 'Everything lands together',
    body: 'Restaurants are fired at staggered times so they converge; CaterBox is delivered to your hour. One doorbell either way.',
  },
  {
    icon: whyExtras, w: '22px', h: '22px',
    title: 'More than the meal',
    body: "Live counters, artists, photographers and décor attach to either order — they're ours, not the restaurant's.",
  },
  {
    icon: whyVendors, w: '16px', h: '20px',
    // Frame: "CaterBox is cooked in our own kitchen. Where we use vendors…".
    // See the copy note at the top of this file.
    title: 'People you can check',
    body: 'Every CaterBox kitchen is hand-picked, FSSAI-licensed and carries ratings you can read before you order.',
  },
];

function WhyCaterKart() {
  return (
    <section id="why" className="mx-auto max-w-[1152px] px-5 pt-16 md:px-6">
      <div className="flex flex-col gap-1">
        <span className="text-[10px] font-extrabold uppercase leading-[12px] tracking-[1.2px] text-ck-rust">
          Why CaterKart
        </span>
        <h2 className="font-extrabold text-ck-inkMobile md:text-ck-inkSoft text-[28px] leading-[33px] tracking-[-0.7px] md:leading-[42px]">
          True of whichever you pick
        </h2>
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
        {WHY.map((w, i) => (
          <article key={w.title} className="flex flex-col gap-4 rounded-[24px] bg-ck-peach p-6">
            <span className="grid size-12 shrink-0 place-items-center rounded-full bg-ck-peachDeep">
              <img src={w.icon} alt="" style={{ width: w.w, height: w.h }} />
            </span>
            <div className="flex flex-col gap-2">
              <h3 className="font-extrabold text-ck-inkMobile md:text-ck-ink text-[15.5px] leading-[20.15px] md:text-[18px] md:leading-[24px] md:tracking-[-0.18px]">
                {/* Presentational: the heading is a promise, not item n of four. */}
                <span aria-hidden="true">{i + 1}. </span>
                {w.title}
              </h3>
              <p className="text-[14px] font-medium leading-[22.75px] text-ck-body">{w.body}</p>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

/* ── Track banner ─────────────────────────────────────── */

function TrackBanner() {
  return (
    <section className="mx-auto max-w-[1152px] px-5 py-16 md:px-6">
      <div className="relative flex flex-wrap items-center justify-between gap-6 overflow-hidden rounded-[32px] bg-gradient-to-r from-ck-orange via-ck-orange to-ck-orangeLift p-7 shadow-[0px_14px_40px_-6px_rgba(251,127,26,0.3)] md:p-10">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -left-10 top-1/2 size-72 -translate-y-1/2 rounded-full bg-white/15 blur-[64px]"
        />
        <div className="relative">
          <h2 className="font-extrabold text-ck-inkSoft text-[21px] leading-[31.5px] tracking-[-0.5px] md:text-[28px] md:leading-[38px] md:tracking-[-0.7px]">
            Already placed an order?
          </h2>
          <p className="mt-0.5 text-[14px] font-medium leading-[26px] text-ck-inkSoft md:text-[16px]">
            Track it with the phone number you ordered on — no login required.
          </p>
        </div>
        {/*
          Goes to the phone-number lookup, not the account page: tracking is
          the one job here a signed-out visitor can finish, and /orders would
          bounce them to sign-in first.
        */}
        <Link
          to="/caterbox/track"
          className="group relative inline-flex items-center gap-2 rounded-full bg-ck-inkSoft px-8 py-4 text-[14px] font-extrabold text-white transition-transform active:scale-[0.99]"
        >
          Track my order
          <img src={trackArrow} alt="" className="transition-transform group-hover:translate-x-0.5 w-[13.33px] h-[13.33px]" />
        </Link>
      </div>
    </section>
  );
}
