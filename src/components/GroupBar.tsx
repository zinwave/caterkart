import { useEffect, useId, useRef, useState } from 'react';
import type { Member } from '../data/mock';

// =====================================================
// The sticky group bar — Figma 261:23793.
//
// Answers two questions that stay live while the restaurant list scrolls:
// who is in this celebration and whose tab the next dish lands on. Those
// used to be separate blocks; folding them into one bar is what lets it be
// sticky without taking a third of the viewport.
//
// The picker is a real listbox, not a styled div. It is the only control on
// the page whose value changes what every subsequent click does, so getting
// to it by keyboard, and knowing what is selected without seeing the tick,
// matter more here than anywhere else on the screen.
// =====================================================

/** Assignment order from the frame. The host always takes the first. */
const AVATAR = [
  { bg: 'bg-ck-gbA1', ink: 'text-ck-gbAInk' },
  { bg: 'bg-ck-gbA2', ink: 'text-ck-gbAInk' },
  { bg: 'bg-ck-gbA3', ink: 'text-ck-gbAInk' },
  { bg: 'bg-ck-gbA4', ink: 'text-white' },
  { bg: 'bg-ck-gbA5', ink: 'text-white' },
  { bg: 'bg-ck-gbA6', ink: 'text-white' },
];
export const avatarFor = (i: number) => AVATAR[i % AVATAR.length];

const initial = (name: string) => name.trim().slice(0, 1).toUpperCase() || '?';
/** The host's chip shows two letters in the frame ("SU"); guests show one. */
const chipLabel = (m: Member) =>
  m.isHost ? m.name.trim().slice(0, 2).toUpperCase() : initial(m.name);

function Avatar({ m, i, size = 40 }: { m: Member; i: number; size?: number }) {
  const { bg, ink } = avatarFor(i);
  return (
    <span
      aria-hidden
      style={{ width: size, height: size }}
      className={`grid shrink-0 place-items-center rounded-full ${bg} ${ink} font-extrabold tracking-[-0.35px] shadow-[0_0_0_2px_white,0_1px_2px_rgba(0,0,0,0.05)]`}
    >
      <span style={{ fontSize: size <= 32 ? 12 : 14 }}>{chipLabel(m)}</span>
    </span>
  );
}

const HostPill = ({ tone }: { tone: 'trigger' | 'row' }) => (
  <span
    className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase leading-[15px] tracking-[0.5px] text-ck-gbTintInk ${
      tone === 'trigger' ? 'bg-ck-gbTint' : 'bg-ck-gbTintLn'
    }`}
  >
    Host
  </span>
);

export default function GroupBar({
  members, pickingId, onPick, readyCount, notOpenedCount, onInvite,
}: {
  members: Member[];
  pickingId: string;
  onPick: (id: string) => void;
  readyCount: number;
  notOpenedCount: number;
  onInvite?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listId = useId();

  const picking = members.find((m) => m.id === pickingId) ?? members[0];
  const pickingIndex = Math.max(0, members.findIndex((m) => m.id === picking?.id));

  /*
   * Close on Escape and on a click outside. Escape returns focus to the
   * trigger: without that, dismissing the popover drops the caret at the top
   * of the document and the keyboard user has to tab back through the page.
   */
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { setOpen(false); triggerRef.current?.focus(); }
    };
    const onDown = (e: MouseEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onDown);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onDown);
    };
  }, [open]);

  if (!picking) return null;

  return (
    <div className="flex flex-col gap-4 rounded-[24px] bg-white px-5 py-4 shadow-[0_4px_20px_-2px_rgba(58,47,42,0.06),0_2px_6px_-1px_rgba(58,47,42,0.03)] md:h-20 md:flex-row md:items-center md:justify-between md:px-6 md:py-0">
      {/* ── Who is here ── */}
      <div className="flex min-w-0 items-center gap-4">
        <div className="flex shrink-0 items-center">
          {members.slice(0, 4).map((m, i) => (
            <span key={m.id} className={i > 0 ? '-ml-2.5' : ''}>
              <Avatar m={m} i={i} />
            </span>
          ))}
          {members.length > 4 && (
            <span className="-ml-2.5 grid size-10 shrink-0 place-items-center rounded-full bg-ck-gbTint text-[13px] font-extrabold text-ck-gbTintInk shadow-[0_0_0_2px_white]">
              +{members.length - 4}
            </span>
          )}
        </div>

        <div className="min-w-0">
          <div className="truncate text-[16px] font-bold leading-5 tracking-[-0.08px] text-ck-gbInk">
            {members.length} in this celebration
          </div>
          <div className="flex items-center gap-2 pt-0.5">
            <span className="flex items-center gap-1.5">
              <span aria-hidden className="size-2 rounded-full bg-ck-gbReady" />
              <span className="text-[13px] font-semibold leading-[18px] text-ck-gbReady">
                {readyCount} ready
              </span>
            </span>
            {notOpenedCount > 0 && (
              <>
                <span aria-hidden className="size-1 rounded-full bg-ck-gbSep" />
                <span className="flex items-center gap-1.5">
                  <span aria-hidden className="size-2 rounded-full bg-ck-gbIdle" />
                  <span className="text-[13px] leading-[18px] text-ck-gbMute">
                    {notOpenedCount} not opened
                  </span>
                </span>
              </>
            )}
          </div>
        </div>
      </div>

      {/* ── Whose tab the next dish lands on ── */}
      <div className="flex shrink-0 items-center gap-4" ref={wrapRef}>
        <span className="hidden items-center gap-1.5 lg:flex">
          <span aria-hidden className="h-3.5 w-1 rounded-full bg-ck-gbBrand" />
          <span className="text-[11px] font-bold uppercase leading-[14px] tracking-[0.44px] text-ck-gbMute">
            Select for whom?
          </span>
        </span>

        <div className="relative">
          <button
            ref={triggerRef}
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-haspopup="listbox"
            aria-expanded={open}
            aria-controls={open ? listId : undefined}
            className="flex h-14 w-full items-center justify-between gap-3 rounded-xl border-2 border-ck-gbBrand bg-white px-4 drop-shadow-[0px_1px_1px_rgba(0,0,0,0.05)] transition active:scale-[0.99] md:w-[320px]"
          >
            <span className="flex min-w-0 items-center gap-2.5">
              <Avatar m={picking} i={pickingIndex} size={32} />
              <span className="truncate text-[16px] font-bold tracking-[-0.08px] text-ck-gbInk">
                {picking.name}
              </span>
              {picking.isHost && <HostPill tone="trigger" />}
            </span>
            <svg
              aria-hidden
              width="10" height="7" viewBox="0 0 12 8" fill="none" stroke="currentColor"
              strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"
              className={`shrink-0 text-ck-gbInk transition-transform ${open ? 'rotate-180' : ''}`}
            >
              <path d="m1 1.5 5 5 5-5" />
            </svg>
          </button>

          {open && (
            <div className="absolute right-0 top-[64px] z-30 w-[320px] rounded-[24px] border border-[rgba(222,193,176,0.4)] bg-white p-[9px] shadow-[0_20px_48px_-8px_rgba(58,47,42,0.16),0_8px_16px_-4px_rgba(58,47,42,0.08)]">
              <ul
                id={listId}
                role="listbox"
                aria-label="Order on behalf of"
                className="flex max-h-[380px] flex-col gap-1 overflow-y-auto pr-0.5"
              >
                {members.map((m, i) => {
                  const on = m.id === picking.id;
                  return (
                    <li key={m.id} role="option" aria-selected={on}>
                      <button
                        type="button"
                        onClick={() => { onPick(m.id); setOpen(false); triggerRef.current?.focus(); }}
                        className={`flex h-14 w-full items-center justify-between rounded-xl pr-3 text-left transition ${
                          on
                            ? 'border-l-[3px] border-ck-gbBrand bg-ck-gbTint pl-[15px]'
                            : 'pl-3 hover:bg-ck-gbTint/50'
                        }`}
                      >
                        <span className="flex min-w-0 items-center gap-2.5">
                          <Avatar m={m} i={i} size={32} />
                          <span
                            className={`truncate text-[16px] tracking-[-0.08px] text-ck-gbInk ${
                              on ? 'font-bold' : 'font-semibold'
                            }`}
                          >
                            {m.name}
                          </span>
                          {m.isHost && <HostPill tone="row" />}
                        </span>
                        {on && (
                          <svg aria-hidden width="15" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 text-ck-gbBrand">
                            <path d="m5 13 4 4L19 7" />
                          </svg>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>

              <div className="flex items-center justify-between border-t border-ck-gbPopLn px-3 pb-1 pt-[9px]">
                <span className="text-[11px] leading-[16.5px] text-ck-gbMute">
                  {members.length} guest{members.length === 1 ? '' : 's'} participating
                </span>
                {onInvite && (
                  <button
                    type="button"
                    onClick={() => { setOpen(false); onInvite(); }}
                    className="text-[11px] font-bold leading-[16.5px] text-ck-gbBrand transition hover:brightness-110"
                  >
                    + Invite link
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
