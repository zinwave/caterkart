import React from "react";

/**
 * Loading placeholders for the CaterBox flow.
 *
 * These exist to stop the layout jumping. The menu used to show a centred
 * "Loading your menu…" block roughly 140px tall, which was then replaced by a
 * grid several hundred pixels tall — the whole page below it leapt the moment
 * the fetch landed. A skeleton that occupies the same room as the real content
 * means the arrival is a cross-fade, not a jump.
 *
 * The sweep itself is `.skeleton` from index.css, so these match the
 * Celebrations-side skeletons rather than introducing a second shimmer.
 */

/** One shimmering rectangle. `h`/`w` are Tailwind classes, not raw values. */
export const SkeletonBlock = ({ className = "" }) => (
  <span className={`skeleton block rounded-lg ${className}`.trim()} aria-hidden="true" />
);

/**
 * A stand-in for one combo card. The heights track
 * CaterBoxFoodSelector's buttons exactly — 64px on a phone since the
 * thumbnail came out, 80px from `sm` — so nothing shifts on arrival.
 */
const ComboCardSkeleton = () => (
  <div className="flex min-h-[64px] items-center gap-3 rounded-2xl border border-stone-200/80 bg-white p-[13px] sm:min-h-[80px] sm:flex-col sm:items-start sm:justify-between sm:gap-0 sm:p-[17px]">
    <div className="flex min-w-0 flex-1 flex-col gap-2 sm:w-full sm:flex-none">
      <SkeletonBlock className="h-3.5 w-3/4" />
      <SkeletonBlock className="h-3 w-1/2" />
    </div>
    <SkeletonBlock className="h-4 w-14 shrink-0 sm:mt-3" />
  </div>
);

/**
 * The menu's loading state.
 *
 * `rows` × `cols` mirrors the live grid so the block is the same height as
 * what lands; `skeleton-stagger` offsets each child's sweep so the shimmer
 * reads as one pass across the grid rather than every tile pulsing together.
 */
export const ComboGridSkeleton = ({ rows = 2, cols = 2, label = "Loading your menu…" }) => (
  <div className="flex flex-col gap-4" role="status" aria-live="polite" aria-busy="true">
    <span className="sr-only">{label}</span>
    <div className="flex items-center gap-3">
      <SkeletonBlock className="h-5 w-32 rounded-full" />
      <SkeletonBlock className="h-5 w-20 rounded-full" />
    </div>
    <div className="skeleton-stagger flex flex-col gap-4">
      {Array.from({ length: rows }).map((_, r) => (
        <div
          key={r}
          className="grid gap-4"
          style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
        >
          {Array.from({ length: cols }).map((__, c) => (
            <ComboCardSkeleton key={c} />
          ))}
        </div>
      ))}
    </div>
  </div>
);

/** A list of rows — used while an order lookup is in flight. */
export const RowListSkeleton = ({ rows = 3, label = "Loading…" }) => (
  <div className="skeleton-stagger flex flex-col gap-3" role="status" aria-live="polite" aria-busy="true">
    <span className="sr-only">{label}</span>
    {Array.from({ length: rows }).map((_, i) => (
      <div
        key={i}
        className="flex items-center gap-3 rounded-[24px] border border-[rgba(230,221,212,0.7)] bg-white p-4"
      >
        <SkeletonBlock className="size-11 shrink-0 rounded-full" />
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <SkeletonBlock className="h-3.5 w-2/5" />
          <SkeletonBlock className="h-3 w-3/5" />
        </div>
        <SkeletonBlock className="h-4 w-16 shrink-0" />
      </div>
    ))}
  </div>
);

/**
 * The spinner that goes inside a busy button.
 *
 * `currentColor` so it inherits whatever the button is — the flow has orange
 * buttons with dark ink and dark buttons with white ink, and a fixed-colour
 * spinner was wrong on one of them.
 */
export const ButtonSpinner = ({ size = 16, className = "" }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    aria-hidden="true"
    className={`animate-spin ${className}`.trim()}
  >
    <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="3" opacity="0.25" />
    <path
      d="M21 12a9 9 0 0 0-9-9"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
    />
  </svg>
);

export default ComboGridSkeleton;
