import { Link } from 'react-router-dom';
import type { Member } from '../data/mock';
import { MemberAvatar, MemberStack } from './MemberAvatar';
import { IconArrowRight, IconCart, IconCheck } from './icons/Icons';

// =====================================================
// The group-and-cart rail — Figma 7:3170.
//
// The frame folds three separate blocks of the old page into one sticky dark
// card: the group ribbon, the "picking for" selector and the fixed bottom
// cart bar. Worth doing beyond tidiness — those three answer one question
// between them ("who am I ordering for, and what is in the cart so far"), and
// the bottom bar in particular covered content on short screens while the
// answer it gave was needed while scrolling the restaurant list.
//
// It renders what it is given; the page owns every piece of state.
// =====================================================

type Props = {
  members: Member[];
  readyCount: number;
  pickingCount: number;
  invitedCount: number;
  /** Whose tab the next dish lands on. */
  pickingId: string;
  onPick: (id: string) => void;
  totalItems: number;
  restaurantCount: number;
  foodTotal: number;
  /** The forward step — label and destination differ with the Instamart flag. */
  ctaTo: string;
  ctaLabel: string;
  ctaDisabled: boolean;
};

const Dot = ({ className }: { className: string }) => (
  <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${className}`} />
);

export default function GroupRail({
  members, readyCount, pickingCount, invitedCount,
  pickingId, onPick,
  totalItems, restaurantCount, foodTotal,
  ctaTo, ctaLabel, ctaDisabled,
}: Props) {
  return (
    <div className="rounded-3xl bg-ck-gcInk p-6 text-white">
      {/* ── Who is in it ── */}
      <div className="flex items-center gap-3">
        <MemberStack ms={members} size={32} ringClass="ring-ck-gcInk" />
        <div className="min-w-0">
          <div className="text-[15px] font-bold leading-5">
            {members.length} in this celebration
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-semibold">
            <span className="inline-flex items-center gap-1 text-swiggy-green">
              <Dot className="bg-swiggy-green" /> {readyCount} ready
            </span>
            {pickingCount > 0 && (
              <span className="inline-flex items-center gap-1 text-amber-400">
                <Dot className="bg-amber-400" /> {pickingCount} picking
              </span>
            )}
            {invitedCount > 0 && (
              <span className="inline-flex items-center gap-1 text-ck-ocOnDarkMu">
                <Dot className="bg-ck-ocOnDarkMu" /> {invitedCount} not opened
              </span>
            )}
          </div>
        </div>
      </div>

      <hr className="my-5 border-0 border-t border-white/10" />

      {/* ── Who the next dish is for ── */}
      <div className="text-[12px] font-bold uppercase tracking-[0.06em] text-ck-ocOnDarkMu">
        Picking for
      </div>
      <div className="mt-3 flex flex-col gap-2">
        {members.map((m) => {
          const selected = m.id === pickingId;
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => onPick(m.id)}
              aria-pressed={selected}
              className={`flex h-14 items-center gap-3 rounded-2xl px-3 text-left transition ${
                selected
                  ? 'bg-ck-gcRaised ring-2 ring-ck-gcOrange'
                  : 'bg-ck-gcRaised/60 hover:bg-ck-gcRaised'
              }`}
            >
              <MemberAvatar m={m} size={32} />
              <span className="min-w-0 flex-1 truncate text-[15px] font-semibold">{m.name}</span>
              {m.isHost && (
                <span className="shrink-0 rounded-md bg-ck-gcRaised px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.06em] text-ck-ocOnDarkMu ring-1 ring-white/10">
                  Host
                </span>
              )}
              {selected ? (
                <span
                  className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-ck-gcOrange text-ck-gcInk"
                  aria-hidden="true"
                >
                  <IconCheck size={14} />
                </span>
              ) : (
                <span
                  className="h-6 w-6 shrink-0 rounded-full ring-1 ring-inset ring-white/20"
                  aria-hidden="true"
                />
              )}
            </button>
          );
        })}
      </div>

      <hr className="my-5 border-0 border-t border-white/10" />

      {/* ── What is in the cart ── */}
      <div className="inline-flex items-center gap-2 text-[13px] text-ck-ocOnDarkMu">
        <IconCart size={15} />
        {totalItems} item{totalItems === 1 ? '' : 's'} · {restaurantCount} restaurant
        {restaurantCount === 1 ? '' : 's'}
      </div>
      <div className="mt-2 flex items-baseline justify-between gap-3">
        <span className="text-[15px] text-white">Total</span>
        <span className="text-[32px] font-extrabold leading-9 tracking-[-0.8px] text-ck-gcOrange tabular-nums">
          ₹{foodTotal}
        </span>
      </div>

      <div className="mt-5 flex flex-col gap-1">
        <Link
          to={ctaTo}
          aria-disabled={ctaDisabled}
          // Label on a brand-orange fill is deep brown, never white — the
          // frame calls this out explicitly, and white fails contrast on it.
          className={`inline-flex h-14 items-center justify-center gap-2 rounded-full bg-ck-gcOrange text-[16px] font-bold text-ck-gcInk transition hover:brightness-105 ${
            ctaDisabled ? 'pointer-events-none opacity-40 saturate-50' : ''
          }`}
          onClick={(e) => { if (ctaDisabled) e.preventDefault(); }}
        >
          {ctaLabel} <IconArrowRight size={16} />
        </Link>
        <Link
          to="/create"
          className="inline-flex h-12 items-center justify-center rounded-full text-[14px] font-semibold text-ck-ocOnDarkMu transition hover:text-white hover:underline"
        >
          ← Guests
        </Link>
      </div>
    </div>
  );
}
