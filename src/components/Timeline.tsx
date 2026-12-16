import type { Restaurant } from '../lib/mcp/types';

type Props = {
  restaurants: Restaurant[];
  hasInstamart: boolean;
  /**
   * The instant the orders would be placed, as epoch ms — supplied by the page
   * so the hero clock and this chart cannot disagree. Swiggy has no scheduled
   * delivery, so arrivals are measured from placement, never from the event's
   * start time.
   */
  baselineMs: number;
  /**
   * With sync ON the slowest kitchen is ordered first and the quicker ones
   * are held back, so everything lands together. With it OFF every kitchen
   * is dispatched the moment it is ready and the food arrives in waves —
   * a different plan, not a hidden panel, so the timeline shows both.
   */
  synced?: boolean;
};

/**
 * The staggered placement plan (Figma 192:11258 synced / 192:11715 independent).
 *
 * Swiggy has no scheduled delivery, so "synced arrival" is really "staggered
 * placement": the slowest kitchen is ordered first, and quicker ones are held
 * back by the ETA difference so everything lands together.
 *
 * Both states share one horizontal time axis, which is the whole point of the
 * chart — the lanes are only comparable because they are drawn against the same
 * clock. What changes is where the eye is meant to land: synced puts a single
 * dashed guideline at the shared arrival, independent drops a flag on each lane
 * at its own, plus an ordinal so the waves can be read in order.
 */
export default function Timeline({ restaurants, hasInstamart, baselineMs, synced = true }: Props) {
  if (restaurants.length === 0) {
    return (
      <div className="rounded-[18px] bg-ck-planWell px-4 py-3.5 text-[13px] text-ck-body">
        Add some dishes to see the delivery timeline.
      </div>
    );
  }

  const slowest = Math.max(...restaurants.map((r) => r.etaMin));
  const arriveByMinutes = slowest;

  const lanes = restaurants
    .map((r) => {
      // Synced: hold the quick ones back by the ETA gap so all land at
      // `slowest`. Unsynced: nothing is held, so each lands on its own ETA.
      const placeAt = synced ? slowest - r.etaMin : 0;
      return { r, placeAt, arriveAt: placeAt + r.etaMin };
    })
    .sort((a, b) => a.arriveAt - b.arriveAt);

  /** "1st to arrive" … "Last to arrive" — only meaningful when they differ. */
  const ordinal = (i: number, n: number) =>
    i === n - 1 ? 'Last to arrive' : `${i + 1}${['st', 'nd', 'rd'][i] ?? 'th'} to arrive`;

  const instamartArriveAt = Math.max(arriveByMinutes - 15, 8);

  // Scale the bars to the actual window, not a magic 50 minutes.
  const span = Math.max(arriveByMinutes, 1);

  function fmt(min: number) {
    return new Date(baselineMs + min * 60_000).toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
  }

  /*
   * Axis ticks: the two ends, plus the moments something actually happens.
   * Deduped and sorted, because on a short window the Instamart drop and a
   * quarter-hour mark can collide and the axis would print the same label
   * twice. Four to five ticks is what the frame shows and what stays legible.
   */
  const tickMinutes = Array.from(
    new Set<number>([
      0,
      ...(hasInstamart ? [instamartArriveAt] : []),
      ...lanes.map((l) => l.arriveAt),
      ...(span > 20 ? [Math.round(span / 2)] : []),
      span,
    ]),
  )
    .filter((t) => t >= 0 && t <= span)
    // In synced mode the guideline's flag already prints the final time, right
    // where this tick would sit — two labels for one moment, overlapping.
    .filter((t) => !(synced && t === span))
    .sort((a, b) => a - b);

  return (
    <div className="flex flex-col gap-4">
      {/* ── Heading ── */}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <span className="relative inline-flex size-2.5 shrink-0" aria-hidden="true">
          <span className="absolute inline-flex size-full rounded-full bg-ck-cnLive/60 animate-pulse-ring" />
          <span className="relative inline-flex size-2.5 rounded-full bg-ck-cnLive" />
        </span>
        <h3 className="text-base font-bold leading-6 text-ck-gbInk">
          {synced ? 'Synced delivery timeline' : 'Delivery timelines'}
        </h3>
        <span
          className={`inline-flex shrink-0 items-center rounded-full px-2.5 py-0.5 text-[12px] font-semibold leading-4 ${
            synced ? 'bg-ck-cnTint text-ck-cnRust' : 'bg-ck-cnTrack text-ck-body'
          }`}
        >
          {synced ? 'Auto-coordinated' : 'Independent'}
        </span>
      </div>

      <p className="text-[14px] leading-5 text-ck-body">
        {synced
          ? 'Slowest kitchen goes first; quicker ones are held back so everything lands together.'
          : `Each kitchen dispatches as soon as it's ready: ${lanes.length} separate arrival${
              lanes.length === 1 ? '' : 's'
            }.`}
      </p>

      {/* ── Shared time axis + swimlanes ──
          Synced mode parks a dashed guideline and its flag at the shared
          arrival, which is the right-hand end of every bar. The chart reserves
          a gutter so the flag has somewhere to sit — without it, it covered the
          last lane's arrival time and the final axis tick — but the LINE still
          has to land on the bars, so it is pinned to the inner edge, not the
          padded one. */}
      {/*
        On a phone the shared arrival is stated ABOVE the track. The rotated
        flag below needs ~96px of gutter and only ever had 80, so it clipped
        against the card edge at every width — and at 430 the gutter would
        have eaten a quarter of the chart.
      */}
      {synced && (
        <div className="flex items-center gap-2 sm:hidden">
          <span className="inline-flex items-center gap-1.5 rounded-md bg-ck-cnRust px-2 py-1 text-[10px] font-bold uppercase leading-[1.25] tracking-[0.04em] text-white">
            Everything ready by
            <span className="text-[12px] tabular-nums">{fmt(arriveByMinutes)}</span>
          </span>
        </div>
      )}

      <div className="relative pt-2">
        <div className={synced ? 'sm:pr-28' : ''}>
        {/*
          Ticks are positioned, not spaced: a flexbox row would spread them
          evenly and quietly lie about when things land. `translateX(-50%)`
          centres each on its moment, and the two ends are nudged back inside
          so neither label is clipped by the card.
        */}
        <div className="relative mb-2 h-4" aria-hidden="true">
          {tickMinutes.map((t) => {
            const pct = (t / span) * 100;
            return (
              <span
                key={t}
                className="absolute top-0 text-[11px] font-medium leading-4 text-ck-dlgHint tabular-nums"
                style={{
                  left: `${pct}%`,
                  transform: `translateX(${pct <= 2 ? '0' : pct >= 98 ? '-100%' : '-50%'})`,
                }}
              >
                {fmt(t)}
              </span>
            );
          })}
        </div>

        <div className="flex flex-col gap-4">
          {hasInstamart && (
            <Lane
              badge="Instamart"
              badgeClass="bg-ck-cnMartBg text-ck-cnMart"
              trackClass="bg-ck-cnMartBg"
              fillClass="bg-ck-cnMart"
              label="Drinks · ice · plates · sides"
              arriveLabel={fmt(instamartArriveAt)}
              pct={(instamartArriveAt / span) * 100}
              note={
                synced
                  ? 'Arrives ~15 min early — set the table before the food shows up'
                  : 'Arrives first. Drinks, ice and plates land before the food.'
              }
              rank={synced ? undefined : '1st to arrive'}
              showFlag={!synced}
            />
          )}

          {lanes.map(({ r, placeAt, arriveAt }, i) => (
            <Lane
              key={r.id}
              badge={r.name}
              badgeClass="bg-ck-cnTint text-ck-cnRust"
              trackClass="bg-ck-cnTrack"
              fillClass="bg-ck-planOrange"
              label={r.cuisines.join(' · ')}
              arriveLabel={fmt(arriveAt)}
              pct={(arriveAt / span) * 100}
              // With Instamart on the board it has already taken "1st to
              // arrive", so the kitchens start counting from second.
              rank={
                synced || lanes.length < 2
                  ? undefined
                  : ordinal(i + (hasInstamart ? 1 : 0), lanes.length + (hasInstamart ? 1 : 0))
              }
              showFlag={!synced}
              note={
                synced
                  ? placeAt === 0
                    ? 'Placed first — slowest kitchen'
                    : `Held back ${placeAt} min so it arrives with the rest`
                  : i === lanes.length - 1
                    ? 'Slowest kitchen, so it arrives last.'
                    : "No hold-back. Dispatched the moment it's ready."
              }
            />
          ))}
        </div>

        </div>

        {/*
          The payoff of the synced plan, drawn where it happens: one dashed
          line at the shared arrival with the time on it. Independent mode has
          no such moment, so it gets per-lane flags instead and this is absent
          rather than pointing at an arrival only one order makes.
        */}
        {synced && (
          <div
            className="pointer-events-none absolute inset-y-0 right-28 hidden flex-col items-start sm:flex"
            aria-hidden="true"
          >
            <div className="h-full border-r-2 border-dashed border-ck-cnRust/40" />
            <span className="absolute -top-1 left-1 rounded-md bg-ck-cnRust px-2 py-1 text-[10px] font-bold uppercase leading-[1.25] tracking-[0.04em] text-white shadow-sm">
              Everything
              <br />
              ready by
              <br />
              <span className="text-[12px] tabular-nums">{fmt(arriveByMinutes)}</span>
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

function Lane({
  badge,
  badgeClass,
  trackClass,
  fillClass,
  label,
  arriveLabel,
  pct,
  note,
  rank,
  showFlag,
}: {
  badge: string;
  badgeClass: string;
  trackClass: string;
  fillClass: string;
  label: string;
  arriveLabel: string;
  pct: number;
  note: string;
  /** "1st to arrive" etc. — only shown when arrivals are staggered. */
  rank?: string;
  /** Independent mode marks each lane's own arrival on the bar. */
  showFlag?: boolean;
}) {
  const clamped = Math.max(0, Math.min(100, Number.isFinite(pct) ? pct : 0));

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center gap-2 text-[12px]">
        <span
          className={`inline-flex max-w-[45%] shrink-0 items-center truncate rounded-2xl px-2 py-0.5 font-bold leading-4 ${badgeClass}`}
        >
          {badge}
        </span>
        <span className="min-w-0 flex-1 truncate text-ck-dlgHint">{label}</span>
        {rank && (
          <span className="shrink-0 rounded-full bg-ck-planWell px-2 py-0.5 text-[11px] font-semibold leading-4 text-ck-body">
            {rank}
          </span>
        )}
        <span className="shrink-0 font-semibold tabular-nums text-ck-body">{arriveLabel}</span>
      </div>

      {/*
        The flag is anchored to the END of the fill, so it reads as "this lane
        lands here" rather than floating over the track. It is clamped at both
        ends: at 100% an un-clamped chip hangs off the card, and at 0% it would
        start outside it.
      */}
      <div className="relative">
        <div className={`h-2.5 w-full overflow-hidden rounded-full ${trackClass}`}>
          <div
            className={`h-full rounded-full transition-all duration-700 ease-out ${fillClass}`}
            style={{ width: `${clamped}%` }}
          />
        </div>
        {showFlag && (
          <span
            className="absolute -top-0.5 whitespace-nowrap rounded-md bg-ck-planOrange px-1.5 py-0.5 text-[10px] font-bold leading-[14px] text-white shadow-sm"
            style={{
              left: `clamp(0px, calc(${clamped}% - 34px), calc(100% - 68px))`,
            }}
          >
            Arrives {arriveLabel}
          </span>
        )}
      </div>

      <p className="text-[11px] leading-4 text-ck-dlgHint">{note}</p>
    </div>
  );
}
