import { Link, useNavigate } from 'react-router-dom';
import { useCelebration } from '../state/CelebrationContext';
import { OccasionIcon } from '../components/OccasionIcon';
import { avatarFor } from '../components/GroupBar';
import { inr, longDate } from '../lib/format';
import {
  IconStore, IconPlus, IconArrowRight, IconReceipt,
  IconUsers, IconCalendar, IconClock, IconBolt, IconGift,
} from '../components/icons/Icons';

/**
 * The event as an OPEN TAB — a Splitwise-style running ledger.
 *
 * After each round of orders is placed it lands here, where the host can
 * either add ANOTHER order to the same event (a fresh round, same guests) or
 * settle the whole thing up at once. The event stays open until the host
 * chooses to settle.
 *
 * Dressed in the same language as the rest of the flow: the 1152 column, the
 * dark rail carrying the money and the actions, white cards for the content
 * beside it. It used to be a single centred column of generic cards with a
 * fixed bar of three equal buttons, which read as a different product from
 * the three screens that lead into it.
 */
export default function EventSummary() {
  const nav = useNavigate();
  const {
    occasion, eventTitle, date, time, members, groupSize,
    ledger, eventTotal, startNewRound,
  } = useCelebration();

  const placed = ledger.filter((o) => o.orderId);
  const failed = ledger.filter((o) => !o.orderId);
  const rounds = Array.from(new Set(ledger.map((o) => o.round))).sort((a, b) => a - b);
  const latestRound = rounds[rounds.length - 1];

  const onAddAnother = () => {
    startNewRound();
    nav('/group');
  };

  if (ledger.length === 0) {
    return (
      <div className="mx-auto max-w-2xl px-5 py-16 text-center">
        <div className="mx-auto grid size-14 place-items-center rounded-2xl bg-ck-ocPeach text-ck-ocInkOr">
          <IconReceipt size={26} />
        </div>
        <h1 className="mt-4 text-2xl font-black tracking-tight text-ck-gcInk">No orders yet</h1>
        <p className="mx-auto mt-2 max-w-sm text-[14px] leading-relaxed text-ck-ocLabel">
          Once you place a round of orders they&rsquo;ll land here as an open tab — add more rounds,
          then settle up with everyone at the end.
        </p>
        <Link
          to="/group"
          className="mt-6 inline-flex h-12 items-center gap-2 rounded-full bg-ck-gcOrange px-7 text-[15px] font-bold text-ck-gcInk transition hover:brightness-105"
        >
          Build the group cart <IconArrowRight size={16} />
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-ck-cream pb-28 lg:pb-12">
      <div className="mx-auto max-w-[1152px] px-5 py-10 md:px-6">
        {/* ── Title block ── */}
        <header className="reveal">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-ck-cnSaveBg px-2.5 py-1 text-[11px] font-bold text-ck-cnSaveInk">
            <span className="size-1.5 animate-pulse-soft rounded-full bg-ck-cnSaveInk" /> Tab open
          </span>
          <h1 className="mt-3 flex items-center gap-2.5 text-[32px] font-extrabold leading-tight tracking-[-1.2px] text-ck-gcInk sm:text-[40px]">
            <OccasionIcon icon={occasion?.icon} size={30} className="shrink-0 text-ck-ocInkOr" />
            <span className="min-w-0 truncate">{eventTitle}</span>
          </h1>
          <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[13px] text-ck-ocLabel">
            <Meta icon={<IconCalendar size={13} />}>{longDate(date)}</Meta>
            <Meta icon={<IconClock size={13} />}>{time}</Meta>
            <Meta icon={<IconUsers size={13} />}>
              {groupSize} guest{groupSize === 1 ? '' : 's'}
            </Meta>
            <Meta icon={<IconStore size={13} />}>
              {placed.length} order{placed.length === 1 ? '' : 's'} · {rounds.length} round
              {rounds.length === 1 ? '' : 's'}
            </Meta>
          </p>
        </header>

        <div className="mt-8 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
          {/* ── Rounds ── */}
          <div className="flex min-w-0 flex-col gap-5">
            {rounds.map((r) => {
              const orders = ledger.filter((o) => o.round === r);
              const roundTotal = orders.reduce((s, o) => s + (o.orderId ? o.toPay : 0), 0);
              return (
                <section key={r}>
                  <div className="mb-2 flex items-center justify-between gap-3 px-1">
                    <h2 className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.55px] text-ck-ocLabel">
                      <span aria-hidden className="h-3.5 w-1 rounded-full bg-ck-gbBrand" />
                      Round {r}
                      {rounds.length > 1 && r === latestRound && (
                        <span className="rounded-full bg-ck-gbTint px-2 py-0.5 text-[10px] font-extrabold tracking-[0.5px] text-ck-gbTintInk">
                          Latest
                        </span>
                      )}
                    </h2>
                    <span className="shrink-0 text-[13px] font-bold tabular-nums text-ck-gcInk">
                      {inr(roundTotal)}
                    </span>
                  </div>

                  <div className="overflow-hidden rounded-[22px] bg-white shadow-[0_4px_20px_-2px_rgba(58,47,42,0.06),0_2px_6px_-1px_rgba(58,47,42,0.03)]">
                    {orders.map((o, i) => {
                      const body = (
                        <>
                          <span
                            className={`grid size-10 shrink-0 place-items-center rounded-xl ${
                              o.orderId
                                ? o.kind === 'instamart'
                                  ? 'bg-ck-cnMartBg text-ck-cnMart'
                                  : 'bg-ck-ocPeach text-ck-ocInkOr'
                                : 'bg-ck-igErr/10 text-ck-igErr'
                            }`}
                          >
                            {o.kind === 'instamart' ? <IconBolt size={18} /> : <IconStore size={18} />}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-[14.5px] font-bold text-ck-gcInk">
                              {o.restaurantName}
                            </span>
                            <span className="block truncate text-[12px] text-ck-ocLabel">
                              {o.orderId ? `Order ${o.orderId}` : o.error ?? 'Failed'}
                            </span>
                          </span>
                          {o.orderId ? (
                            <>
                              <span className="shrink-0 text-[15px] font-extrabold tabular-nums text-ck-gcInk">
                                {inr(o.toPay)}
                              </span>
                              <span className="inline-flex shrink-0 items-center gap-0.5 text-[12px] font-bold text-ck-ocInkOr">
                                Track <IconArrowRight size={13} />
                              </span>
                            </>
                          ) : (
                            <span className="shrink-0 text-[12px] font-bold text-ck-igErr">Failed</span>
                          )}
                        </>
                      );
                      const cls = `flex items-center gap-3 px-4 py-3.5 ${
                        i > 0 ? 'border-t border-ck-ocHair' : ''
                      }`;
                      return o.orderId ? (
                        <Link key={o.key} to={`/orders/${o.orderId}`} className={`${cls} transition hover:bg-ck-ocPeach/40`}>
                          {body}
                        </Link>
                      ) : (
                        <div key={o.key} className={cls}>{body}</div>
                      );
                    })}
                  </div>
                </section>
              );
            })}

            {failed.length > 0 && (
              <p className="px-1 text-[12.5px] leading-snug text-ck-ocLabel">
                {failed.length} order{failed.length === 1 ? '' : 's'} didn&rsquo;t go through and
                {failed.length === 1 ? " isn't" : " aren't"} counted in the total. Orders can&rsquo;t be
                cancelled from CaterKart — use the Swiggy app.
              </p>
            )}
          </div>

          {/* ── The tab ── */}
          <aside className="min-w-0 lg:sticky lg:top-24">
            <div className="flex flex-col gap-3 rounded-[24px] bg-ck-gcRail p-6 shadow-[0_20px_25px_-5px_rgba(0,0,0,0.1),0_8px_10px_-6px_rgba(0,0,0,0.1)]">
              <div className="flex items-start justify-between gap-3 border-b border-ck-gcRailLn pb-[13px]">
                <div className="min-w-0">
                  <h2 className="text-[20px] font-bold leading-[26px] tracking-[-0.2px] text-ck-gcInkHi">
                    Event tab
                  </h2>
                  <p className="text-[13px] leading-[18px] text-ck-gcInkLo">
                    Open · {rounds.length} round{rounds.length === 1 ? '' : 's'} so far
                  </p>
                </div>
                <div className="flex shrink-0 -space-x-2 pt-0.5">
                  {members.slice(0, 4).map((m, i) => {
                    const { bg, ink } = avatarFor(i);
                    return (
                      <span
                        key={m.id}
                        className={`grid size-8 place-items-center rounded-full text-[12px] font-extrabold ${bg} ${ink} shadow-[0_0_0_2px_#33251d]`}
                      >
                        {m.name.slice(0, 1).toUpperCase()}
                      </span>
                    );
                  })}
                  {members.length > 4 && (
                    <span className="grid size-8 place-items-center rounded-full bg-ck-gcRailIn text-[11px] font-extrabold text-ck-gcInkLo shadow-[0_0_0_2px_#33251d]">
                      +{members.length - 4}
                    </span>
                  )}
                </div>
              </div>

              <div className="flex items-end justify-between gap-3 pt-1">
                <div className="min-w-0">
                  <div className="text-[11px] font-semibold uppercase leading-[15px] tracking-[0.5px] text-ck-gcInkLo">
                    Running total
                  </div>
                  <div className="text-[12px] leading-[15px] text-ck-gcInkLo">
                    {placed.length} order{placed.length === 1 ? '' : 's'} placed
                  </div>
                </div>
                <div className="shrink-0 text-[34px] font-extrabold leading-[42px] tracking-[-0.9px] tabular-nums text-ck-gcAccent">
                  {inr(eventTotal)}
                </div>
              </div>

              <div className="mt-1 flex flex-col gap-2 border-t border-ck-gcRailLn pt-3">
                <button
                  onClick={() => nav('/settle')}
                  disabled={placed.length === 0}
                  className="grid h-[52px] w-full place-items-center rounded-full bg-ck-gcAccent text-[16px] font-bold text-white shadow-[0_8px_24px_-6px_rgba(242,112,36,0.5)] transition hover:brightness-105 active:scale-[0.99] disabled:cursor-not-allowed disabled:bg-ck-gcRailIn disabled:text-ck-gcInkLo disabled:shadow-none"
                >
                  <span className="inline-flex items-center gap-2">
                    <IconGift size={17} /> Settle up
                  </span>
                </button>
                <button
                  onClick={onAddAnother}
                  className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full border border-ck-gcRailLn text-[14px] font-bold text-ck-gcInkHi transition hover:bg-white/5"
                >
                  <IconPlus size={15} /> Add another order
                </button>
                <Link
                  to="/orders"
                  className="text-center text-[12px] font-bold text-ck-gcAccent transition hover:brightness-110"
                >
                  Track all orders
                </Link>
                <p className="pt-1 text-center text-[11px] leading-[15px] text-ck-gcInkLo">
                  The tab stays open until you settle — add as many rounds as you like.
                </p>
              </div>
            </div>
          </aside>
        </div>
      </div>

      {/* The rail is below the fold on a phone, so the two actions it owns
          stay reachable from a bar there. Desktop uses the rail only. */}
      <div className="sticky-blur fixed inset-x-0 bottom-0 z-20 border-t border-ck-ocHair lg:hidden">
        <div className="mx-auto flex max-w-[1152px] items-center gap-2.5 px-5 py-3">
          <button onClick={onAddAnother} className="btn-secondary flex-1 justify-center text-sm">
            <IconPlus size={16} /> Add order
          </button>
          <button
            onClick={() => nav('/settle')}
            disabled={placed.length === 0}
            className="btn-primary flex-1 justify-center disabled:opacity-50"
          >
            <IconGift size={16} /> Settle up
          </button>
        </div>
      </div>
    </div>
  );
}

const Meta = ({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) => (
  <span className="inline-flex items-center gap-1.5">
    <span className="text-ck-ocInkOr">{icon}</span>
    {children}
  </span>
);
