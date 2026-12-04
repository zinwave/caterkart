import React, { useEffect, useState } from "react";
import {
  AnniversaryMotif, BabyMotif, CakeMotif, CorporateMotif, DiyaMotif,
  FarewellMotif, FestivalMotif, FirecrackerMotif, HouseMotif, PlatterMotif,
  PoojaMotif, TeapotMotif, TreeMotif, WeddingMotif,
} from "./motifs";

// =====================================================
// Occasion ambience — decoration in the page gutters.
//
// Lives only in the empty margins either side of the 1152px content column,
// so it never sits behind anything readable and cannot push the form around.
// Four rules, in order of importance:
//
//  1. It is decoration. pointer-events-none and aria-hidden, so it is
//     invisible to the keyboard, the screen reader and to hit-testing.
//  2. motion-safe only. A page that quietly animates for minutes is exactly
//     what prefers-reduced-motion exists to stop, so the whole layer is
//     dropped under it rather than slowed down.
//  3. Wide screens only. Below ~1320px the gutters are too narrow to hold
//     anything, and on a phone there are no gutters at all.
//  4. It is CaterKart first, occasion second. Every colour below is a brand
//     token — the warm oranges, clays and peaches the rest of the page is
//     built from — so the gutters read as the same surface rather than a
//     seasonal sticker dropped on top. Christmas gets the one non-warm hue
//     in the set (ck.ocVeg, the green already used for veg marks), because
//     without any green it simply is not Christmas.
//
// Specks come from a fixed table rather than Math.random: a re-render must
// not reshuffle a fall that is already in flight.
//
// THEMES is the extension point — another occasion is a data entry here,
// not a new component. Key them by the STORED value from data/occasions.js
// ("Birthday Party"), not the chip label ("Birthday"); they differ.
// =====================================================

/** x: % across the gutter · s: px · d: seconds · t: delay s · dr: drift px · o: opacity */
const SPECKS = [
  { x: 12, s: 10, d: 15, t: 0, dr: 18, o: 0.5 },
  { x: 62, s: 6, d: 19, t: 2.4, dr: -14, o: 0.38 },
  { x: 34, s: 13, d: 13, t: 1.1, dr: 24, o: 0.55 },
  { x: 80, s: 8, d: 17, t: 3.6, dr: -20, o: 0.42 },
  { x: 48, s: 5, d: 21, t: 0.6, dr: 10, o: 0.32 },
  { x: 22, s: 11, d: 16, t: 5.2, dr: -26, o: 0.48 },
  { x: 70, s: 7, d: 18, t: 4.1, dr: 16, o: 0.4 },
  { x: 90, s: 12, d: 14, t: 6.3, dr: -12, o: 0.52 },
  { x: 4, s: 6, d: 20, t: 7.5, dr: 22, o: 0.35 },
  { x: 56, s: 9, d: 15, t: 8.2, dr: -18, o: 0.45 },
];

/*
 * `motion` picks the keyframe, `shape` the silhouette, `tints` the palette.
 * There is deliberately no background: see the note in Gutter.
 *
 * Note the colours are deliberately low-contrast against #fff8f5. Pure white
 * was the first attempt for Christmas snow and was invisible on cream; the
 * opposite failure is just as easy, and a gutter of high-contrast dots next
 * to a form is a distraction, not an atmosphere.
 */
/** Warm default: specks drifting down. */
const FALL = {
  motion: "animate-snowfall",
  shape: "rounded-full",
  tints: ["bg-ck-orange/32", "bg-ck-planAccent/42", "bg-ck-amber/30", "bg-ck-clay/60"],
};

/** Warm default, lifting — for lamps, flames and anything that glows upward. */
const RISE = {
  motion: "animate-emberrise",
  shape: "rounded-full",
  tints: ["bg-ck-orange/38", "bg-ck-amber/34", "bg-ck-butter/70", "bg-ck-planAccent/42"],
};

const THEMES = {
  Christmas: {
    // Pine settling through warm light — the green is ck.ocVeg, the veg mark.
    motion: "animate-snowfall",
    shape: "rounded-full",
    tints: ["bg-ck-ocVeg/40", "bg-ck-rust/30", "bg-ck-amber/35", "bg-ck-ocVeg/25"],
    Motif: TreeMotif,
  },
  "New Year": {
    // Embers lifting off, not snow coming down. Pure brand warmth.
    motion: "animate-emberrise",
    shape: "rounded-full",
    tints: ["bg-ck-orange/40", "bg-ck-amber/35", "bg-ck-butter/70", "bg-ck-planAccent/45"],
    Motif: FirecrackerMotif,
  },
  "Birthday Party": {
    // Confetti: the same fall, but flat chips that tumble as they go.
    motion: "animate-snowfall",
    shape: "rounded-[2px]",
    tints: ["bg-ck-orange/35", "bg-ck-planAccent/45", "bg-ck-clay/70", "bg-ck-amber/30"],
    Motif: CakeMotif,
  },
  /*
   * The remaining occasions. All warm-palette — they are told apart by the
   * motif and by whether the specks fall or lift, not by foreign colour.
   * FALL suits anything celebratory-on-the-ground; RISE suits lights and
   * flames, which read wrong falling downward.
   */
  "House Party": { ...FALL, Motif: HouseMotif },
  "Corporate Event": { ...FALL, Motif: CorporateMotif },
  "Kitty Party": { ...FALL, Motif: TeapotMotif },
  "Wedding Function": { ...FALL, Motif: WeddingMotif },
  Housewarming: { ...RISE, Motif: DiyaMotif },
  Anniversary: { ...FALL, Motif: AnniversaryMotif },
  "Baby Shower": { ...FALL, Motif: BabyMotif },
  Festival: { ...RISE, Motif: FestivalMotif },
  "Pooja / Ceremony": { ...RISE, Motif: PoojaMotif },
  Farewell: { ...FALL, Motif: FarewellMotif },
  "Get-together": { ...FALL, Motif: PlatterMotif },
};

export const hasAmbience = (occasion) => Boolean(THEMES[occasion]);

const Gutter = ({ side, theme, atFooter }) => {
  const edge = side === "left" ? "left-0" : "right-0";
  // Fixed to the viewport: the motif stands on the bottom edge of the window
  // and stays there as the page scrolls, rather than at the foot of a very
  // tall content band where it would never be seen.
  const box = `pointer-events-none fixed inset-y-0 ${edge} z-0 hidden w-[calc((100vw-1152px)/2)] motion-safe:[@media(min-width:1320px)]:block`;

  return (
    <>
      {/*
        No background on either layer — the specks and the motif sit directly
        on the page's own ground. A tinted band, however soft, drew a visible
        seam down both sides of the content and read as a separate panel
        rather than part of the page.

        Both layers still fade at the footer, so the chrome stays a plain
        full-width band.
      */}
      <div
        className={`${box} overflow-hidden transition-opacity duration-300`}
        style={{ opacity: atFooter ? 0 : 1 }}
      >
        {SPECKS.map((p, i) => (
          <span
            key={`${side}-${i}`}
            className={`absolute top-0 ${theme.shape} ${
              theme.tints[i % theme.tints.length]
            } ${theme.motion}`}
            style={{
              left: `${side === "left" ? p.x : 100 - p.x}%`,
              width: p.s,
              // Confetti chips are flatter than they are wide; specks are round.
              height: theme.shape === "rounded-full" ? p.s : Math.max(3, Math.round(p.s * 0.45)),
              opacity: p.o,
              animationDuration: `${p.d}s`,
              animationDelay: `${p.t}s`,
              // Mirror the drift so both gutters lean away from the content.
              "--drift": `${side === "left" ? p.dr : -p.dr}px`,
            }}
          />
        ))}
      </div>

      {theme.Motif && (
        <div
          className={`pointer-events-none fixed bottom-0 ${edge} z-0 hidden w-[calc((100vw-1152px)/2)] justify-center pb-8 transition-opacity duration-300 motion-safe:[@media(min-width:1320px)]:flex`}
          style={{ opacity: atFooter ? 0 : 1 }}
        >
          <div
            className="animate-pop-from-bottom"
            style={{ animationDelay: side === "right" ? "140ms" : "0ms" }}
          >
            <theme.Motif
              className={`h-auto w-[min(78vw,168px)] origin-bottom animate-sway ${
                side === "right" ? "-scale-x-100" : ""
              }`}
              style={{ animationDelay: side === "right" ? "1.2s" : "0s" }}
            />
          </div>
        </div>
      )}
    </>
  );
};

export default function OccasionAmbience({ occasion }) {
  const theme = THEMES[occasion];

  /*
   * The layers are fixed to the window, so at the foot of the page they
   * would otherwise paint over the footer — and chrome should stay a plain
   * full-width band with nothing moving or tinted in it. Watch the footer
   * instead of the scroll position: it fires
   * once per crossing rather than on every frame, and it keeps working if
   * the page length changes.
   */
  const [footerVisible, setFooterVisible] = useState(false);
  useEffect(() => {
    const footer = document.querySelector("footer");
    if (!footer || typeof IntersectionObserver === "undefined") return undefined;
    const io = new IntersectionObserver(
      ([entry]) => setFooterVisible(entry.isIntersecting),
      { rootMargin: "0px 0px -40px 0px" },
    );
    io.observe(footer);
    return () => io.disconnect();
  }, []);

  if (!theme) return null;
  return (
    // Keyed so switching occasion remounts and the pop plays again.
    <div aria-hidden="true" key={occasion}>
      <Gutter side="left" theme={theme} atFooter={footerVisible} />
      <Gutter side="right" theme={theme} atFooter={footerVisible} />
    </div>
  );
}
