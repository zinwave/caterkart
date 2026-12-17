import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import Seo from '../components/Seo';
import { faqJsonLd, organizationJsonLd, serviceJsonLd, websiteJsonLd } from '../lib/seo';
import { BANNER_BELT, BELT_CYCLE_MS, BELT_SLICE_MS } from '../data/bannerBelt';

/** How long the headline takes to fade out, and again to fade back in. */
const WORD_FADE_MS = 320;

import hbFee from '../assets/home2/hb-fee.svg';
import hbSync from '../assets/home2/hb-sync.svg';
import hbPay from '../assets/home2/hb-pay.svg';
import pillNoFee from '../assets/home2/pill-no-fee.svg';
import pillSynced from '../assets/home2/pill-synced.svg';
import pillPayOnDelivery from '../assets/home2/pill-pay.svg';
import iconRestaurants from '../assets/home2/card-swiggy-icon.png';
import iconCaterbox from '../assets/home2/card-pot-icon.png';
import infoLight from '../assets/home2/info-light.svg';
import infoDark from '../assets/home2/info-dark.svg';
import tickLight from '../assets/home2/tick-light.svg';
import tickDark from '../assets/home2/tick-dark.svg';
import ctaArrow from '../assets/home2/cta-arrow.svg';
import trackArrow from '../assets/home2/track-arrow.svg';
// Figma 498:11448 — the phone frame's own glyphs: a white tick for the solid
// orange bullets, and the two 15px panel marks.
import mTick from '../assets/home2/m-tick.svg';
import mPanelLight from '../assets/home2/m-panel-light.svg';
import mPanelDark from '../assets/home2/m-panel-dark.svg';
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

/**
 * The desktop banner — Figma 389:1183's words, on a moving table.
 *
 * One `useState` drives the headline AND the conveyor, which is the whole
 * trick: the words cannot describe one occasion while the belt carries
 * another, because they read the same index of the same array.
 */
function DesktopBanner({ promises }: { promises: [string, string][] }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [i, setI] = useState(0);
  const [wordIn, setWordIn] = useState(true);
  const [moving, setMoving] = useState(true);

  /*
    The headline is READ OFF the conveyor, not timed alongside it.

    Each frame we ask the belt's own animation where it is, work out which
    occasion's block is passing, and name that one. A separate setInterval
    would drift — browsers throttle timers in background tabs but keep CSS
    animations on their own clock — and the words would end up describing
    the wrong items. This cannot drift, because there is only one clock.
  */
  useEffect(() => {
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (reduced?.matches) {
      setMoving(false);
      return undefined;
    }
    let raf = 0;
    const tick = () => {
      const anim = trackRef.current?.getAnimations?.()[0];
      const now = typeof anim?.currentTime === 'number' ? anim.currentTime : null;
      if (now !== null) {
        const n = BANNER_BELT.length;
        const phase = (now % BELT_CYCLE_MS) / BELT_CYCLE_MS;
        /*
          The strip slides RIGHT, so the viewport walks BACKWARDS through it:
          the block after the one on screen is the one BEFORE it in the array.
          Hence the subtraction — getting this backwards names each block
          with its neighbour's label.
        */
        const block = (n - Math.floor(phase * n)) % n;
        setI((prev) => (prev === block ? prev : block));

        // Fade the word out over the tail of its block so the swap lands
        // while nothing is on screen to see the line recentre.
        const within = ((phase * n) % 1) * BELT_SLICE_MS;
        setWordIn(within < BELT_SLICE_MS - WORD_FADE_MS);
      }
      raf = window.requestAnimationFrame(tick);
    };
    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
  }, []);

  const hasItems = BANNER_BELT.some((o) => o.items.length > 0);
  /*
    One strip holding every occasion's items in order, laid down TWICE. The
    icons never change: they simply scroll past, one event's set after
    another, and the track slides exactly half its own width so the second
    copy lands where the first began.
  */
  const strip = BANNER_BELT.flatMap((o) => o.items);
  const loop = [...strip, ...strip];

  return (
    <section className="relative isolate hidden lg:block">
      <div className="relative overflow-hidden bg-ck-hbOrange">
        <div
          className={`mx-auto flex max-w-[1152px] flex-col items-center px-6 pt-12 text-center xl:pt-14 ${
            hasItems ? 'pb-[150px] xl:pb-[162px]' : 'pb-[46px]'
          }`}
        >
          <h1 className="text-[40px] font-extrabold leading-[1.15] tracking-[-1.1px] text-[#211f1c] xl:text-[46px] xl:tracking-[-1.3px]">
            {/* One stable sentence for a screen reader, rather than a word
                changing under it every few seconds. */}
            <span className="sr-only">Order for any occasion</span>
            <span aria-hidden="true">
              Order for{' '}
              <span
                className="inline-block transition-[opacity,transform] ease-out motion-reduce:transition-none"
                style={{
                  transitionDuration: `${WORD_FADE_MS}ms`,
                  opacity: wordIn ? 1 : 0,
                  transform: wordIn ? 'translateY(0)' : 'translateY(6px)',
                }}
              >
                {BANNER_BELT[i].label}
              </span>
            </span>
          </h1>

          <p className="mt-3 max-w-[620px] text-[15px] font-medium leading-[1.55] text-[#41220f] xl:text-[16px]">
            Two ways to feed the room — restaurants everyone already loves,
            <br />
            or our own kitchen cooking to your menu.
          </p>

          {/* The same chip the phone hero uses — dark well, amber disc. */}
          <ul className="mt-6 flex flex-wrap items-center justify-center gap-3">
            {promises.map(([icon, promise]) => (
              <li
                key={promise}
                className="inline-flex items-center gap-2 rounded-full bg-[#33271f] py-1.5 pl-1.5 pr-4"
              >
                <span className="grid size-6 shrink-0 place-items-center rounded-full bg-[#ffc94f]">
                  <img src={icon} alt="" aria-hidden="true" width={14} height={14} className="size-3.5" />
                </span>
                <span className="whitespace-nowrap text-[13px] font-bold leading-4 text-[#fff8ed]">
                  {promise}
                </span>
              </li>
            ))}
          </ul>
        </div>

        {/* ── The conveyor ──
            Pinned to the bottom of the ORANGE, so the items' feet land on the
            scalloped edge below rather than floating above it. */}
        {hasItems && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-[112px] overflow-hidden xl:h-[124px]"
          >
            <div
              ref={trackRef}
              className={`absolute bottom-0 flex items-end ${moving ? 'ck-belt-track' : ''}`}
              style={{
                width: `${loop.length * 11}%`,
                animationDuration: `${BELT_CYCLE_MS}ms`,
              }}
            >
              {loop.map((src, n) => (
                <span
                  key={n}
                  className="flex h-[104px] shrink-0 items-end justify-center px-3 xl:h-[116px] xl:px-4"
                  style={{ width: `${100 / loop.length}%` }}
                >
                  <img
                    src={src}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    className="h-full w-auto max-w-none object-contain object-bottom"
                  />
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      <ScallopHem />
    </section>
  );
}

function ScallopHem() {
  // Deliberately OUTSIDE the orange: the gaps between the scallops show the
  // page's own ground, so the band ends on a scalloped edge rather than on a
  // straight line with decoration printed on it. No cream strip either — that
  // read as a white gap between the banner and its edge.
  return <div aria-hidden="true" className="ck-scallop h-[18px] w-full" />;
}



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
  panel: { label: string; items: [string, string][] };
}) {
  const dark = tone === 'dark';
  return (
    <div
      className={`relative flex flex-1 flex-col gap-2 overflow-hidden rounded-[24px] md:gap-0 md:rounded-[30px] md:p-8 ${
        dark
          ? 'bg-[#3a322d] p-[18px] drop-shadow-[0px_14px_17px_#231c1847] md:bg-ck-espresso md:shadow-[0px_14px_40px_-6px_rgba(47,44,42,0.18)] md:drop-shadow-none'
          : 'border border-[#3a322d0f] bg-white p-[19px] drop-shadow-[0px_12px_15px_#3a322d14] md:border-0 md:shadow-[0px_14px_40px_-6px_rgba(74,63,55,0.12)] md:drop-shadow-none'
      }`}
    >
      <span
        aria-hidden
        /* The frame's phone card is a flat fill; the corner glow is the
           desktop card's and would tint the icon well behind it. */
        className={`pointer-events-none absolute -right-16 -top-16 hidden size-56 rounded-full blur-[40px] md:block ${
          dark ? 'bg-[rgba(104,92,83,0.3)]' : 'bg-ck-peachPale'
        }`}
      />

      {/* Tag + icon */}
      <div className="relative flex items-center justify-between gap-3">
        <span
          className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-extrabold uppercase leading-[16px] tracking-[0.8px] md:px-3.5 md:py-1.5 md:text-[12px] md:tracking-[0.9px] ${
            dark
              ? 'bg-[#ffffff1f] text-[#ffae6b] md:bg-ck-mocha md:text-ck-blush'
              : 'bg-[#f8e8dd] text-[#9e5316] md:bg-ck-peachDeep md:text-ck-hmTagInk'
          }`}
        >
          {tag}
        </span>
        {/*
          Both wells are circles, as the frame draws them (348:27734).

          The Swiggy artwork is a square canvas whose corners are opaque WHITE,
          not transparent, so clipping it to a circle at its natural size cuts a
          chord through the orange and leaves four flat edges. The frame's own
          answer is to oversize the image inside the clip — 118.4% wide, offset
          up and left — so the orange covers the whole circle and the white
          corners fall outside it. `iconClass` carries those numbers.
        */}
        <span
          className={`relative grid size-9 shrink-0 place-items-center overflow-hidden rounded-full md:size-12 ${
            dark
              ? 'bg-[#fff0df] md:bg-[rgba(104,92,83,0.5)] md:shadow-[0px_1px_2px_0px_rgba(0,0,0,0.05)]'
              : 'bg-[#faf0e8] drop-shadow-[0px_1px_1px_rgba(0,0,0,0.05)] md:bg-ck-peachPale'
          }`}
        >
          <img src={icon} alt="" className={iconClass} />
        </span>
      </div>

      <div className="relative flex flex-col gap-2 md:gap-[11.4px] md:pb-6">
        <h2
          className={`pt-[6px] text-[20px] font-extrabold leading-[26px] tracking-[-0.5px] md:pt-[12.6px] md:text-[28px] md:leading-[38px] md:tracking-[-0.7px] ${
            dark ? 'text-white md:text-ck-blush' : 'text-[#1f1915] md:text-ck-ink'
          }`}
        >
          {title}
        </h2>

        <p
          className={`text-[13px] font-normal leading-[18.2px] md:pb-[12.6px] md:text-[14px] md:font-medium md:leading-[22.75px] ${
            dark ? 'text-[#d4cdc7] md:text-[rgba(254,238,229,0.8)]' : 'text-[#6e635c] md:text-ck-body'
          }`}
        >
          {body}
        </p>

        <Link
          to={ctaTo}
          className="flex h-[52px] w-full items-center justify-center gap-2 rounded-full bg-[#fb7f1a] px-6 text-[15px] font-bold tracking-[-0.2px] text-[#231f1c] drop-shadow-[0px_4px_7px_#e8873a59] transition hover:brightness-[1.03] active:scale-[0.995] md:h-auto md:bg-ck-orange md:py-4 md:text-[14px] md:font-extrabold md:tracking-[-0.14px] md:text-ck-hmCtaInk md:drop-shadow-[0px_4px_7px_rgba(251,127,26,0.25)]"
        >
          {cta}
          <img src={ctaArrow} alt="" className="size-[13.333px]" />
        </Link>

        <div className="flex flex-col gap-2 pt-[5px] md:gap-2.5 md:pt-[12.6px]">
          <div
            className={`text-[11px] font-extrabold uppercase leading-4 tracking-[1px] md:text-[10px] md:font-bold md:leading-3 md:tracking-[0.8px] ${
              dark ? 'text-[#d2a888] md:text-[rgba(254,238,229,0.6)]' : 'text-[#9b5d2e] md:text-ck-hmLabel'
            }`}
          >
            Ideal for:
          </div>
          <div className="flex flex-wrap gap-2">
            {chips.map((c) => (
              <span
                key={c}
                className={`inline-flex items-center rounded-full border px-3 pb-[7.39px] pt-1.5 text-[12px] font-semibold leading-4 md:border-0 md:py-1 md:font-bold md:tracking-[0.24px] ${
                  dark
                    ? 'border-[#ffffff0f] bg-[#ffffff17] text-[#ffffffeb] md:bg-[rgba(104,92,83,0.5)] md:text-ck-blush'
                    : 'border-[#3a322d0d] bg-[#f8ece3] text-[#1f1915] md:bg-ck-peachDeep md:text-ck-ink'
                }`}
              >
                {c}
              </span>
            ))}
          </div>
        </div>

        {/* Figma 498:11570 — a 20px SOLID orange disc with a white tick,
            not a tinted well; the label sits 10px off it at 13.5px. */}
        <div className="grid grid-cols-1 gap-3 pt-2 md:gap-3.5 md:pt-[12.6px] sm:grid-cols-2">
          {checks.map((c) => (
            <div key={c} className="flex items-start gap-2.5">
              <span className="grid size-5 shrink-0 place-items-center rounded-[10px] bg-[#fb7f1a] md:mt-0.5 md:rounded-full md:bg-ck-orange/20">
                <img src={mTick} alt="" className="size-3 md:hidden" />
                <img src={dark ? tickDark : tickLight} alt="" className="hidden h-[8.531px] w-[11.188px] md:block" />
              </span>
              <span
                className={`text-[13.5px] font-semibold leading-[18px] md:text-[12px] md:font-bold md:leading-4 md:tracking-[0.12px] ${
                  dark ? 'text-[#ffffffeb] md:text-ck-blush' : 'text-[#1f1915] md:text-ck-ink'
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
          className={`flex flex-col gap-3 rounded-[18px] border px-[17px] pb-[17px] pt-[27px] md:gap-2.5 md:p-4 ${
            dark
              ? 'border-[#ffffff14] bg-[#453d37] md:border-[rgba(222,193,176,0.1)] md:bg-[rgba(104,92,83,0.4)] md:backdrop-blur-[12px]'
              : 'border-[#e8873a24] bg-[#f8e8dd] md:border-0 md:bg-ck-peach'
          }`}
        >
          {/* The phone frame leads with the mark and has no rule under it;
              the desktop card keeps its label-left / mark-right header. */}
          <div
            className={`flex flex-row-reverse items-center justify-end gap-[7px] md:flex-row md:justify-between md:gap-0 md:border-b md:pb-[9px] ${
              dark ? 'md:border-[rgba(254,238,229,0.1)]' : 'md:border-[rgba(222,193,176,0.3)]'
            }`}
          >
            <span
              className={`text-[11px] font-extrabold uppercase leading-4 tracking-[0.9px] md:text-[10px] md:leading-3 md:tracking-[0.5px] ${
                dark ? 'text-[#ffae6b] md:text-ck-hmPackInk' : 'text-[#964a0b] md:text-ck-rust'
              }`}
            >
              {panel.label}
            </span>
            <img src={dark ? mPanelDark : mPanelLight} alt="" className="size-[15px] md:hidden" />
            <img src={dark ? infoDark : infoLight} alt="" className="hidden size-[13.333px] md:block" />
          </div>

          {/* The frame sets these as one continuous Regular sentence; the
              desktop card leads each with the term in bold. */}
          <ul className="flex flex-col gap-[9px] md:gap-1.5">
            {panel.items.map(([strong, rest]) => (
              <li key={strong} className="flex items-start gap-[9px] text-[12.5px] leading-[18px] md:gap-2 md:text-[12px] md:leading-4 md:tracking-[0.12px]">
                <span className={`pt-[2px] text-[15px] leading-none md:pt-0 md:text-inherit ${dark ? 'text-[#fb7f1a] md:text-ck-orange' : 'text-[#fb7f1a] md:text-ck-hmBullet'}`}>•</span>
                <span className={dark ? 'text-[#d4cdc7] md:text-[rgba(254,238,229,0.9)]' : 'text-[#6e635c] md:text-ck-hmTagInk'}>
                  <b className="font-normal md:font-bold">{strong}</b>
                  <span className="font-normal md:font-medium">{rest}</span>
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
    /*
      Two structures, one card.

      Figma 498:11702 lays these out HORIZONTALLY on a phone — a ~77x72
      illustration on the left, title and body in a 268-wide column on the
      right, the number inline in the heading, and no footer rule. Four of our
      stacked cards run to roughly 1,100px of scroll; the frame's rows are
      ~110px each.

      From sm: up it reverts to the stacked card the desktop grid uses.
    */
    <article className="relative flex h-full items-center gap-5 rounded-[19.78px] border-[0.899px] border-[#3a322d0f] bg-[#f8e8dd] px-2.5 py-[19px] sm:flex-col sm:items-start sm:gap-4 sm:rounded-[19.67px] sm:border-[0.984px] sm:border-ck-hmArtLine sm:bg-ck-peach sm:px-[19.67px] sm:py-[15.736px]">
      <span className="absolute left-[19.67px] top-[19.67px] hidden font-dm text-[11.802px] font-medium leading-[15.736px] tracking-[0.5901px] text-ck-hmArtNum sm:block">
        {n}
      </span>

      {/*
        The art is authored at 118x98. One piece of it (BenefitArtFees) is an
        absolutely-positioned composition, so forcing width on the child
        collapses it to zero — scaling the whole box instead works for the
        composition and the plain images alike.
      */}
      <div className="relative size-[78px] shrink-0 sm:flex sm:h-[102.285px] sm:w-full sm:items-start sm:justify-center sm:pb-[3.934px]">
        <div className="absolute left-1/2 top-1/2 h-[98.351px] w-[118.021px] -translate-x-1/2 -translate-y-1/2 scale-[0.66] sm:static sm:translate-x-0 sm:translate-y-0 sm:scale-100">
          {art}
        </div>
      </div>

      <div className="min-w-0 flex-1 sm:contents">
        {/*
          The frame renders these at 11.68 / 10.17px, but the whole group is a
          desktop card scaled to 0.899 — at 1:1 the authored sizes are 13 and
          11.3. Even those sit under a readable floor on a phone, so the row
          keeps the frame's geometry and rounds the type up to 14 / 12.
        */}
        <h3 className="text-[14px] font-extrabold leading-[19px] tracking-[-0.2px] text-[#1f1915] sm:pt-1 sm:text-[23.604px] sm:font-semibold sm:leading-[27.381px] sm:tracking-[-0.4918px] sm:text-ck-hmArtHead lg:text-[18px] lg:leading-[24px] xl:text-[20px] xl:leading-[27px]">
          <span className="sm:hidden">{Number(n)}. </span>
          {title}
        </h3>

        <p className="pt-1 text-[12px] leading-[16.75px] text-[#6e635c] sm:pt-[7.868px] sm:text-[13.769px] sm:leading-[19.67px] sm:text-ck-hmArtBody">
          {body}
        </p>
      </div>

      {/* Pushed to the bottom so the rules line up across cards of
          different copy lengths. The frame has no rule on mobile. */}
      <div className="mt-auto hidden w-full items-center gap-[7.868px] border-t-[0.984px] border-ck-hmArtHair pt-[7.868px] sm:flex">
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

      {/*
        ── Hero, small screens (Figma 498:14614) ──
        A compact gradient band: headline, one line of copy, then the three
        promises as dark chips. The earlier mobile frame (374:126) put a
        four-dish cluster here; 498:14614 drops it, which buys back ~140px
        above the fold. The desktop banner below takes over at lg.

        Content stays ours: "our partner kitchens", not the frame's "our own
        kitchen", and sentence case in the headline to match the desktop band.
      */}
      <section className="relative overflow-hidden bg-gradient-to-b from-[#e8873a] via-[#e37d2e] to-[#de7525] px-4 pb-7 pt-8 lg:hidden">
        <span
          aria-hidden
          className="pointer-events-none absolute -top-5 left-1/2 h-[220px] w-[340px] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(255,230,204,0.4),rgba(255,230,204,0))]"
        />

        <div className="relative flex flex-col items-center gap-1.5">
          <h1 className="text-center text-[31px] font-extrabold leading-[36px] tracking-[-1.09px] text-ck-ink">
            Order for any occasion
          </h1>
          <p className="max-w-[330px] text-center text-[13px] font-medium leading-[18.2px] text-ck-ink">
            Two ways to feed the room: the restaurants everyone already loves, or our partner
            kitchens cooking to your menu.
          </p>

          {/*
            One row, as the frame lays them out — all three chips sit in a
            single grid cell there with explicit x offsets (ml-0 / 89.92 /
            226.16), not a wrapping list.

            The frame's label size is 6.6px, which is unreadable and under any
            accessible floor. These are 9.5px and the padding is tight enough
            that the row still fits one line at 360px, which is the narrowest
            phone worth designing for.
          */}
          <ul className="mt-2.5 flex w-full items-center justify-center gap-1 whitespace-nowrap">
            {[
              [pillNoFee, 'No platform fee'],
              [pillSynced, 'Synced delivery — all at once'],
              [pillPayOnDelivery, 'Pay on delivery'],
            ].map(([icon, label]) => (
              <li
                key={label}
                className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#33271f] py-[3px] pl-[3px] pr-2"
              >
                <span className="grid size-[14px] shrink-0 place-items-center rounded-full bg-[#ffc94f]">
                  <img src={icon} alt="" className="size-2 object-contain" />
                </span>
                <span className="text-[9.5px] font-semibold leading-[12px] text-[#fff8ed]">{label}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ── 1. Hero (desktop) — Figma 389:1183, text only ── */}
      {/*
        The frame is a 3840x2160 poster whose type sits over a painted
        banner. The artwork is deliberately NOT used: the band keeps the
        frame's own #f78b34 ground and carries only its words, so nothing
        depends on a 3840px image loading and the type is never fighting a
        busy illustration behind it.

        Two columns, as the frame lays them out — the headline on the left,
        and the three promises on the right behind a hairline rule. Sizes are
        the frame's halved (it is drawn at 2x) and then stepped by breakpoint
        so the band holds together from 1024 up.
      */}
      <DesktopBanner
        promises={[
          [hbFee, 'No Platform Fee'],
          [hbSync, 'Synced Delivery — All at Once'],
          [hbPay, 'Pay on Delivery'],
        ]}
      />

      {/* The banner is its own card, so these sit below it. */}
      <section id="order" className="relative z-10 -mt-5 lg:mt-6">
        <div className="mx-auto max-w-[1152px] px-4 sm:px-5 md:px-6">
          <div className="flex flex-col items-stretch gap-3 md:flex-row md:gap-6">
            <ServiceCard
              tone="light"
              tag="Our partner kitchens"
              icon={iconCaterbox}
              iconClass="size-5 object-contain md:size-12"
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
                items: [
                  ['Reusable carriers', ' — collected the next day'],
                  ['Biodegradable', ' — bagasse box, wooden cutlery'],
                  ['Co-branded sleeves', ' — your brand on every box'],
                ],
              }}
            />
            <ServiceCard
              tone="dark"
              tag="Powered by Swiggy"
              icon={iconRestaurants}
              iconClass="absolute left-[-10.4%] top-[-6.98%] h-[114.73%] w-[118.4%] max-w-none"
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
                items: [
                  ['No platform fee', ' — we add nothing on top'],
                  ['No delivery markup', " — Swiggy's own prices, as if you ordered direct"],
                  ['Pay on delivery', ' — from your own Swiggy account'],
                ],
              }}
            />
          </div>
        </div>
      </section>

      {/* ── 3. Buffet notice ── */}
      {/* Figma 498:11688 — a 20px peach card, the pill top-aligned beside
          the sentence rather than centred with it. */}
      <section className="mx-auto mt-6 max-w-[1152px] px-4 sm:px-5 md:mt-14 md:px-6">
        <div className="flex flex-wrap items-start gap-3 rounded-[20px] border border-[#e8873a2e] bg-[#f8e8dd] p-[17px] drop-shadow-[0px_1px_1px_rgba(0,0,0,0.05)] md:items-center md:gap-3.5 md:rounded-2xl md:border-[rgba(222,193,176,0.3)] md:bg-ck-peach md:p-[21px]">
          <span className="mt-px inline-flex items-center rounded-full bg-[#ffe485] px-[9px] py-1 text-[10.5px] font-extrabold uppercase leading-4 tracking-[1px] text-[#614002] md:mt-0 md:bg-ck-butter md:px-3.5 md:text-[12px] md:tracking-[0.3px] md:text-ck-inkSoft">
            Buffet
          </span>
          <span className="text-[13.5px] font-medium leading-[19.58px] text-[#1f1915] md:text-[14px] md:leading-5 md:text-ck-ink">
            On-site buffet is paused — CaterBox covers the same menus, packed per guest.
          </span>
        </div>
      </section>

      {/* ── 4. Why CaterKart ── */}
      <section className="mx-auto mt-6 max-w-[1152px] px-4 sm:px-5 md:mt-14 md:px-6">
        <div className="flex flex-col gap-[3px] pb-1 md:gap-1 md:pb-0">
          <span className="text-[11.5px] font-extrabold uppercase leading-4 tracking-[1.2px] text-[#b4560e] md:text-[14px] md:leading-3 md:text-ck-rust">
            Why CaterKart?
          </span>
          <h2 className="text-[26px] font-extrabold leading-[32px] tracking-[-0.6px] text-[#1f1915] md:text-[28px] md:leading-[42px] md:tracking-[-0.7px] md:text-ck-inkSoft">
            True of whichever you pick
          </h2>
        </div>

        <div className="mt-3 grid grid-cols-1 gap-2.5 sm:mt-6 sm:grid-cols-2 sm:gap-[19.67px] lg:grid-cols-4">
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
      <section className="mx-auto mb-6 mt-6 max-w-[1152px] px-4 sm:mb-16 sm:px-5 md:mt-12 md:px-6">
        <div className="relative flex flex-col items-start justify-between gap-1.5 overflow-hidden rounded-[24px] bg-[linear-gradient(134.9deg,#e8873a_0%,#df7828_100%)] px-5 py-[22px] shadow-[0px_10px_28px_0px_#e8873a47] md:gap-6 md:rounded-[32px] md:bg-gradient-to-r md:from-ck-orange md:via-ck-orange md:to-ck-orangeLift md:p-10 md:shadow-[0px_14px_40px_-6px_rgba(251,127,26,0.3)] md:flex-row md:items-center">
          <span
            aria-hidden
            className="pointer-events-none absolute -top-10 right-0 size-64 rounded-full bg-white/10 blur-[40px]"
          />
          <div className="relative w-full md:w-auto">
            <h2 className="text-[21px] font-extrabold leading-[27px] tracking-[-0.5px] text-white md:text-[28px] md:leading-[38px] md:tracking-[-0.7px] md:text-ck-inkSoft">
              Already placed an order?
            </h2>
            <p className="mt-1.5 pb-3 text-[13.5px] font-normal leading-[19.44px] text-[#fffffff2] md:mt-2 md:pb-0 md:text-[16px] md:font-medium md:leading-[26px] md:text-ck-inkSoft">
              Track it with the phone number you ordered on — no login required.
            </p>
          </div>
          {/* Full width under the copy on a phone; a side-by-side pill from md. */}
          <Link
            to="/caterbox/track"
            className="relative flex h-[52px] w-full shrink-0 items-center justify-center gap-2 rounded-full bg-[#3a322d] text-[15px] font-bold tracking-[-0.2px] text-white drop-shadow-[0px_4px_7px_#00000038] transition hover:brightness-110 active:scale-[0.99] md:inline-flex md:h-auto md:w-auto md:bg-ck-inkSoft md:px-8 md:py-4 md:text-[17px] md:tracking-[-0.14px] md:drop-shadow-none"
          >
            Track my order
            <img src={trackArrow} alt="" className="size-[13.333px]" />
          </Link>
        </div>
      </section>
    </div>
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

