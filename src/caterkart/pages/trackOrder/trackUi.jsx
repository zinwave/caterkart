import React from "react";
import { IconCart, IconUsers, IconUtensils } from "../../../components/icons/Icons";
import { KIND_LABEL, SHORT_STEP, kindOf, progressOf, statusOf } from "./trackModel";

/**
 * The pieces every tracking screen is built from.
 *
 * Figma draws the list (505:18493 / 505:18766) and the four detail states
 * (505:19001 / 19280 / 19528 / 19750) out of one kit — the same white card,
 * the same dark gradient card, the same eyebrow, the same chips — so they live
 * here rather than being redrawn either side of the route split.
 */

/** 430px of frame minus its 16px gutters, which is where the frame caps. */
export const BOX = "mx-auto w-full max-w-[512px]";

/** The one eyebrow: 12px bold, 0.6px tracked, upper. */
export const Eyebrow = ({ children, className = "" }) => (
  <span className={`text-[12px] font-bold uppercase leading-4 tracking-[0.6px] ${className}`.trim()}>
    {children}
  </span>
);

/** A white card — every light block on these frames is this. */
export const Card = ({ children, className = "" }) => (
  <section
    className={`rounded-[24px] border border-ck-trLine bg-white p-[17px] drop-shadow-[0px_1px_1px_rgba(0,0,0,0.05)] ${className}`.trim()}
  >
    {children}
  </section>
);

/**
 * A dark card. The frame paints it as a 162° gradient from #382d27 to
 * #2b221d — flat #382d27 reads noticeably heavier at this size, so the
 * gradient is kept rather than collapsed to a single token.
 */
export const DarkCard = ({ children, className = "" }) => (
  <section
    className={`rounded-[24px] p-5 text-white shadow-[0px_4px_6px_-1px_rgba(0,0,0,0.1),0px_2px_4px_-2px_rgba(0,0,0,0.1)] ${className}`.trim()}
    style={{ backgroundImage: "linear-gradient(162deg, #382d27 0%, #2b221d 100%)" }}
  >
    {children}
  </section>
);

const CHIP_TONE = {
  live: "bg-ck-trLiveBg text-ck-trLiveInk",
  done: "bg-ck-trDoneBg text-ck-trDoneInk",
  stop: "bg-ck-trStop text-ck-trStopInk",
  mart: "bg-ck-trMartBg text-ck-trMart",
};

/** The status pill — "Packing", "Delivered ✓", "Cancelled". */
export const StatusChip = ({ tone, children }) => (
  <span className={`rounded-full px-2.5 py-1 ${CHIP_TONE[tone] || CHIP_TONE.live}`}>
    <Eyebrow className="normal-case">{children}</Eyebrow>
  </span>
);

export const KIND_ICON = { instamart: IconCart, group: IconUsers, mealbox: IconUtensils };

/** "Meal Boxes" / "Group Ordering" / "Instamart", with its glyph. */
export const KindChip = ({ kind }) => {
  const Glyph = KIND_ICON[kind] || IconUtensils;
  const mart = kind === "instamart";
  return (
    <span
      className={`flex items-center gap-1 rounded-full px-2.5 py-1 ${
        mart ? "bg-ck-trMartBg text-ck-trMart" : "bg-ck-trWell text-ck-trEyebrow"
      }`}
    >
      <Glyph size={14} />
      <Eyebrow className="normal-case">{KIND_LABEL[kind]}</Eyebrow>
    </span>
  );
};

/**
 * The segmented progress bar.
 *
 * One segment per step in this order's own timeline, so an Instamart run shows
 * five and a meal box six — the bar is a position in the real sequence rather
 * than a percentage of an imaginary one.
 */
export const ProgressBar = ({ order }) => {
  const prog = progressOf(order);
  const done = statusOf(order) === "delivered";
  return (
    <div className="flex items-start justify-center gap-1">
      {Array.from({ length: prog.total }, (_, i) => (
        <span
          key={i}
          className={`h-1.5 flex-1 rounded-full ${
            done || i < prog.done
              ? "bg-ck-trDone"
              : i === prog.done
                ? "bg-ck-trLive"
                : "bg-ck-trLine"
          }`}
        />
      ))}
    </div>
  );
};

/** Shared with the chips, so a card and the grid never say it two ways. */
export const SHORT = SHORT_STEP;

/** The dark cards' kind glyph in its 44px tile. */
export const KindTile = ({ kind, size = 18 }) => (
  <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-ck-trRailLn text-ck-trRailMu">
    {React.createElement(KIND_ICON[kind] || IconUtensils, { size })}
  </span>
);

export { kindOf };
