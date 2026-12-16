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
      className={`grid shrink-0 place-items-center rounded-full ${bg} ${ink} font-bold tracking-[0.5px] shadow-[0_0_0_2px_white,0_1px_2px_rgba(0,0,0,0.05)] md:font-extrabold md:tracking-[-0.35px]`}
    >
      <span style={{ fontSize: size <= 32 ? 11 : 11 }} className="md:text-[13px]">{chipLabel(m)}</span>
    </span>
  );
}

const HostPill = ({ tone }: { tone: 'trigger' | 'row' }) => (
  <span
    className={`shrink-0 rounded-full bg-[#fff3eb] px-2 py-0.5 text-[11px] font-bold uppercase leading-4 tracking-[0.5px] text-[#8c3b0b] md:text-[10px] md:font-extrabold md:leading-[15px] md:text-ck-gbTintInk ${
      tone === 'trigger' ? 'md:bg-ck-gbTint' : 'md:bg-ck-gbTintLn'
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
    /*
      Figma 505:16621 stacks this on a phone: the avatar row and the
      headcount, a hairline, then the picker full width under its own label.
      The desktop bar — one 80px row with the picker on the right — is the
      frame this component was built from and is kept from `md:` up.
    */
    <div className="flex flex-col gap-[14px] rounded-[24px] border border-[#e8e2dccc] bg-white p-[17px] drop-shadow-[0px_4px_10px_#241c180d] md:h-20 md:flex-row md:items-center md:justify-between md:gap-4 md:border-0 md:px-6 md:py-0 md:shadow-[0_4px_20px_-2px_rgba(58,47,42,0.06),0_2px_6px_-1px_rgba(58,47,42,0.03)] md:drop-shadow-none">
      {/* ── Who is here ── */}
      <div className="flex min-w-0 items-center gap-3 md:gap-4">
        <div className="flex shrink-0 items-center">
          {members.slice(0, 4).map((m, i) => (
            <span key={m.id} className={i > 0 ? '-ml-2 md:-ml-2.5' : ''}>
              <span className="md:hidden"><Avatar m={m} i={i} size={36} /></span>
              <span className="hidden md:block"><Avatar m={m} i={i} /></span>
            </span>
          ))}
          {members.length > 4 && (
            <span className="-ml-2 grid size-9 shrink-0 place-items-center rounded-full bg-ck-gbTint text-[11px] font-bold text-ck-gbTintInk shadow-[0_0_0_2px_white] md:-ml-2.5 md:size-10 md:text-[13px] md:font-extrabold">
              +{members.length - 4}
            </span>
          )}
        </div>

        <div className="min-w-0">
          <div className="truncate text-[14px] font-semibold leading-5 text-[#241c18] md:text-[16px] md:font-bold md:tracking-[-0.08px] md:text-ck-gbInk">
            {members.length} in this celebration
          </div>
          <div className="flex items-center gap-2 pt-0.5">
            <span className="flex items-center gap-1 md:gap-1.5">
              <span aria-hidden className="size-2 rounded-full bg-[#16a34a] md:bg-ck-gbReady" />
              <span className="text-[12px] leading-[17px] text-[#6f655e] md:text-[13px] md:font-semibold md:leading-[18px] md:text-ck-gbReady">
                {readyCount} ready
              </span>
            </span>
            {notOpenedCount > 0 && (
              <>
                <span aria-hidden className="text-[12px] text-[#6f655e] md:hidden">·</span>
                <span aria-hidden className="hidden size-1 rounded-full bg-ck-gbSep md:block" />
                <span className="flex items-center gap-1 md:gap-1.5">
                  <span aria-hidden className="size-2 rounded-full bg-[#6f655e80] md:bg-ck-gbIdle" />
                  <span className="text-[12px] leading-[17px] text-[#6f655e] md:text-[13px] md:leading-[18px] md:text-ck-gbMute">
                    {notOpenedCount} not opened
                  </span>
                </span>
              </>
            )}
          </div>
        </div>
      </div>

      {/* The hairline only exists in the stacked layout. */}
      <div aria-hidden className="h-px w-full border-t border-[#e8e2dc] md:hidden" />

      {/* ── Whose tab the next dish lands on ── */}
      <div className="flex shrink-0 flex-col gap-2 md:flex-row md:items-center md:gap-4" ref={wrapRef}>
        <span className="flex items-center gap-2 md:gap-1.5 lg:flex">
          <span aria-hidden className="h-3.5 w-0.5 rounded-full bg-[#f5721e] md:w-1 md:bg-ck-gbBrand" />
          <span className="text-[11px] font-bold uppercase leading-[14px] tracking-[0.5px] text-[#6f655e] md:tracking-[0.44px] md:text-ck-gbMute">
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
            className="flex min-h-[48px] w-full items-center justify-between gap-3 rounded-full border border-[#f5721e] bg-white px-[15px] transition active:scale-[0.99] md:h-14 md:min-h-0 md:w-[320px] md:rounded-xl md:border-2 md:border-ck-gbBrand md:px-4 md:drop-shadow-[0px_1px_1px_rgba(0,0,0,0.05)]"
          >
            <span className="flex min-w-0 items-center gap-2.5">
              <span className="md:hidden"><Avatar m={picking} i={pickingIndex} size={28} /></span>
              <span className="hidden md:block"><Avatar m={picking} i={pickingIndex} size={32} /></span>
              <span className="truncate text-[14px] font-semibold text-[#241c18] md:text-[16px] md:font-bold md:tracking-[-0.08px] md:text-ck-gbInk">
                {picking.name}
              </span>
              {picking.isHost && <HostPill tone="trigger" />}
            </span>
            <svg
              aria-hidden
              width="10" height="7" viewBox="0 0 12 8" fill="none" stroke="currentColor"
              strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"
              className={`size-5 shrink-0 text-[#f5721e] transition-transform md:size-auto md:text-ck-gbInk ${open ? 'rotate-180' : ''}`}
            >
              <path d="m1 1.5 5 5 5-5" />
            </svg>
          </button>

          {open && (
            <div className="absolute inset-x-0 top-[56px] z-30 rounded-[20px] border border-[rgba(222,193,176,0.4)] bg-white p-[9px] shadow-[0_20px_48px_-8px_rgba(58,47,42,0.16),0_8px_16px_-4px_rgba(58,47,42,0.08)] md:inset-x-auto md:right-0 md:top-[64px] md:w-[320px] md:rounded-[24px]">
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
                        className={`flex min-h-[52px] w-full items-center justify-between rounded-[16px] pr-3 text-left transition md:h-14 md:min-h-0 md:rounded-xl ${
                          on
                            ? 'border border-[#f5721e] bg-[#fff3eb] pl-3 md:border-0 md:border-l-[3px] md:border-ck-gbBrand md:bg-ck-gbTint md:pl-[15px]'
                            : 'pl-3 hover:bg-ck-gbTint/50'
                        }`}
                      >
                        <span className="flex min-w-0 items-center gap-2.5">
                          <span className="md:hidden"><Avatar m={m} i={i} size={28} /></span>
                          <span className="hidden md:block"><Avatar m={m} i={i} size={32} /></span>
                          <span
                            className={`truncate text-[14px] text-[#241c18] md:text-[16px] md:tracking-[-0.08px] md:text-ck-gbInk ${
                              on ? 'font-bold' : 'font-semibold'
                            }`}
                          >
                            {m.name}
                          </span>
                          {m.isHost && <HostPill tone="row" />}
                        </span>
                        {on && (
                          <svg aria-hidden width="15" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 text-[#f5721e] md:text-ck-gbBrand">
                            <path d="m5 13 4 4L19 7" />
                          </svg>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>

              <div className="flex items-center justify-between border-t border-ck-gbPopLn px-3 pb-1 pt-[9px]">
                <span className="text-[12px] leading-[17px] text-[#6f655e] md:text-[11px] md:leading-[16.5px] md:text-ck-gbMute">
                  {members.length} guest{members.length === 1 ? '' : 's'} participating
                </span>
                {onInvite && (
                  <button
                    type="button"
                    onClick={() => { setOpen(false); onInvite(); }}
                    className="text-[12px] font-semibold leading-[17px] text-[#f5721e] transition hover:brightness-110 md:text-[11px] md:font-bold md:leading-[16.5px] md:text-ck-gbBrand"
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
